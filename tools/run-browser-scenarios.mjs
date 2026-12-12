// One owned QA build feeds isolated scenario children. Timing scenarios run alone.
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gate } from './laptop-turn.mjs';
import { buildQaBundle, removeQaBundle, evidenceOutputDir, resolveEvidenceDir } from './browser-harness.mjs';

export const PROJECT_ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const harness = join(PROJECT_ROOT, 'tools', 'browser-harness.mjs');
const scenarioDir = join(PROJECT_ROOT, 'tools', 'scenarios');

// Prefixes and paths are intentionally narrow. A scenario with no area is never picked by a changed file (QA-NIGHT-TIME-LIMIT),
// so every scenario needs one; the browser runner's test fails for a scenario that has none.
export const SCENARIO_AREAS = [
  {prefixes:['harm-thrown-out'], paths:['src/app.js','src/world/tin-town-exile-places.js','src/world/tin-town-exile-view.js',
    'src/world/open/tin-town-exile.js','src/world/jobs/tin-town-exile-runtime.js','src/world/open/open-save.js',
    'src/arena/modes/world-job.js','src/world/scablands-scene.js']},
  {prefixes:['harm-car-bump'], paths:['src/sim-contacts.js','src/world/jobs/people-car-bump.js','src/world/jobs/people-harm.js','src/world/story-people-view.js']},
  {prefixes:['harm-mission-failed'], paths:['src/app.js','src/screen-results.js','src/screen-results.css','src/arena/arena-event.js',
    'src/world/jobs/people-harm-runtime.js','src/world/open/open-save.js','src/sound-bank.js']},
  {prefixes:['menus-stay-put'], paths:['src/screen-router.js','src/screen-armory.js','src/screen-yard-home.js','src/screen-yard-home.css','src/style.css']},
  {prefixes:['menus-by-wheel'], paths:['src/app.js','src/input-contexts.js','src/input-setup.js','src/input-setup-view.js','src/controller-layout.js','src/menu-navigation.js',
    'src/screen-router.js','src/screen-team-room.js','src/hidden-road-ui.js','src/story/story-ui.js','src/story/ledger-ui.js',
    'src/story/talk-view.js','src/world/world-hud.js','src/screen-yard-home.js','src/screen-results.js','src/screen-arena.js','src/style.css','tools/pretend-pads.mjs']},
  {prefixes:['menus-by-wheel-rest'], paths:['src/heli/','src/bowl/bowl-screens.js',
    'src/screen-results.js','src/screen-players.js','src/world/world-hud.css']},
  {prefixes:['people-stand'], paths:['src/world/jobs/story-people.js','src/world/story-people-view.js',
    'src/world/night-1-presentation.js','src/first-person-gear.js','src/rigged-fighter.js','src/world/open/content/',
    'public/assets/models/wasteland/']},
  {prefixes:['people-ground'], paths:['src/world/story-people-view.js','src/world/jobs/night-2-sites.js']},
  {prefixes:['cars-ground'], paths:['src/world/scablands-drawn-feet.js']},
  {prefixes:['lab-'], paths:['src/lab/']},
  {prefixes:['story-night-2','story-day-3','story-night-5','story-plate-reference','story-talk','story-ledger','story-people'], paths:['src/story/','src/world/jobs/',
    'src/world/story-people-view.js','src/world/night-2-look.js','src/screen-yard-home.js',
    'tools/art/story-plates/','public/assets/fonts/']},
  {prefixes:['deep-'], paths:['src/deep/']},
  {prefixes:['heli-'], paths:['src/heli/']},
  // The animals beside the road, knocked down, crossing it and on a busy verge (WILD-VIEW, WILD-HIT, WILD-PLENTY).
  {prefixes:['wildlife-'], paths:['src/wildlife.js','src/wildlife-view.js','src/wildlife-models.js','src/wildlife-crossing.js',
    'src/wildlife-day.js','public/assets/wildlife/']},
  {prefixes:['ski-'], paths:['src/ski/']},
  {prefixes:['scablands-','run-','ships-'], paths:['src/world/','src/story/','src/world.js','src/world-job-camera.js','src/arena/modes/world-job.js','src/arena/arena-event.js']},
  {prefixes:['ash-raider-buggy'], paths:['src/wasteland-vehicles.js','src/vehicle-assets.js','tools/fixtures/everburn-parts.mjs','src/world/jobs/night-5-last.js','tools/blender/ash-buggy.py']},
  {prefixes:['ash-ember-hauler'], paths:['src/ash-ember-hauler.js','src/ash-firepot.js','src/trail-bike.js','src/wasteland-vehicles.js','src/world/ash-bodies.js',
    'tools/fixtures/everburn-parts.mjs','public/assets/models/wasteland/town/trucks-1.glb']},
    {prefixes:['road-riders'], paths:['src/arena/modes/road-riders.js','src/arena/modes/world-job.js','src/arena/arena-brains.js',
    'src/arena/arena-pilot.js','src/arena/arena-tell-view.js','src/world/jobs/rider-rule.js','src/world/jobs/wash-riders.js',
    'src/world/jobs/job-engine.js','src/world/brand-ash-view.js','src/combat-ai.js','src/combat-hud.js','src/sim-contacts.js',
    'src/audio.js','src/sound-bank.js','tools/menu-check.js']},
  {prefixes:['open-checkpoint'], paths:['src/world/open/', 'src/arena/modes/world-job.js',
    'src/arena/modes/road-riders.js', 'src/arena/arena-tell-view.js', 'src/world/brand-ash-view.js']},
  {prefixes:['arena-'], paths:['src/arena/','src/arena-props.js','src/screen-arena.js']},
  {prefixes:['arsenal-'], paths:['src/arsenal/']},
  {prefixes:['crew-'], paths:['src/crew-gear/','src/crew.js','src/crew-ui.js']},
  {prefixes:['warlord-'], paths:['src/warlords/','src/warlords.js','src/warlord-cards.js','src/arena/warlord-settlement.js']},
  {prefixes:['control-course-yard'], paths:['src/control-courses.js','src/control-course-view.js','src/app.js',
    'src/screen-router.js','src/screen-yard-home.js','src/menu-navigation.js','tools/pretend-pads.mjs']},
  {prefixes:['drive-lesson-either-set'], paths:['src/app.js','src/car-drive-input.js','src/input-contexts.js',
    'src/input-setup.js','src/menu-navigation.js','src/screen-router.js','tools/pretend-pads.mjs']},
  {prefixes:['drive-lesson-'], paths:['src/lessons/']},
  {prefixes:['controls-help'], paths:['src/controls-help.js','src/input-contexts.js','src/app.js',
    'src/screen-hud.js','src/screen-menu.js','src/screen-router.js','src/ski/ski-view.js','src/heli/heli-ui.js','src/style.css',
    'src/controller-layout.js','src/world/jobs/steps/douse.js','src/world/world-hud.js']},
  {prefixes:['controls-first-use','controls-two-sets-'], paths:['src/app.js','src/input-contexts.js','src/input-setup.js','src/input-setup-view.js','src/controller-layout.js',
    'src/input-setup.css','src/menu-navigation.js','tools/pretend-pads.mjs']},
  {prefixes:['controls-two-sets-'], paths:['tools/controls-two-sets.mjs','tools/fixtures/key-drive-pin.json',
    'src/heli/heli-flight.js','src/heli/heli-session.js']},
  {prefixes:['circuit-','ardennes-','eifel-','kogane-','p4-','tremblant-','harbour-','stavelot-','summit-'], paths:['src/circuits/','src/circuit-intel/','src/circuit-landmarks.js','src/circuit-variants.js','src/circuit-winter.js','src/course.js']},
  {prefixes:['combat-','field-battle'], paths:['src/combat.js','src/combat-actors.js','src/combat-ai.js','src/combat-armor.js','src/combat-effects.js','src/combat-hud.js','src/combat-pickups.js','src/combat-projectiles.js','src/combat-scene.js','src/combat-scoring.js','src/combat-teams.js','src/combat-weapons.js']},
  {prefixes:['audio-','weapon-audio','fight-voices'], paths:['src/audio.js','src/audio-output.js']},
  {prefixes:['onfoot-','first-person-'], paths:['src/onfoot.js','src/onfoot-camera.js','src/onfoot-figures.js','src/onfoot-hints.js','src/onfoot-race.js','src/onfoot-transition.js','src/onfoot-weapons.js']},
  {prefixes:['machine-','the-dig'], paths:['src/machines/']},
  {prefixes:['bowl-'], paths:['src/bowl/']},
  // The town screen also runs on the parts that moved out of src/town/ (TOWN-PARTS-REHOME).
  {prefixes:['town-'], paths:['src/town/','src/machines/work/','src/vehicles/','src/world/neighbours/']},
  {prefixes:['armor-kit-','armored-ram','car-loadout-'], paths:['src/armor-kits.js','src/armor-kit-meshes.js','src/car-loadout.js','src/screen-armory.js']},
  {prefixes:['raider-'], paths:['src/raiders.js','src/raider-markers.js']},
  {prefixes:['grand-prix'], paths:['src/grand-prix-cups.js','src/grand-prix-career.js']},
  {prefixes:['drive-lessons-','lessons-v2-'], paths:['src/lessons/']},
  {prefixes:['rescue-','fire-finish','fire-view','map-finish','map-view','tunnel-trial'], paths:['src/world/','src/story/','src/world.js','src/world-job-camera.js','src/arena/modes/world-job.js','src/arena/arena-event.js']},
  {prefixes:['track-kits','track-review'], paths:['src/track-kits.js','src/track-script.js','src/track-script-scene.js','src/track-script-course.js']},
  {prefixes:['enzo-look'], paths:['src/enzo-vehicle.js']},
  {prefixes:['car-whole-look'], paths:['tools/vehicle-art-check.js','src/mclaren-f1-vehicle.js']},
  {prefixes:['skyline-audio'], paths:['src/skyline-vehicle.js','src/audio.js']},
  {prefixes:['earned-cars'], paths:['src/earned-cars-ui.js','src/unlock-vehicles.js']},
  {prefixes:['skin-waste'], paths:['src/paint-finish-look.js','src/vehicle-paint.js','src/paint-presets.js']},
  {prefixes:['far-rain'], paths:['src/render/','src/scene-lighting.js']},
  // FAR-REGION: the first look at the Far Side and its join.
  {prefixes:['far-region'], paths:['src/world/far-side/','public/assets/models/wasteland/far-side/']},
  // OPEN-LOOK-RATS-NEST: a look scenario of the open Scablands runs when its look file or the QA page's stand changes.
  {prefixes:['look-rats-nest'], paths:['src/world/open/looks/rats-nest-look.js','tools/open-look-stand.js']},
  {prefixes:['look-wall-town'], paths:['src/world/open/wall-town-bell-rule.js',
    'src/world/open/wall-town-bell-record.js','src/world/open/content/wall-town-bell.js','src/world/open/content/wall-town.js','src/world/open/wall-town-ground.js',
    'src/world/open/looks/wall-town-look.js','src/world/open/looks/wall-town-kept-look.js','src/world/open/site-ground.js','src/world/open/site-view.js',
    'src/world/open/wall-town-people-rule.js','src/world/open/content/wall-town-people.js',
    'src/world/open/wall-town-kept-rule.js','src/world/open/wall-town-kept-record.js']},
  {prefixes:['look-ratchet-walks'], paths:['src/world/open/wall-town-people-rule.js','src/world/open/content/wall-town-people.js',
    'src/world/open/wall-town-ground.js','src/world/open/looks/rats-nest-look.js','src/world/ratchet-walk-outlines.js',
    'tools/scenarios/look-ratchet-walks.mjs']},
  {prefixes:['look-glasshouse'], paths:['src/world/open/looks/glasshouse-look.js']},
  // NIGHTS-THINGS: each of the card's things is pictured when its file or the shared look stand changes.
  {prefixes:['look-furnace-open'], paths:['src/world/furnace-open-look.js','tools/nights-things-stand.mjs','tools/scenarios/look-furnace-open.mjs']},
  {prefixes:['look-furnace-chase'], paths:['src/world/furnace-fight-look.js','src/world/scablands-scene.js','tools/scenarios/look-furnace-chase.mjs']},
  {prefixes:['look-day-4-bedding'], paths:['src/world/day-4-look.js','src/world/day-4-tower-look.js','tools/scenarios/look-day-4-bedding.mjs']},
  {prefixes:['look-night-2-gate-salt'], paths:['src/world/night-2-look.js','tools/scenarios/look-night-2-gate-salt.mjs']},
  {prefixes:['look-wash-sand'], paths:['src/world/night-1-wash.js','tools/scenarios/look-wash-sand.mjs']},
  {prefixes:['look-watchtower'], paths:['src/world/watchtower-look.js','src/world/day-4-look.js','src/world/forge-look.js','src/world/furnace-open-look.js',
    'tools/nights-things-stand.mjs','tools/scenarios/look-watchtower.mjs']},
  {prefixes:['look-town-lamps'], paths:['src/ambient-shading.js','src/world/lamp-night-look.js','src/world/brand-lamps.js','src/world/town-lamp-look.js','tools/nights-things-stand.mjs','tools/scenarios/look-town-lamps.mjs']},
  {prefixes:['look-store-robbed'], paths:['src/world/ember-theft-look.js','tools/nights-things-stand.mjs','tools/scenarios/look-store-robbed.mjs']},
  {prefixes:['look-bess-plate'], paths:['src/world/bess-plate-look.js','tools/nights-things-stand.mjs','tools/scenarios/look-bess-plate.mjs']},
  {prefixes:['look-dot-chimney'], paths:['src/world/dot-diner-look.js','tools/nights-things-stand.mjs','tools/scenarios/look-dot-chimney.mjs']},
  {prefixes:['look-girder-men'], paths:['src/world/girder-men-look.js','src/world/gas-load-view.js','src/world/ash-bodies.js','src/world/brand-ash-view.js',
    'src/world/jobs/day-3.js','src/world/jobs/day-3-rule.js','tools/scenarios/look-girder-men.mjs']},
  // The card's frame time: run by hand when the lamps or the furnace are changed (it times frames; it does not judge them).
  {prefixes:['look-nights-frame'], paths:['tools/scenarios/look-nights-frame.mjs']},
  // 30 November: tonight's look scenarios run when the files they picture change.
  {prefixes:['look-fight-hit-feel'], paths:['src/fight-stop.js','src/fight-impact-view.js','src/raider-flight.js',
    'src/world/jobs/foot-fight-rule.js','src/world/jobs/night-2.js','src/sound-bank.js']},
  {prefixes:['look-taser'], paths:['src/taser.js','src/taser-view.js','src/onfoot-weapons.js','src/world/jobs/foot-fight-rule.js','src/first-person-gear.js']},
  {prefixes:['look-bop-gun'], paths:['src/bop-gun.js','src/bop-view.js','src/first-person-gear.js','src/onfoot-weapons.js','src/world/jobs/foot-fight-rule.js']},
  {prefixes:['look-town-raid'], paths:['src/world/jobs/town-raid.js','src/world/jobs/town-raid-rule.js','src/world/scablands-map.js','tools/scenarios/look-town-raid.mjs']},
  {prefixes:['look-night-1-lamp','look-night-2-fight','look-town-raid'], paths:['src/world/brand-ash-view.js','src/world/brand-lamps.js','src/world/scablands-scene.js',
    'src/onfoot-figures.js','src/first-person-gear.js','src/first-person-night-1.js','src/world/night-1-presentation.js',
    'src/world/jobs/foot-fight-rule.js','src/world/jobs/night-1-rule.js','src/arena/modes/world-job.js',
    'src/combat-hud.js','src/combat-hud.css','src/screen-hud.js','src/screen-hud.css','src/world/world-hud.js','src/world/world-hud.css','src/sound-bank.js']},
  {prefixes:['night-1-look'], paths:['src/world/night-1-look.js','src/story/scenes/night-1.js','src/world/jobs/night-1.js','src/first-person-night-1.js',
    'src/world/night-1-presentation.js','src/story/ledger-ui.js','src/story/talk-view.css','src/world/night-1-bridge.js',
    'src/world/ember-ways-look.js','src/world/night-1-wash.js']},
  {prefixes:['look-deck-town'], paths:['src/world/ships-layout.js','src/world/ships-solids.js']},
  {prefixes:['look-home-fix-d'], paths:['src/world/open/home-rule.js','src/world/open/home-vane-rule.js','src/world/open/parts/home.js']},
  {prefixes:['look-mission-board'], paths:['src/world/open/parts/mission-board.js','src/story/mission-board-read.css',
    'src/story/mission-board-ui.js','src/story/mission-board-look.js','src/story/talk-view.js']},
  // ARCADE-CABINET-1: the cabinet in the forge shed, its screen and a go played through the talk view.
  {prefixes:['look-arcade-cabinet'], paths:['arcade/','src/arcade/','src/world/open/arcade-view.js','src/world/open/arcade-place.js',
    'src/world/open/parts/arcade.js','src/story/talk-view.js','src/story/talk.js']},
  // PAD-ARCADE-AND-PAUSE: a go played with a pad alone, and the pad's pause during it.
  {prefixes:['arcade-pad'], paths:['src/arcade/cabinet-screen.js','src/input-contexts.js','src/controller-layout.js',
    'src/story/talk-view.js','tools/pretend-pads.mjs']},
  // ARCADE-CABINET-1: every game in the arcade's registry, opened alone and checked against docs/ARCADE.md's contract.
  {prefixes:['arcade-games'], paths:['arcade/','tools/arcade-pages.mjs','tools/arcade-check.html','tools/arcade-check.js','tools/arcade-picture.mjs',
    'src/arcade/']},
  {prefixes:['look-bus-ring'], paths:['src/world/open/looks/bus-ring-look.js','tools/open-look-stand.js']},
  {prefixes:['look-radio-hill'], paths:['src/world/open/looks/radio-hill-look.js','tools/open-look-stand.js']},
  {prefixes:['look-radio-goods'], paths:['src/world/open/looks/trade-loads-look.js','src/world/open/trade-rule.js','src/world/open/content/trade-goods.js','src/world/open/parts/trade.js','tools/scenarios/look-radio-goods.mjs']},
  // SCABLANDS-LAND-REST: Tin Town at a town's size, from the East Road, the Ridge Road's end and on foot, by day and at dusk.
  {prefixes:['look-tin-town'], paths:['src/world/tin-town-shacks.js','src/world/tin-town-gate.js']},
  {prefixes:['look-iron-line'], paths:['src/world/iron-line-scene.js','src/world/iron-line-layout.js','src/world/iron-line.js',
    'src/world/scablands-ground.js','public/assets/models/wasteland/scablands/mule.glb','public/assets/models/wasteland/scablands/dam.glb']},
  // HOME-GROUND-LOOK-1: the hens, the crate nest box, the tin coop and the egg, stood on his fenced ground.
  {prefixes:['look-home-hens'], paths:['src/world/open/looks/home-hens-look.js','src/world/open/looks/home-ground-look.js','tools/open-look-stand.js']},
  {prefixes:['look-home-level-2'], paths:['src/world/open/looks/home-bracing-look.js','src/world/open/looks/home-ground-look.js',
    'src/world/open/looks/home-tower-look.js','src/world/open/content/home-ground.js','src/world/open/home-rule.js','src/world/open/parts/home.js']},
  {prefixes:['look-home-fix-c'], paths:['src/world/open/looks/','src/world/open/content/home-timber.js',
    'src/world/open/parts/home.js','src/world/open/home-rule.js','src/world/open/site-ground.js','src/world/ground-view.js',
    'src/world/open/sawpit-map.js','src/world/world-hud.js','src/screen-hud.js','src/world/story-people-view.js']},
  {prefixes:['look-dace'], paths:['src/world/open/looks/dace-goes-looking-look.js','src/world/open/looks/dace-pickup-look.js',
    'src/world/open/looks/dace-sites-look.js','src/world/open/looks/dace-look-kit.js','tools/open-look-stand.js']},
  {prefixes:['open-map'], paths:['src/world/open/map-marks.js','src/world/open/parts/ground.js','src/world/scablands-map.js']},
  {prefixes:['open-find-camp'], paths:['src/world/open/parts/sites.js','src/world/open/site-rule.js','src/world/open/site-view.js','src/world/open/content/sites.js']},
  {prefixes:['open-forge-shed'], paths:['src/world/open/parts/buildings.js','src/world/open/building-view.js','src/world/open/building-rule.js','src/world/open/content/buildings.js']},
  // TIN-TOWN-ARCADE-BACK-ROOM and BACK-ROOM-LOOK: the forge's back room, from its shut door and from inside.
  {prefixes:['look-forge-back-room'], paths:['src/world/open/building-view.js','src/world/open/building-rule.js','src/world/open/content/buildings.js']},
  {prefixes:['open-burned-camp'], paths:['src/world/open/parts/threads.js','src/story/threads/','src/story/scenes/burned-camp.js','src/world/open/sign-view.js']},
  {prefixes:['open-burned-scout'], paths:['src/story/threads/content/burned-camp.js','src/world/open/parts/threads.js',
    'src/world/open/parts/missions.js','src/world/open/content/mission-kinds.js','src/arena/modes/world-job.js',
    'src/arena/modes/road-riders.js','src/world/open/looks/rats-nest-look.js','src/world/open/content/burned-scout.js',
    'src/world/open/parts/people.js','src/world/open/sign-view.js','src/world/open/looks/glasshouse-look.js',
    'src/world/jobs/story-people.js','src/world/story-people-view.js']},
  {prefixes:['open-burned-pen'], paths:['src/story/threads/content/burned-camp.js','src/world/open/parts/threads.js',
    'src/world/open/parts/missions.js','src/world/open/content/mission-kinds.js','src/world/open/content/burned-pen.js',
    'src/world/open/ransom-rule.js','src/world/open/parts/people.js','src/arena/modes/world-job.js','src/onfoot-transition.js',
    'src/world/open/looks/rats-nest-look.js','src/world/open/sign-view.js','src/world/open/open-land.js']},
  {prefixes:['open-burned-rescue'], paths:['src/story/scenes/burned-camp-home.js','src/story/threads/content/burned-camp.js',
    'src/world/open/burned-rescue-rule.js','src/world/open/ransom-rule.js','src/world/open/routine-run-rule.js',
    'src/world/open/content/party-rescue.js','src/world/open/content/mission-kinds.js',
    'src/world/open/parts/threads.js','src/world/open/parts/missions.js','src/world/open/parts/checkpoints.js',
    'src/world/open/parts/people.js','src/arena/modes/world-job.js','src/world/scablands-scene.js']},
  {prefixes:['open-apprentice-run'], paths:['src/app.js','src/arena/modes/world-job.js','src/story/ledger-save.js',
    'src/story/scenes/routine-offer.js','src/world/jobs/gas-run.js','src/world/jobs/steps/escort.js','src/world/open/day-rule.js',
    'src/world/open/open-land.js','src/world/open/open-save.js','src/world/open/open-record.js','src/world/open/content/routines.js',
    'src/world/open/routine-run-rule.js','src/world/open/parts/routines.js','src/world/world-hud.js','src/screen-arena.js']},
  {prefixes:['open-market-day'], paths:['src/story/threads/content/market-day.js','src/world/open/market-day-rule.js',
    'src/world/open/content/market-day-places.js','src/world/open/content/market-mission.js','src/world/open/content/mission-kinds.js',
    'src/world/open/parts/threads.js','src/world/open/parts/missions.js','src/world/open/parts/people.js',
    'src/world/open/content/sites.js','src/world/open/content/people-sites.js','src/world/open/content/talk-tables.js',
    'src/world/open/site-view.js','src/world/open/sign-view.js','src/arena/modes/world-job.js']},
  {prefixes:['open-dry-pump'], paths:['src/story/threads/content/dry-pump.js','src/world/open/parts/dry-pump.js',
    'src/world/open/content/dry-pump-places.js','src/world/open/content/mission-kinds.js','src/world/open/parts/missions.js',
    'src/world/open/parts/threads.js','src/world/open/looks/dry-pump-look.js','src/world/open/sign-view.js',
    'src/arena/modes/world-job.js','src/onfoot-transition.js']},
  {prefixes:['open-roam'], paths:['src/world/open/parts/people.js','src/world/open/routine-rule.js','src/world/open/content/people-town.js','src/world/open/content/talk-town.js',
    'src/world/story-people-view.js','src/world/jobs/steps/talk.js','src/screen-arena.js','src/screen-results.js','src/screen-router.js',
    'src/world/world-hud.js','src/combat-hud.js','src/onfoot-weapons.js','src/first-person-gear.js','src/world/open/sign-view.js']},
  // HOME-GROUND-1: the player's own ground, its keys, its view from above and its HUD.
  {prefixes:['look-home-timber'], paths:['src/world/open/home-timber-rule.js','src/world/open/content/home-timber.js',
    'src/world/open/looks/home-timber-look.js','src/world/open/looks/home-raiders-look.js','src/arena/modes/home-ground.js',
    'src/world/open/parts/home.js','src/world/open/home-rule.js','src/app.js']},
  {prefixes:['open-home-sneaks'], paths:['src/world/open/home-sneak-rule.js','src/world/open/home-raid-rule.js',
    'src/world/open/home-rule.js','src/world/open/parts/home.js','src/world/open/looks/home-sneaks-look.js',
    'src/world/open/looks/home-garden-look.js','src/world/home-walking.js','src/arena/modes/home-ground.js']},
  // RADIO-HOLDOUT-HOME: the dusk call starts a raid in waves, and pictures of it (the third wave, the screen, the
  // pick-ups, the smoke, a climb).
  {prefixes:['open-home-holdout'], paths:['src/world/open/looks/holdout-look.js','src/world/open/holdout-hud.js',
    'src/world/open/looks/home-raiders-look.js','src/world/open/holdout-rule.js','tools/holdout-home-player.mjs']},
  // RADIO-HOME-KEEPERS: pictures of the keepers at post, a winded keeper and the shoulders.
  {prefixes:['open-home-keepers'], paths:['src/world/open/looks/home-keepers-look.js','src/world/open/home-keepers-rule.js',
    'src/world/open/home-folk-rule.js','src/world/open/home-raid-rule.js','src/world/open/parts/home.js','tools/holdout-home-player.mjs']},
  {prefixes:['open-home-ground'], paths:['src/world/open/parts/home.js','src/world/open/home-rule.js','src/world/open/home-camera.js',
    'src/world/open/content/home-ground.js','src/world/open/looks/home-ground-look.js','src/world/world-hud.js','src/input-contexts.js',
    'src/onfoot.js','src/onfoot-transition.js','src/world/open/open-save.js','src/world/open/open-effects.js',
    // HOME-GROUND-2: the hens, the clock read as an outing opens, and the hammer in his hands.
    'src/world/open/roam-job.js','src/first-person-gear.js','src/first-person-presentation.js','src/onfoot-weapons.js']},
  {prefixes:['open-runaway'], paths:['src/story/threads/content/runaway.js','src/story/threads/signs.js',
    'src/world/open/content/runaway-places.js','src/world/open/content/mission-kinds.js',
    'src/world/open/content/sites.js','src/world/open/content/talk-threads.js','src/world/open/parts/threads.js',
    'src/world/open/parts/missions.js','src/world/open/parts/people.js','src/world/open/sign-view.js',
    'src/arena/modes/world-job.js','src/arena/modes/road-riders.js','src/world/jobs/brand-rule.js',
    'src/world/open/content/talk-tables.js','src/world/scablands-map.js','src/world/scablands-picture.js',
    'src/world/brand-carried.js','src/world/brand-ash-view.js','src/world/open/parts/checkpoints.js']},
  {prefixes:['open-stranded-hauler'], paths:['src/story/threads/content/stranded-hauler.js','src/story/threads/signs.js',
    'src/story/threads/thread-rule.js','src/world/open/parts/threads.js','src/world/open/parts/missions.js',
    'src/world/open/content/mission-kinds.js','src/world/open/content/stranded-hauler-places.js',
    'src/world/open/content/talk-hauler.js','src/world/open/content/talk-tables.js','src/world/open/parts/people.js',
    'src/world/open/parts/checkpoints.js','src/world/open/checkpoint-rule.js','src/world/open/sign-view.js',
    'src/world/open/looks/stranded-hauler-look.js','src/arena/modes/road-riders.js','src/arena/modes/world-job.js','src/world/world-hud.js']},
  {prefixes:['open-somebody-elses-flag'], paths:['src/story/threads/content/somebody-elses-flag.js',
    'src/world/open/', 'src/story/threads/signs.js', 'src/story/scenes/burned-camp.js',
    'src/arena/modes/road-riders.js', 'src/arena/modes/world-job.js', 'src/sim-contacts.js']},
  {prefixes:['open-lights-on-the-whites'], paths:['src/story/threads/content/lights-on-the-whites.js',
    'src/story/threads/signs.js','src/world/open/parts/threads.js','src/world/open/parts/missions.js',
    'src/world/open/content/lights-on-the-whites-places.js','src/world/open/content/mission-kinds.js',
    'src/world/open/content/rescue-by-car.js','src/world/open/content/talk-lights.js','src/world/open/content/sites.js',
    'src/world/open/looks/lights-on-the-whites-look.js','src/world/open/sign-view.js','src/world/deck-plates.js',
    'src/world/open/roam-step.js','src/arena/modes/world-job.js']},
  {prefixes:['open-dace-goes-looking'], paths:['src/story/threads/content/dace-goes-looking.js',
    'src/story/threads/signs.js', 'src/world/open/content/dace-goes-looking-places.js',
    'src/world/open/content/dace-goes-looking-rule.js', 'src/world/open/content/talk-dace.js',
    'src/world/open/content/sites.js', 'src/world/open/content/talk-tables.js', 'src/world/open/content/mission-kinds.js',
    'src/world/open/content/rescue-by-car.js', 'src/world/open/parts/missions.js', 'src/world/open/parts/people.js',
    'src/world/open/parts/threads.js', 'src/world/open/sign-view.js', 'src/world/open/looks/dace-goes-looking-look.js',
    'src/world/open/looks/dace-pickup-look.js', 'src/world/open/looks/dace-sites-look.js', 'src/world/open/looks/dace-look-kit.js']},
  {prefixes:['open-radio-hill-voice'], paths:['src/story/threads/content/radio-hill-voice.js',
    'src/story/threads/signs.js','src/story/threads/director.js','src/world/open/',
    'src/arena/modes/world-job.js','src/arena/modes/road-riders.js','src/sim-contacts.js']},
  {prefixes:['open-the-hangar'], paths:['src/story/threads/content/the-hangar.js', 'src/story/threads/signs.js',
    'src/world/open/content/the-hangar-places.js', 'src/world/open/content/finds-thread.js',
    'src/world/open/parts/threads.js', 'src/world/open/parts/missions.js', 'src/world/open/parts/people.js',
    'src/world/open/sign-view.js', 'src/world/open/looks/the-hangar-look.js',
    'src/world/open/looks/dace-goes-looking-look.js', 'src/world/open/looks/dace-sites-look.js']},
  {prefixes:['open-dog-came-back'], paths:['src/story/threads/content/dog-came-back.js', 'src/story/threads/signs.js',
    'src/world/open/content/dog-came-back-places.js', 'src/world/open/content/finds-thread.js',
    'src/world/open/content/finds-threads.js', 'src/world/open/content/finds-sites.js', 'src/world/open/content/mission-kinds.js',
    'src/world/open/content/party-rescue.js', 'src/world/open/content/rescue-by-car.js',
    'src/world/open/parts/threads.js', 'src/world/open/parts/missions.js', 'src/world/open/parts/people.js',
    'src/world/open/sign-view.js', 'src/world/open/looks/dog-came-back-look.js']},
  {prefixes:['open-mall-road-toll'], paths:['src/story/threads/content/mall-road-toll.js', 'src/story/threads/signs.js',
    'src/world/open/content/mall-road-toll-places.js', 'src/world/open/content/mission-kinds.js',
    'src/world/open/parts/threads.js', 'src/world/open/parts/missions.js', 'src/world/open/parts/people.js',
    'src/world/open/sign-view.js', 'src/arena/modes/world-job.js']},
  {prefixes:['open-whose-tools'], paths:['src/world/open/', 'src/story/threads/',
    'tools/open-friends-harness.mjs', 'tools/scenarios/open-whose-tools.mjs']},
  {prefixes:['open-night-mail'], paths:['src/world/open/', 'src/story/threads/',
    'tools/open-friends-harness.mjs', 'tools/scenarios/open-night-mail.mjs']},
  {prefixes:['open-the-beacon'], paths:['src/world/open/', 'src/story/threads/',
    'tools/open-friends-harness.mjs', 'tools/scenarios/open-the-beacon.mjs']},
  {prefixes:['open-salt-mile'], paths:['src/world/open/', 'src/story/threads/', 'src/sound-bank.js',
    'tools/open-friends-harness.mjs', 'tools/scenarios/open-salt-mile.mjs']},
  {prefixes:['open-long-haul'], paths:['src/world/open/', 'src/story/threads/',
    'tools/open-friends-harness.mjs', 'tools/scenarios/open-long-haul.mjs']},
  {prefixes:['open-rolling-roadblock'], paths:['src/world/open/', 'src/story/threads/',
    'tools/open-friends-harness.mjs', 'tools/scenarios/open-rolling-roadblock.mjs']},
  {prefixes:['open-ash-wagon'], paths:['src/world/open/', 'src/story/threads/', 'src/world/brand-ash-view.js',
    'src/first-person-presentation.js', 'tools/open-friends-harness.mjs', 'tools/scenarios/open-ash-wagon.mjs',
    'tools/scenarios/open-ash-wagon-stand.mjs']},
  // QA-NIGHT-TIME-LIMIT (7 December 2026): every scenario that had no area now has one, because a scenario with no area is no
  // longer picked on every night. Each list names the game files that scenario plays or draws, plus the tool files it needs.
  {prefixes:['story-day-4','story-kogane'], paths:['src/story/','src/world/jobs/','src/world/story-people-view.js','src/screen-yard-home.js','src/lessons/']},
  {prefixes:['arms-skin-look'], paths:['src/first-person-gear.js','src/onfoot-figures.js','src/world/jobs/night-1.js','src/world/open/open-record.js','src/world/open/open-land.js','tools/yard-page.mjs','tools/blender/people-arm-skin.mjs']},
  {prefixes:['art-source-current'], paths:['src/rigged-fighter.js','src/onfoot-figures.js','src/onfoot.js']},
  {prefixes:['art-source-rustwall'], paths:['src/rustwall-scene.js','src/hidden-road.js','public/assets/models/wasteland/rustwall/']},
  {prefixes:['ash-scout-bike'], paths:['tools/fixtures/everburn-parts.mjs','src/wasteland-vehicles.js','src/world/ash-bodies.js','tools/nights-things-stand.mjs','tools/scenarios/frame-pacing.mjs']},
  {prefixes:['blackiron'], paths:['src/warlords/blackiron.js','src/warlords/index.js','src/warlords.js','src/arena/warlord-event.js','src/arena/warlord-settlement.js','tools/scenarios/audio-race.mjs']},
  {prefixes:['gunn'], paths:['src/warlords/gunn.js','src/warlords/gunn-turret.js','src/warlords/index.js','src/warlords.js','src/arena/warlord-event.js','tools/scenarios/audio-race.mjs']},
  {prefixes:['sal-'], paths:['src/warlords/sal.js','src/warlords/index.js','src/warlords.js','src/arena/warlord-event.js','src/arena/warlord-settlement.js']},
  {prefixes:['new-warlords'], paths:['src/warlords/','src/warlords.js','src/warlord-cards.js','src/arena/warlord-event.js']},
  {prefixes:['tollkeeper'], paths:['src/warlords/tollkeeper.js','src/arena/convoy.js','src/arena/modes/convoy-raid.js','src/convoy-prompt.js','src/combat-armor.js','src/onfoot.js','tools/scenarios/audio-race.mjs']},
  {prefixes:['convoy-raid','convoy-frames'], paths:['src/arena/convoy.js','src/arena/modes/convoy-raid.js','src/convoy-prompt.js','src/combat-armor.js','src/onfoot.js']},
  {prefixes:['boarding'], paths:['src/crew-gear/boarding.js','src/crew-gear/']},
  {prefixes:['cpu-crews'], paths:['src/crew-gear/cpu-crews.js','src/crew-gear/']},
  {prefixes:['career-'], paths:['src/career-archives.js','src/career-backup.js','src/career-budget.js','src/career-copy.js','src/career-recovery.js','src/career-save-signal.js','src/profile-store.js']},
  {prefixes:['collider-heights'], paths:['tools/collider-heights.mjs','src/vehicle-collision.js','src/vehicle-grounding.js','src/collision.js']},
  {prefixes:['crash-counter','crash-presentation'], paths:['src/sim-crash.js','src/vehicle-impact.js','src/screen-hud.js']},
  {prefixes:['roadside-destruction','traffic-wreck-callout'], paths:['src/roadside-debris.js','src/sim-crash.js','src/vehicle-impact.js']},
  {prefixes:['easy-no-penalty'], paths:['src/screen-results.js','src/screen-results.css','src/sim-results.js']},
  {prefixes:['finish-deep'], paths:['src/deep/','src/lab/restore.js']},
  {prefixes:['frame-pacing'], paths:['src/progression.js','src/heli/heli-missions.js','src/heli/heli-save.js','src/ski/','tools/full-check.mjs']},
  {prefixes:['gatekeeper-audio'], paths:['src/hidden-road.js','src/hidden-road-journey.js','src/audio.js','tools/audio/build-gatekeeper.mjs','tools/scenarios/audio-race.mjs']},
  {prefixes:['ghost-lifecycle'], paths:['src/ghost.js','src/ghost-vehicle.js']},
  {prefixes:['hidden-road'], paths:['src/hidden-road.js','src/hidden-road-discovery.js','src/hidden-road-hints.js','src/hidden-road-journey.js','src/hidden-road-ui.js','src/hidden-road-ui.css','tools/scenarios/audio-race.mjs','tools/scenarios/review-sheet.mjs']},
  {prefixes:['lap-telemetry'], paths:['src/lap-telemetry.js','src/reference-laps.js','src/screen-team-room.js','src/track-analysis.js']},
  {prefixes:['look-wall-room-cutaway'], paths:['src/world/open/looks/','src/world/open/content/wall-town.js','src/world/open/wall-town-ground.js','tools/scenarios/open-roam.mjs']},
  {prefixes:['menu-front-door'], paths:['src/menu-front-door.js','src/screen-front-door.css','src/screen-menu.js','src/screen-menu.css']},
  {prefixes:['muddy-hollow'], paths:['src/muddy-hollow.js','src/muddy-hollow-scene.js']},
  {prefixes:['opponents'], paths:['src/race-field.js','src/race-field-driver.js','src/screen-field.js']},
  {prefixes:['pit-lane'], paths:['src/pit-lane.js']},
  {prefixes:['polish-arena'], paths:['src/arena/','src/screen-arena.js']},
  {prefixes:['polish-flame'], paths:['src/flame-view.js','src/arsenal/flamethrower.js']},
  {prefixes:['preview-storage'], paths:['src/story/mission-board-ui.js','src/profile-store.js','tools/preview-flags.mjs','tools/preview-player.js','tools/preview.js']},
  {prefixes:['qualifying'], paths:['src/qualifying.js','src/sim-laps.js','src/lap-choice.js']},
  {prefixes:['release-controls'], paths:['src/input-contexts.js','src/car-drive-input.js','src/screen-hud.js','src/screen-results.js']},
  {prefixes:['rigged-fighter'], paths:['src/rigged-fighter.js','src/onfoot.js','src/fighter-presentation.js']},
  {prefixes:['rustwall'], paths:['src/rustwall-scene.js','src/world-surfaces.js','src/scene-presentation.js','public/assets/models/wasteland/rustwall/']},
  {prefixes:['salt-flats'], paths:['src/arena/venues/salt-flats.js','src/arena/','public/assets/models/wasteland/salt-flats/']},
  {prefixes:['scrapdome'], paths:['src/scrapdome-yard.js','src/screen-arena.js','src/arena/']},
  {prefixes:['seeker-rockets'], paths:['src/arsenal/rockets.js','src/arsenal/targeting.js','src/weapon-upgrades.js']},
  {prefixes:['team-room'], paths:['src/screen-team-room.js','src/screen-team-room.css','src/track-analysis.js','src/reference-laps.js','tools/build-reference-laps.mjs']},
  {prefixes:['tin-town-gate-road'], paths:['src/world/tin-town-gate.js','src/world/jobs/brand-rule.js','tools/yard-page.mjs']},
  {prefixes:['titan-handling'], paths:['src/circuit-intel/','src/offroad-physics.js']},
  {prefixes:['ufo-jump'], paths:['src/jump-height.js']},
  {prefixes:['vehicle-socket-poses'], paths:['src/vehicle-sockets.js','src/vehicle-attachments.js','src/vehicle-assets.js']},
  // VEHICLE-LOAD-NO-HANG: a race against a rival whose model fails to load must lift the veil and run.
  {prefixes:['vehicle-load-no-hang'], paths:['src/render3d.js','src/vehicle-load-gate.js','src/vehicle-assets.js','src/hero-vehicle.js','src/screen-readiness.js']},
  {prefixes:['wasteland-beta','wasteland-career'], paths:['src/wasteland-access.js','src/wasteland-career.js','src/wasteland-progress.js','src/screen-menu.js','src/screen-results.js']},
  {prefixes:['water-road'], paths:['src/story/water-chapters.js','src/story/water-easy.js','src/story/water-lines.js','src/story/water-road.js','src/story/water-save.js','src/story/water-ui.js','src/screen-yard-home.js']},
  {prefixes:['weapon-bar'], paths:['src/combat-hud.js','src/screen-hud.js','src/weapon-upgrades.js','src/combat-weapons.js']},
  {prefixes:['yard-home'], paths:['src/screen-yard-home.js','src/screen-yard-home.css','src/screen-territory.js','src/screen-armory.js']},
  {prefixes:['yeti'], paths:['src/yeti.js','src/yeti-view.js','src/rendered-ground.js']},
];
// These scenarios guard saved progress, including backups and migration.
export const guardsSavedProgress = name => name.startsWith('career-') || ['harm-thrown-out','harm-mission-failed','preview-storage','warlord-format','drive-lesson-run','earned-cars','town-opens','story-night-2','story-day-3','story-day-3-mesa','story-day-4','story-night-5','open-apprentice-run'].includes(name) ||
  /save|storage|backup|restore|archive|migrat|pay|reward/.test(name);
