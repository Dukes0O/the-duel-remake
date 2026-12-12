// SCABLANDS-LAND-REST: Tin Town at a town's size, as the player sees it. Memory-only saves; the same recipe runs on the
// base build and on the card's build, so the two sets of pictures are taken from the same places. Light the Town is the
// job (as in tin-town-gate-road): its own step clock gives day (dusk 0) and dusk (dusk 1). The car pictures use the chase
// camera, the player's nearest outside camera; the on-foot pictures put the eye 1.65 m above the drawn ground.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {TIN_TOWN_GATE} from '../../src/world/tin-town-gate.js';
import {LAND} from '../../src/world/scablands-names.js';
import {BRAND_RULE} from '../../src/world/jobs/brand-rule.js';
import {pageSource as job2} from '../yard-page.mjs';
import {EVERBURN_JOBS} from '../fixtures/everburn-parts.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const town = (east, south) => { const at = LAND.at('tin-town', east, south); return {x: at.x, z: at.z}; };
const gate = {x: TIN_TOWN_GATE.x, z: TIN_TOWN_GATE.z};

// Each view: a car at `from` facing `toward` (chase camera), or an eye at `from` looking at `toward` (on foot).
export const TIN_TOWN_VIEWS = Object.freeze([
  {name: 'east-road-60', car: true, from: {x: gate.x, z: gate.z + 60}, toward: gate},
  {name: 'east-road-20', car: true, from: {x: gate.x, z: gate.z + 20}, toward: gate},
  {name: 'ridge-road-end', car: true, from: town(-138, -108), toward: town(-60, -20)},
  {name: 'foot-west-street', car: false, from: town(-34, 3), toward: town(-90, 1)},
  {name: 'foot-gate-street', car: false, from: town(-31, 57), toward: town(-52, 38)},
  // Round 2, from the player's own walking camera (first person, src/onfoot-camera.js): West Street looking west, a little north,
  // with the West Row on the right and the open west fence's runs either side of its gap; and the Ridge Row's east shack beside
  // old block 1's west shacks, by day, for the shacks' wear at full size.
  // The fence's north-west run stands behind the West Row from anywhere on West Street, so a second picture from the west gap
  // looks north along the inside of the fence to it.
  {name: 'walk-west-street', walk: true, from: town(-28, 4), toward: town(-90, -4)},
  {name: 'walk-west-gap', walk: true, from: town(-79, 7), toward: town(-80, -45)},
  {name: 'walk-shack-cut', walk: true, day: true, from: town(-31, -40), toward: town(-32, -60)},
  // WEST-STREET-STANDING: across West Street's market from the street, on foot.
  {name: 'walk-west-market', walk: true, from: town(-45, -3), toward: town(-50, -20)},
  // Round 2: West Street from its west end, inside the gap, looking east, the market on the left; and the stalls at full size by day.
  {name: 'walk-gap-east', walk: true, from: town(-74, 3), toward: town(-36, -7)},
  {name: 'walk-stall-cut', walk: true, day: true, from: town(-47.6, -8.2), toward: town(-49.4, -15)},
]);

const prepareView = () => {
  window.__qaApp.audio.setMuted(true);
  for (const label of ['Measure frame pacing']) {
    const button = [...document.querySelectorAll('button')].find(node => node.textContent === label);
    if (button) button.closest('details').hidden = true;
  }
  document.querySelector('#performance-results')?.closest('details') && (document.querySelector('#performance-results').closest('details').hidden = true);
};

