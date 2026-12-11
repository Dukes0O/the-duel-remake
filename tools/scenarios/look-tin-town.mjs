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
  const heading = view.car ? Math.atan2(view.toward.x - view.from.x, view.toward.z - view.from.z) : Math.PI;
  const pose = course.nearest(at.x, at.z), turn = heading - course.at(pose.s).heading;
  app.setCamera('chase');
  Object.assign(state, {s: pose.s, prevS: pose.s, lateral: pose.lateral, prevLateral: pose.lateral,
    airborne: false, airHeight: 0, groundHeight: course.groundAt(pose.s, pose.lateral).y,
    yawVelocity: 0, pushVelocity: 0, speedMph: 0, headingError: Math.atan2(Math.sin(turn), Math.cos(turn))});
  Object.assign(state.arena.worldJob.job.stepState, {brandBriefed: true, brandsUsed: 1, brandElapsed: dusk ? duskSeconds : 0, dusk: dusk ? 1 : 0});
  if (view.car) app.inspectionCamera = null;
  else {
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
  return {car: view.car, inspection: app.inspectionCamera, captionHidden: !!document.getElementById('look-tin-town-ui')};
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
  for (const dusk of [false, true]) for (const view of TIN_TOWN_VIEWS) {
    const name = `${dusk ? 'dusk' : 'day'}-${view.name}`;
    const placed = await context.evaluate(source(place, view, dusk, BRAND_RULE.duskSeconds, parking));
    // Light the Town's own clock starts the evening as soon as the job begins, so day is any evening under a twentieth.
    await context.waitFor(dusk ? "document.querySelector('#view3d')?.dataset.evening === '1.00'"
      : "Number(document.querySelector('#view3d')?.dataset.evening) < .05", name + ' light', 30000);
    // The chase spring, the streamed ground and the exposure settle after the car is moved.
    await new Promise(resolve => setTimeout(resolve, 3500));
    const camera = await context.evaluate("(() => { const api = window.__render; return {eye: api.camera.position.toArray(), fov: api.camera.fov}; })()");
    await context.screenshot(name);
    report.pictures.push({name, view, placed, camera});
  }
  await writeFile(join(context.outputDir, 'look-tin-town.json'), JSON.stringify(report, null, 2) + '\n');
}