// QA-NIGHT-TIME-LIMIT: the night tests the impact of what was built. A change to one of the shared game files no longer picks
// every scenario; it picks the scenarios whose own area names the file, and nothing else. src/feature-flags.js is shared in
// the same way (the test-runner's SHARED_FILES holds the same list for suites), and no area names it.
export const SHARED_GAME_FILES = Object.freeze(['src/game.js','src/main.js','src/render3d.js','src/app.js','src/config.js','src/feature-flags.js']);

// These scenarios between them play the main game a player can reach (every switch they need is on), so every night runs
// them whatever changed: races on several courses, the menus and garage, the Bowl's Show Night and a Turn Show, the hidden
// road, walking on foot, the helicopter and its jobs, the Lab, a Grand Prix, the arena, a convoy raid, a warlord and the
// Deep. Each plays or drives; none only takes pictures. All passed on the night of 7 December or in Claude's run of the
// scenes that night did not reach. The open land and the story nights are behind switches that are off (Claude, at the
// merge, 7 December 2026); when they are switched on for players, a few of their scenarios join this list. The driving
// lessons and the Bowl's layout scene switch on unfinished work as they start (tyre-slip, arena-tricks), so they are not
// on it either; lesson 1 runs every night anyway, as a save guard.
export const MAIN_GAME_SCENARIOS = Object.freeze([
  'grand-prix',          // a full eight-car Grand Prix field: start lights, first corner, running order, results screen
  'harbour-night',       // a night race on Harbour Lights from the start lights through the old town
  'kogane-pass',         // a driven downhill run on Kogane Pass
  'qualifying',          // the menu into qualifying laps, saved by the game itself
  'pit-lane',            // a pit stop in a race, serviced on the fixed game clock
  'crash-counter',       // rock hits in an ordinary race spending crash slots
  'heli-jobs',           // the helicopter jobs played end to end (lesson 1 runs every night as a save guard)
  'menus-stay-put',      // the menus keep their place as the player moves through them
  'car-loadout-armory',  // the garage and armory: choosing a car's loadout
  'earned-cars',         // the garage medal sheet and the new-medal line on the results screen
  'bowl-rex-fight',      // the Bowl's Show Night five: the Scrapasaurus fight from the menu
  'bowl-rivals',         // the Bowl's rivals on a Show Night
  'bowl-turns',          // a Turn Show for two named players, as two players share the keyboard
  'hidden-road',         // the hidden road found and driven
  'convoy-raid',         // a convoy raid
  'tollkeeper',          // the Tollkeeper's warlord fight
  'rescue-finish',       // a helicopter rescue at Summit, arrival and hoist
  'onfoot-rpg-wrench',   // on foot: the rocket launcher and the wrench
  'onfoot-camera-choice',// on foot: the camera choice
  'heli-continue',       // the helicopter lands, shuts down and the race setup carries on
  'lab-classroom',       // the pendulum lesson played by keyboard from walking up to the recap
  'arena-ambush-alley',  // an arena fight in Ambush Alley
  'arena-fuel-run',      // the arena Fuel Run played through its rounds
  'combat-ramming',      // a Wasteland fight with front-spike rams against three opponents
  'deep-explorer',       // The Deep: the chart, the saved dive and the Surface
]);