const place = (view, dusk, duskSeconds, parking) => {
  const app = window.__qaApp, course = app.duel.course, state = app.duel.state;
  const at = view.car ? view.from : parking;
  // Back in the car for a car or inspection view; a walker this recipe put down is taken away again.
  if (!view.walk) { state.onFoot = false; if (window.__lookWalker) { state.fighter = null; window.__lookWalker = false; } }
  const heading = view.car ? Math.atan2(view.toward.x - view.from.x, view.toward.z - view.from.z) : Math.PI;
  const pose = course.nearest(at.x, at.z), turn = heading - course.at(pose.s).heading;
  app.setCamera('chase');
  Object.assign(state, {s: pose.s, prevS: pose.s, lateral: pose.lateral, prevLateral: pose.lateral,
    airborne: false, airHeight: 0, groundHeight: course.groundAt(pose.s, pose.lateral).y,
    yawVelocity: 0, pushVelocity: 0, speedMph: 0, headingError: Math.atan2(Math.sin(turn), Math.cos(turn))});
  Object.assign(state.arena.worldJob.job.stepState, {brandBriefed: true, brandsUsed: 1, brandElapsed: dusk ? duskSeconds : 0, dusk: dusk ? 1 : 0});
  if (view.car) app.inspectionCamera = null;
  else if (view.walk) {
    // The player on foot, as the game puts a walker down (world-job.js placeWorldFighter), facing the view, with the walking camera.
    // Light the Town starts in the car, so the walker is made here with the fields src/onfoot.js createFighter gives one.
    if (!state.fighter) {
      window.__lookWalker = true;
      state.fighter = {x: 0, y: 0, z: 0, s: 0, lateral: 0, groundY: 0, yaw: 0, pitch: 0, airHeight: 0, verticalSpeed: 0, jumpHeld: false,
        health: 100, maxHealth: 100, knockedDown: false, knockdownRemaining: 0, respawns: 0, contacts: 0, slopeStops: 0,
        boundaryStops: 0, steps: 0, speed: 0, crewId: state.crewId || 'rook', sprintMultiplier: 1, bailTumbleSeconds: 0};
      state.fighterInput = {}; state.footPresentation = null;
    }
    const fighter = state.fighter;
    const near = course.nearest(view.from.x, view.from.z), land = window.__render.scene.getObjectByName('The Scablands');
    const y = land.userData.drawnGroundHeightAt(view.from.x, view.from.z);
    Object.assign(fighter, {x: view.from.x, z: view.from.z, y, groundY: y, s: near.s, lateral: near.lateral, airHeight: 0,
      yaw: Math.atan2(view.toward.x - view.from.x, view.toward.z - view.from.z), pitch: -.06});
    state.onFoot = true; app.inspectionCamera = null; app.setFootCamera?.('first-person');
  } else {
    const land = window.__render.scene.getObjectByName('The Scablands');
    const y = land.userData.drawnGroundHeightAt(view.from.x, view.from.z), ty = land.userData.drawnGroundHeightAt(view.toward.x, view.toward.z);
    app.inspectionCamera = {position: [view.from.x, y + 1.65, view.from.z], target: [view.toward.x, ty + 1.65, view.toward.z]};
  }
  app.onFrame?.(state, 0);
  // The story caption (Auntie's lines, the stage's .race-callout) stands over the middle of the view; the pictures are of the
  // town, so it is hidden.
  if (!document.getElementById('look-tin-town-ui')) {
    const style = document.createElement('style'); style.id = 'look-tin-town-ui';
    style.textContent = '.race-callout{visibility:hidden!important}';
    document.head.appendChild(style);
  }
  return {car: view.car, walk: !!view.walk && state.onFoot, inspection: app.inspectionCamera, captionHidden: !!document.getElementById('look-tin-town-ui')};
};

const hideHeld = () => {
  for (const name of ['First-person hands and gear', 'Carried town brand']) window.__render.scene.getObjectByName(name)?.traverse(node => node.layers.set(31));
  if (!document.getElementById('look-tin-town-walk')) {
    const style = document.createElement('style'); style.id = 'look-tin-town-walk';
    style.textContent = '.world-hud-minimap{visibility:hidden!important}';
    document.head.appendChild(style);
  }
  window.__render.renderFrame?.();
  return true;
};
const showHeld = () => {
  for (const name of ['First-person hands and gear', 'Carried town brand']) window.__render.scene.getObjectByName(name)?.traverse(node => node.layers.set(0));
  document.getElementById('look-tin-town-walk')?.remove();
  return true;
};

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,warlord-cards,scablands-realism&harness=look-tin-town');
  await context.waitFor(job2('ready'), 'memory-only menu', 60000);
  await context.evaluate(job2('prepare'));
  await context.waitFor(job2('yard'), 'yard', 60000);
  await context.evaluate(job2('start', EVERBURN_JOBS[1]));
  await context.waitFor(job2('loaded', 'everburn-get-out-and-walk'), 'Light the Town and its art', 120000);
  await context.evaluate(source(prepareView));
  if (!await context.evaluate("window.name.startsWith('__duel_qa_tab_v2:')")) throw Error('Memory-only saves required');
  const report = {card: 'SCABLANDS-LAND-REST', memoryOnly: true, quality: 'performance', camera: 'chase for the car views, eye height for on foot', pictures: []};
  // The car waits on the East Road 150 m out while an on-foot picture is taken.
  const parking = {x: gate.x, z: gate.z + 150};
  for (const dusk of [false, true]) for (const view of TIN_TOWN_VIEWS.filter(view => !(dusk && view.day))) {
    const name = `${dusk ? 'dusk' : 'day'}-${view.name}`;
    const placed = await context.evaluate(source(place, view, dusk, BRAND_RULE.duskSeconds, parking));
    if (placed.error) throw Error(name + ': ' + placed.error);
    // Light the Town's own clock starts the evening as soon as the job begins, so day is any evening under a twentieth.
    await context.waitFor(dusk ? "document.querySelector('#view3d')?.dataset.evening === '1.00'"
      : "Number(document.querySelector('#view3d')?.dataset.evening) < .05", name + ' light', 30000);
    // The chase spring, the streamed ground and the exposure settle after the car is moved.
    await new Promise(resolve => setTimeout(resolve, 3500));
    const camera = await context.evaluate("(() => { const api = window.__render; return {eye: api.camera.position.toArray(), fov: api.camera.fov}; })()");
    // On foot the picture is the walking camera's view of the land: the hands, the gear and the brand they hold and the small map
    // in the corner would cover the ground being judged, so they are left out of it (onto a layer the camera does not draw).
    if (view.walk) await context.evaluate(source(hideHeld));
    await context.screenshot(name);
    if (view.walk) await context.evaluate(source(showHeld));
    report.pictures.push({name, view, placed, camera});
  }
  await writeFile(join(context.outputDir, 'look-tin-town.json'), JSON.stringify(report, null, 2) + '\n');
}
