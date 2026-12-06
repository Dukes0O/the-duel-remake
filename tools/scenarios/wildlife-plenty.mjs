// WILD-PLENTY look check (docs/HELI_WILDLIFE.md sections 3.2, 3.3 and 3.6, switch wildlife-plenty): how busy the verge
// is in a race with the switch on, at Tremblant Woods and at Panorama Ridge. For each course the herds of race 1 on a
// fixed play day are planned here from the rules (with the roadside herds of wildlife-hits), the car is put where a
// driver sees the most animals on the next 250 m, and one picture is taken in the normal chase view. It also prints how
// many herds and animals a lap holds, so the pictures can be judged against the numbers. The race's own loop is
// stopped; only this check moves the car. Memory-only saves, no frame timing. Run:
//   node tools/browser-harness.mjs scenario wildlife-plenty
import {APPROVED_MODEL_IDS} from '../../src/wildlife-models.js';
import {placeWildlife} from '../../src/wildlife.js';
import {referenceLap} from '../../src/reference-laps.js';
import {Course} from '../../src/course.js';
import {COURSE} from '../../src/config.js';

const SIZE = {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false};
const DAY = 20800;   // the play day tools/test-wildlife-crossing.mjs uses; race 1 of it
const COURSES = ['tremblant-woods', 'panorama-ridge'];
const AHEAD = [25, 250];   // metres of road ahead of the car the busiest place is counted over
const MENU_READY = `window.__qaApp?.visualReady && !!window.__render && document.querySelector('#view3d')?.dataset.vehicleAsset==='ready'`;
const frames = (count, wait = 30) => `(async () => { for (let i = 0; i < ${count}; i++) { window.__render.renderFrame(); await new Promise(r => setTimeout(r, ${wait})); } })()`;
// The animals drawn right now (every visible model under a herd; not the pools or the rings).
const DRAWN = `(() => {
  const group = window.__render.scene.getObjectByName('Wildlife'); let drawn = 0;
  group?.traverse(node => { if (node.parent?.parent === group && node.visible && node.name !== 'Wildlife blood' && node.name !== 'Counted ring') drawn++; });
  return {drawn, status: document.querySelector('#view3d').dataset.wildlife ?? ''};
})()`;

// Race 1's herds on DAY, as the view plans them with both switches on, and the place with the most animals ahead.
export function plan(id) {
  const definition = COURSE.find(row => row.id === id), course = new Course(definition, definition.layoutSeed ?? 1989);
  const lap = referenceLap(id, 'fixed') ?? referenceLap(id, 'route_a');
  const placed = placeWildlife({courseId: id, playDay: DAY, raceNumber: 1, course, roadside: true, plenty: true, referenceLap: lap, approvedModels: APPROVED_MODEL_IDS});
  const animals = placed.spots.flatMap(spot => spot.animals.map(animal => ({s: course.nearest(animal.x, animal.z).s, roadside: animal.roadside === true})));
  const ahead = (from, to) => course.closed ? ((to - from) % course.length + course.length) % course.length : to - from;
  let best = null;
  for (let s = 0; s < course.length - AHEAD[1]; s += 10) {
    const count = animals.filter(animal => { const d = ahead(s, animal.s); return d >= AHEAD[0] && d <= AHEAD[1]; }).length;
    if (!best || count > best.count) best = {s, count};
  }
  return {id, length: Math.round(course.length), lapSeconds: lap ? lap.lapMs / 1000 : null, herds: placed.spots.length,
    animals: animals.length, roadside: animals.filter(animal => animal.roadside).length, best};
}

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', SIZE);
  const results = [];
  for (const id of COURSES) {
    const planned = plan(id);
    if (!planned.best || planned.best.count < 4) throw Error(`The fixed day should plan a busy stretch at ${id}: ${JSON.stringify(planned)}`);
    await context.navigate('/tools/menu-check.html?flags=wildlife,wildlife-hits,wildlife-plenty');
    await context.waitFor(MENU_READY, `the menu with more animals (${id})`, 90_000);
    await context.evaluate(`globalThis.__qaWildlifeDay = ${DAY}`);
    await startRace(context, id);
    await context.waitFor(`/animals/.test(document.querySelector('#view3d').dataset.wildlife ?? '')`, 'animals planned', 30_000);
    // The car stands at the start of the busiest stretch, in the middle of the road, in the normal chase view.
    await context.evaluate(`(() => { const a = window.__qaApp, st = a.duel.state; a.cameraMode = 'chase'; st.s = ${planned.best.s}; st.lateral = 0; st.speedMph = 0; st.headingError = 0; })()`);
    await context.evaluate(frames(80));
    const seen = await context.evaluate(DRAWN);
    // At least the animals planned on the stretch ahead (all within the 300 m the switch draws), and never fewer than four.
    if (seen.drawn < Math.max(4, planned.best.count)) throw Error(`A busy verge at ${id} should draw its animals: ${JSON.stringify({planned, seen})}`);
    await context.screenshot(`verge-${id}`);
    results.push({...planned, drawn: seen.drawn, status: seen.status});
  }
  console.log('PLENTY ' + JSON.stringify({day: DAY, race: 1, ahead: AHEAD, courses: results}));
}

async function startRace(context, id) {
  await context.evaluate(`(() => {
    const a = window.__qaApp; a.audio.setMuted?.(true);
    if (!a.player) a.addPlayer('Wildlife QA');
    let index = -1; for (let i = 0; i < 80; i++) if (a.getMenuCourse(i)?.def.id === ${JSON.stringify(id)}) { index = i; break; }
    if (index < 0) throw Error(${JSON.stringify(id)} + ' not in the menu');
    // A throwaway memory career that owns every course.
    a.profile = {...a.profile, courses: {version: 1, unlocked: Array.from({length: 80}, (_, i) => a.getMenuCourse(i)?.def.id).filter(Boolean)}}; a._saveProfile();
    if (!a.startCampaign({mode: 'timetrial', startStage: index, car: 'falcone_f42', seed: 1989, difficulty: 'casual'})) throw Error('Race start rejected: ' + a.courseAccessMessage);
    document.head.insertAdjacentHTML('beforeend', '<style>details,#overlay{display:none!important}</style>');
    // Only this check moves the car; traffic stays where the start put it and startles nothing.
    a.stop();
  })()`);
  await context.waitFor(`window.__qaApp.duel.state.status !== 'menu' && window.__qaApp.visualReady`, 'the race is on', 90_000);
}