// These scenarios only take pictures for a look review: every check they make is that the scene loaded, the picture was
// taken and (for some) that its drawing cost stayed inside its budget. They assert nothing about play. The weekly full
// night and --all leave them out; a usual night picks one only when its own scenario file or a file in its own area changed.
// Each one's card is closed (its card id is not an open entry on the board).
export const PICTURE_ONLY_SCENARIOS = Object.freeze([
  'art-source-current', 'art-source-rustwall',                       // ART-SRC-CREW, ART-SRC-RUSTWALL
  'arms-skin-look',                                                  // PEOPLE-ARMS-SKIN
  'arena-fuel-look',                                                 // SCRAPDOME-TANKER-FIX
  'car-whole-look',                                                  // CAR-RECIPE
  'deep-look',                                                       // DEEP-LOOK, DEEP-WATER
  'eifel-c5-views', 'eifel-scenery-views',                           // EIFEL-CROWN-C5, EIFEL-CROWN-C4
  'heli-skin-view',                                                  // SKIN-VIEW
  'kogane-c5-views',                                                 // KOGANE-PASS-C5
  'look-bus-ring',                                                   // OPEN-LOOK-BUS-RING
  'look-dace',                                                       // OPEN-LOOK-DACE
  'look-furnace-chase',                                              // EVERBURN-FURNACE-LOOK
  'look-glasshouse',                                                 // OPEN-LOOK-GLASSHOUSE
  'look-home-fix-c',                                                 // HOME-GROUND-FIX-C
  'look-home-hens',                                                  // HOME-GROUND-LOOK-1
  'look-iron-line',                                                  // IRON-LINE-LOOK-4
  'look-radio-hill',                                                 // OPEN-LOOK-RADIO-HILL
  'look-rats-nest',                                                  // OPEN-LOOK-RATS-NEST
  'look-ratchet-walks',                                              // RATCHET-WALKS-LEFT
  'look-tin-town',                                                  // SCABLANDS-LAND-REST
  'look-wash-sand',                                                  // WASH-SAND-SEEN-ALWAYS
]);
const matchesPath = (file, entry) => entry.endsWith('/') ? file.startsWith(entry) : file === entry;

// The scenarios a usual night picks for the files changed since `commit`: the save-or-pay guards, the main-game scenarios, any
// scenario whose own file or helper changed, and any scenario whose area holds a changed file. `changedFiles` replaces the git
// comparison (a test passes the list in). A scenario with no area is not picked for having none.
export async function changedSelection(names, commit, {root=PROJECT_ROOT, read=readFile, changedFiles=null} = {}) {
  let changed = changedFiles;
  if (!changed) {
    const diff = spawnSync('git', ['diff','--name-only','--no-renames',commit,'HEAD','--'],
      {cwd:root, encoding:'utf8', shell:false, windowsHide:true});
    if (diff.error || diff.status !== 0) throw Error('Cannot compare the previous full check commit: ' + (diff.error?.message || diff.stderr.trim()));
    changed = diff.stdout.split(/\r?\n/).filter(Boolean);
  }
  const changedSet = new Set(changed);
  async function importsChanged(file, visited = new Set()) {
    if (visited.has(file)) return false;
    visited.add(file);
    if (changedSet.has(file)) return true;
    let text;
    try { text = await read(join(root, file), 'utf8'); } catch { return false; }
    for (const match of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.\.?\/[^'"]+)['"]/g)) {
      const target = resolve(root, file, '..', match[1]).replaceAll('\\','/');
      const base = resolve(root, 'tools/scenarios').replaceAll('\\','/') + '/';
      if (target.startsWith(base)) {
        const relative = 'tools/scenarios/' + target.slice(base.length);
        if (await importsChanged(relative, visited)) return true;
      }
    }
    return false;
  }
  const selected = [];
  for (const name of names) {
    const areas = SCENARIO_AREAS.filter(area => area.prefixes.some(prefix => name.startsWith(prefix)));
    const pictureOnly = PICTURE_ONLY_SCENARIOS.includes(name);
    let reason = !pictureOnly && guardsSavedProgress(name) ? 'guards saved progress or pay' : null;
    if (!reason && await importsChanged('tools/scenarios/' + name + '.mjs')) reason = 'scenario or helper changed';
    if (!reason && areas.some(area => changed.some(file => area.paths.some(entry => matchesPath(file, entry))))) reason = 'area changed';
    if (!reason && !pictureOnly && MAIN_GAME_SCENARIOS.includes(name)) reason = 'plays the main game';
    if (reason) selected.push({name, reason});
  }
  return selected;
}


// These existing recipes measure RAF/render cost or construction time, including
// conditional art/diagnostic paths. Do not change their measurements or limits.
// These four also need real frames: recorded sound runs on the audio clock,
// while Lab keyboard pulses, stopping and restoration run across rendered frames.
// Drain the ordinary pool first, then run this small group at concurrency one.
export const REALTIME_SCENARIOS = Object.freeze([
  'arsenal-wave1-audio', 'lab-view', 'lab-walk', 'lab-restore',
  // 30 November: failed only under the busy night's four workers, passed alone on the same commit.
  'arsenal-core-audio', 'open-home-ground', 'story-kogane',
]);
export const QUIET_SCENARIOS = Object.freeze([
  ...REALTIME_SCENARIOS,
  'arena-ambush-alley', 'arena-fuel-run', 'arena-pit', 'arena-shove',
  'armor-kit-visuals', 'arsenal-core', 'blackiron', 'combat-armor-frame-pacing',
  'combat-ramming', 'convoy-frames', 'convoy-raid',
  'crew-fighters', 'deep-frames', 'fire-view', 'first-person-gear', 'frame-pacing',
  'grand-prix', 'gunn', 'harbour-night', 'hidden-road-discovery',
  'onfoot-camera-choice', 'p4-daynight', 'p4-snow', 'polish-arena', 'polish-flame',
  'rustwall', 'rustwall-frame', 'sal-art', 'salt-flats', 'scrapdome',
  'scrapdome-review', 'tin-town-gate-road', 'track-kits',
  'wasteland-beta',
]);

// QA-NIGHT-TIMING-ALONE: these frame-time scenarios belong to the night's frame stage, which refuses to start with
// company and runs headed, one at a time (AGENTS rule 8). The browser stage's --all leaves them
// out; --scenarios still runs them by name. This is the one list of the names.
export const FRAME_STAGE_SCENARIOS = Object.freeze(['deep-frames', 'convoy-frames', 'fire-view']);
const TIMING_ONLY_SCENARIOS = Object.freeze(['deep-frames', 'frame-pacing', 'tremblant-snow', 'tremblant-views', 'convoy-frames', 'fire-view']);

export function parseSuiteArguments(args) {
  const options = {all: false, names: null, jobs: 4, outputDir: null};
  const seen = new Set();
  for (let index = 0; index < args.length; index++) {
    const flag = args[index];
    if (!['--all', '--scenarios', '--jobs', '--output-dir', '--timing-only', '--headed', '--list', '--first', '--stop-at'].includes(flag) || seen.has(flag))
      throw Error('Unknown or repeated browser suite option: ' + flag);
    seen.add(flag);
    if (flag === '--all') {options.all = true; continue;}
    if (flag === '--list') {options.list = true; continue;}
    if (flag === '--timing-only') {options.timingOnly = true; continue;}
    if (flag === '--headed') {options.headed = true; continue;}
    const value = args[++index];
    if (!value || value.startsWith('--')) throw Error(flag + ' needs a value.');
    if (flag === '--jobs') {
      if (!/^[1-4]$/.test(value)) throw Error('--jobs must be a whole number from 1 to 4.');
      options.jobs = Number(value);
    } else if (flag === '--output-dir') options.outputDir = value;
    else if (flag === '--stop-at') {
      // QA-NIGHT-TIME-LIMIT: no scene starts at or after this time; scenes already running finish.
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || Number.isNaN(Date.parse(value)))
        throw Error('--stop-at needs a full ISO time such as 2026-12-08T09:15:00Z.');
      options.stopAt = value;
    } else if (flag === '--first') {
      // These scenes run before the rest of the selection and are added to it.
      const names = value.split(',');
      if (names.some(name => !/^[a-z][a-z0-9-]*$/.test(name)) || new Set(names).size !== names.length)
        throw Error('--first needs unique simple names separated by commas.');
      options.first = names;
    } else {
      const names = value.split(',');
      if (names.some(name => !/^[a-z][a-z0-9-]*$/.test(name)) || new Set(names).size !== names.length)
        throw Error('--scenarios needs unique simple names separated by commas.');
      options.names = names;
    }
  }
  if ([options.all, !!options.names].filter(Boolean).length !== 1)
    throw Error('Usage: node tools/run-browser-scenarios.mjs --all|--scenarios NAMES [--jobs 1..4] [--output-dir .evidence/PATH]');
  if (options.timingOnly) {
    if (!options.names || options.names.some(name => !TIMING_ONLY_SCENARIOS.includes(name)))
      throw Error('--timing-only requires explicit existing frame recipe names.');
    options.headed = true;
  }
  return options;
}

// The full tier already runs this specialized native wrapper once. Discovery
// retains its row, but the shared QA bundle cannot prepare its recorder page.
export const WRAPPER_ONLY_SCENARIOS = Object.freeze({
  'audio-crash-peak': 'tools/test-audio-crash-peak.mjs',
});

export async function namedScenarios({includeManual = false} = {}) {
  return (await readdir(scenarioDir))
    .filter(file => /^[a-z][a-z0-9-]*\.mjs$/.test(file) && !['smoke.mjs', 'review-sheet.mjs', 'home-fence-ring.mjs'].includes(file))
    .filter(file => !Object.hasOwn(WRAPPER_ONLY_SCENARIOS, file.slice(0, -4)))
    .filter(file => includeManual || !['rustwall-frame.mjs', 'yeti-fur-tint.mjs', 'deep-art-final-sheet.mjs', 'heli-logbook-art.mjs'].includes(file))
    .map(file => file.slice(0, -4))
    .sort();
}

// BROWSER-HARNESS-START-HANG (booking 62, 11 December 2026): a harness child that stalled before its scenario began wrote no report and the suite
// waited on it for ever. The harness prints "Harness stage: <name>" for each step of its start; if "scenario" has not been announced within
// START_LIMIT_MS the child is stopped with one line saying which step it was waiting for. HARNESS_START_LIMIT_MS overrides the limit.
export const START_LIMIT_MS = Number(process.env.HARNESS_START_LIMIT_MS) || 180_000;
export const startStallLine = (output, limitMs) => {
  const stages = [...String(output).matchAll(/^Harness stage: (\S+)/gm)].map(match => match[1]);
  return `Harness start stalled: it did not reach its scenario within ${Math.round(limitMs / 1000)} s; the last step it announced was ${stages.at(-1) ?? 'none (it printed nothing)'}.`;
};
// Returns {stop(), stalled}: after limitMs with no "scenario" stage in output(), onStall(line) runs once.
export function watchStart(output, limitMs, onStall) {
  const state = {stalled: false};
  const timer = setTimeout(() => {
    if (/^Harness stage: scenario\b/m.test(output())) return;
    state.stalled = true; onStall(startStallLine(output(), limitMs));
  }, limitMs);
  timer.unref?.();
  state.stop = () => clearTimeout(timer);
  return state;
}

// A scene that has reached its scenario but prints nothing for SILENT_LIMIT_MS is stopped with one line naming the step it last waited on.
export const SILENT_LIMIT_MS = Number(process.env.HARNESS_SILENT_LIMIT_MS) || 420_000;   // above the longest scene wait (300 s)
export const silentStallLine = (output, limitMs) => {
  const waits = [...String(output).matchAll(/^Harness wait: (.+)$/gm)].map(match => match[1]);
  const lastLine = String(output).split(/\r?\n/).filter(Boolean).at(-1) ?? 'nothing';
  return `Harness scene silent: it printed nothing for ${Math.round(limitMs / 1000)} s after reaching its scenario; the last step it waited on was ${waits.at(-1) ?? `none named (its last line was: ${lastLine.slice(0, 120)})`}.`;
};
// Returns {stop(), stalled}. onChunk() is called on each piece of output; onStall(line) runs once after limitMs with no output.
export function watchSilence(output, limitMs, onStall) {
  const state = {stalled: false};
  let timer = null;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (state.stalled || !/^Harness stage: scenario\b/m.test(output())) return arm();
      state.stalled = true; onStall(silentStallLine(output(), limitMs));
    }, limitMs);
    timer.unref?.();
  };
  arm();
  state.touch = arm;
  state.stop = () => clearTimeout(timer);
  return state;
}

async function runScenario(name, outputDir, qaBundle, options) {
  const child = spawn(process.execPath, [harness, 'scenario', name, '--output-dir', outputDir,
    '--qa-bundle', qaBundle, ...(options.headed ? ['--headed'] : [])], {
    cwd: PROJECT_ROOT, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, DUEL_PUBLISH_REVIEW: '0',
      DUEL_TREMBLANT_QA_MODE: options.timingOnly ? 'timing' : 'views' },
  });
  let output = '';
  const stopChild = line => {
    output += '\n' + line + '\n';
    if (process.platform === 'win32' && child.pid) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {windowsHide: true, stdio: 'ignore'});
    else child.kill('SIGKILL');
  };
  // The output is trimmed to its last 32 KB, so the scenario stage is remembered here: both watchers read it through seen().
  let reached = false;
  const seen = () => (reached ? 'Harness stage: scenario\n' : '') + output;
  const silence = watchSilence(seen, SILENT_LIMIT_MS, stopChild);
  for (const stream of [child.stdout, child.stderr])
    stream.on('data', chunk => {
      output += chunk.toString();
      if (/^Harness stage: scenario\b/m.test(output)) reached = true;
      output = output.slice(-32_000); silence.touch();
    });
  const watch = watchStart(seen, START_LIMIT_MS, stopChild);
  const exitCode = await new Promise((done, reject) => {
    child.once('error', reject);
    // close includes final report output and the harness's private cleanup.
    child.once('close', (code, signal) => done(code ?? signal ?? 1));
  }).finally(() => { watch.stop(); silence.stop(); });
  const reportPath = [...output.matchAll(/^Report: (.+)$/gm)].at(-1)?.[1]?.trim();
  return {exitCode, output, reportPath};
}

export async function main(args = process.argv.slice(2), {
  discover = namedScenarios, build = buildQaBundle, scenario = runScenario,
  mkdir: makeDirectory = mkdir, read = readFile, write = writeFile,
  cleanup = removeQaBundle, log = console.log, error: logError = console.error, now = Date.now,
} = {}) {
  const options = parseSuiteArguments(args);
  const found = await discover({includeManual: !!options.names});
  // --all leaves out the frame stage's scenarios, which that stage runs alone, and the picture-only scenarios.
  // Naming any of them with --scenarios still runs it.
  const leftOut = name => FRAME_STAGE_SCENARIOS.includes(name) || PICTURE_ONLY_SCENARIOS.includes(name);
  const discovered = options.names ? found : found.filter(name => !leftOut(name));
  const picked = options.names ?? discovered;
  // QA-NIGHT-TIME-LIMIT: --first names run before the rest and join the pick without a repeat. With --all, a name
  // that --all leaves out is dropped here too.
  const first = (options.first ?? []).filter(name => options.names || !leftOut(name));
  for (const name of first) if (!discovered.includes(name) && !Object.hasOwn(WRAPPER_ONLY_SCENARIOS, name))
    throw Error('Unknown scenario: ' + name);
  const selected = [...first, ...picked.filter(name => !first.includes(name))];
  if (options.list) {
    for (const name of selected) log(`${name}: ${options.all ? 'all scenarios' : 'explicitly selected'}`);
    log(`Selected ${selected.length}; left for Saturday ${discovered.length - selected.length}.`);
    return 0;
  }
  for (const name of selected) if (!discovered.includes(name) && !Object.hasOwn(WRAPPER_ONLY_SCENARIOS, name))
    throw Error('Unknown scenario: ' + name);
  const names = selected.filter(name => !Object.hasOwn(WRAPPER_ONLY_SCENARIOS, name));
  const delegatedNames = options.names ? selected.filter(name => Object.hasOwn(WRAPPER_ONLY_SCENARIOS, name))
    : Object.keys(WRAPPER_ONLY_SCENARIOS);
  if (!names.length && !delegatedNames.length) throw Error('No named browser scenarios were found.');
  const delegations = delegatedNames.map(name => ({name, passed: null, status: 'run by its wrapper',
    wrapper: WRAPPER_ONLY_SCENARIOS[name], exitCode: null, evidenceDir: null, reportPath: null,
    screenshots: [], warnings: null, issues: null, error: null}));
  const archive = options.outputDir ? resolveEvidenceDir(options.outputDir) : evidenceOutputDir('browser-suite');
  await makeDirectory(archive, {recursive: true});
  let bundle;
  const rows = new Array(names.length);
  try {
    for (const row of delegations) log(`${row.name}: run by its wrapper (${row.wrapper}); not executed here`);
    // A scene is launched only before the stop time. One that has started always finishes.
    const stopAtMs = options.stopAt ? Date.parse(options.stopAt) : null;
    const timeIsUp = () => stopAtMs !== null && now() >= stopAtMs;
    const launched = new Set();
    if (names.length && !timeIsUp()) bundle = await build();
    async function checkScenario(index) {
      if (timeIsUp()) return;
      launched.add(index);
      const name = names[index], outputDir = join(archive, name);
      let run, report = null, evidenceDir = null, error = null;
      try {
        run = await scenario(name, outputDir, bundle, {timingOnly: !!options.timingOnly, headed: !!options.headed});
        if (!run.reportPath) throw Error(run.output.match(/^Harness (?:start stalled|scene silent): .+$/m)?.[0] ?? 'The browser harness did not write a report path.');
        report = JSON.parse(await read(run.reportPath, 'utf8'));
        evidenceDir = outputDir;
      } catch (cause) {error = cause.message;}
      const screenshots = report && evidenceDir ? (report.screenshots ?? []) : [];
      const warnings = report?.warnings?.length ?? 0;
      const issues = report?.issues?.length ?? 0;
      const passed = run?.exitCode === 0 && report?.passed === true &&
        report.memoryOnlySaves === true && warnings === 0 && issues === 0 && !error;
      rows[index] = {name, passed, exitCode: run?.exitCode ?? 1, evidenceDir,
        reportPath: evidenceDir ? join(evidenceDir, 'report.json') : null, screenshots,
        warnings, issues, error: error ?? report?.error ?? null};
      if (['tremblant-snow','tremblant-views'].includes(name))
        rows[index].timing = options.timingOnly ? 'timing-only' : 'run in the frame step';
      log(`${passed ? 'PASS' : 'FAIL'} ${name}: ${screenshots.length} screenshots, ${warnings} warnings, ${issues} errors${rows[index].timing ? '; timing: ' + rows[index].timing : ''}`);
      if (!passed) logError(error ?? report?.error ?? run?.output.slice(-1000));
    }
    const quiet = name => options.timingOnly || QUIET_SCENARIOS.includes(name);
    const indices = names.map((_, index) => index);
    const realtime = index => REALTIME_SCENARIOS.includes(names[index]);
    // A real-time scene named by --first runs alone before the pool starts; the other real-time scenes still run last.
    const early = index => realtime(index) && first.includes(names[index]);
    const schedule = [...indices.filter(early), ...indices.filter(index => !realtime(index)), ...indices.filter(index => realtime(index) && !early(index))];
    // Drain each contiguous non-timing group before its next quiet recipe.
    // Keep report rows in selection order, even when real-time recipes run last.
    for (let start = 0; start < schedule.length;) {
      if (quiet(names[schedule[start]])) {await checkScenario(schedule[start++]); continue;}
      let end = start;
      while (end < schedule.length && !quiet(names[schedule[end]])) end++;
      let next = start;
      async function worker() {
        while (next < end) {const index = schedule[next++]; await checkScenario(index);}
      }
      await Promise.all(Array.from({length: Math.min(options.jobs, end - start)}, worker));
      start = end;
    }
    const delegated = delegations.length;
    // A scene that was not launched for time has no row. It is neither a pass nor a failure.
    const ranRows = rows.filter(Boolean);
    const notRun = names.filter((_, index) => !launched.has(index));
    const summary = {schema: 1, count: names.length, executed: ranRows.length, delegated, delegations,
      leftForSaturday: discovered.length - names.length, passed: ranRows.filter(row => row.passed === true).length,
      failed: ranRows.filter(row => row.passed === false).length, notRun, notRunReason: notRun.length ? 'stop-at' : null,
      archive, rows: ranRows};
    if (options.stopAt) summary.stopAt = options.stopAt;
    if (options.timingOnly) summary.timingMode = 'timing-only';
    const summaryPath = join(archive, 'summary.json');
    await write(summaryPath, JSON.stringify(summary, null, 2) + '\n');
    log(`Browser scenarios: ${summary.passed}/${summary.executed} executed passed; ${delegated} run by its wrapper.` +
      (notRun.length ? ` ${notRun.length} not run for time (stop time ${options.stopAt}): ${notRun.slice(0, 10).join(', ')}${notRun.length > 10 ? ` and ${notRun.length - 10} more` : ''}.` : '') +
      ` Evidence: ${summaryPath}`);
    return summary.failed ? 1 : 0;
  } finally {
    if (bundle) await cleanup(bundle);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  // LAPTOP-TURNS: takes a heavy-job turn that uses a browser (docs/FACTORY.md section 8): an ordinary turn of 20 minutes, or, for frame
  // timing (--timing-only) and long runs, an approved booking (--booking <n>). --no-turn skips it inside a job that holds a turn.
  const raw = process.argv.slice(2), who = 'run-browser-scenarios-' + process.pid;
  let held;
  try { held = await gate(who, raw, {skip: raw.includes('--list'), browser: true, minutes: raw.includes('--all') ? 60 : 20, alone: raw.includes('--timing-only'), exempt: process.env.LAPTOP_TURN_EXEMPT === '1'}); }
  catch (cause) { console.error('Browser scenario suite: ' + cause.message); process.exit(2); }
  main(held.args).then(code => { process.exitCode = code; })
    .catch(error => { console.error(`Browser scenario suite: ${error.message}`); process.exitCode = 2; })
    .finally(() => held.done());
}
