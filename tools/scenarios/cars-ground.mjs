// Do cars' tyres rest on the surface the game draws under them? (CARS-ON-THE-ROAD: they sat 5.5 to 7.7 cm under a road's
// ribbon, which is drawn 6 cm above the ground and paints over anything below it.) Three cars, each on the East Road
// outside the Tin Town gate, on the Tin road and on bare land: for each tyre, its lowest point and the first surface drawn
// under it, found by a ray straight down onto everything drawn except the car. A tyre rests 1 cm above the ground on every
// course (TIRE_CLEARANCE), so each must lie within 2.5 cm of that: the road's ribbon is laid in straight 12 m pieces, so its
// slope differs a little from the ground the car tilts on, by up to 2 cm between the axles where the East Road leaves the
// gate. Also writes cars-ground.json with the numbers, in centimetres and in pixels from the chase camera.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {TIRE_CLEARANCE} from '../../src/vehicle-surface.js';

const PLACES = {
  'East Road at the Night 2 gate': {at: {x: 5975, z: 100}, toward: {x: 5975, z: 62}},
  'Tin road into Tin Town': {at: {x: 5942, z: 350}, toward: {x: 5975, z: 300}},
  'bare land': {at: {x: 6150, z: 300}, toward: {x: 6150, z: 400}},
};
const CARS = ['falcone_f42', 'titan_monster', 'dusthawk_rally'];
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

function setCar(key) { window.__qaApp.duel.state.car = key; }

function measure() {
  const {scene, camera, renderer} = window.__render, {Raycaster, Vector3} = window.P4KitsQa;
  for (let i = 0; i < 3; i++) window.__render.renderFrame();
  let car = null, best = Infinity;
  scene.traverseVisible(n => {
    if (!n.userData?.wheels?.length) return;
    const at = n.getWorldPosition(new Vector3()), d = at.distanceTo(camera.position);
    if (d < best) { best = d; car = n; }
  });
  if (!car) throw Error('No car with wheels in view');
  const own = new Set();
  car.traverse(n => own.add(n));
  const ground = [];
  scene.traverseVisible(n => {
    if (n.isMesh && !own.has(n) && !n.isSkinnedMesh && !/sky|dome|dust|atmosphere/i.test(n.name) && n.geometry?.attributes.position) ground.push(n);
  });
  const ray = new Raycaster(), point = new Vector3(), height = renderer.domElement.clientHeight;
  ray.camera = camera;
  const drawnFeet = scene.getObjectByName('The Scablands')?.userData.drawnFeet;
  const screenY = p => (1 - p.clone().project(camera).y) / 2 * height;
  const st = window.__qaApp.duel.state;
  const tyres = car.userData.wheels.map((wheel, index) => {
    let low = null;
    wheel.updateMatrixWorld(true);
    wheel.traverse(n => {
      if (!n.isMesh || !n.geometry?.attributes.position) return;
      const count = n.geometry.attributes.position.count;
      for (let i = 0; i < count; i++) {
        n.getVertexPosition(i, point).applyMatrix4(n.matrixWorld);
        if (!low || point.y < low.y) low = point.clone();
      }
    });
    if (!low) return {index, error: 'no tyre mesh'};
    ray.set(new Vector3(low.x, low.y + 3, low.z), new Vector3(0, -1, 0));
    ray.far = 8;
    const hit = ray.intersectObjects(ground, false)[0];
    const surface = hit ? new Vector3(low.x, hit.point.y, low.z) : null;
    return {index, tyre: +low.y.toFixed(4), surface: hit ? +hit.point.y.toFixed(4) : null, on: hit?.object.name ?? null,
      intoCm: hit ? +((hit.point.y - low.y) * 100).toFixed(1) : null,
      standingAt: drawnFeet ? +drawnFeet.standingAt(low.x, low.z).toFixed(4) : null,
      intoPixels: surface ? +(screenY(low) - screenY(surface)).toFixed(2) : null,
      metresFromCamera: +low.distanceTo(camera.position).toFixed(1)};
  });
  return {car: st.car, model: car.name, groundHeight: st.groundHeight, tyres};
}

export async function run(context) {
  // The page offers the ray tools (window.P4KitsQa) only with this flag; the open land is the night mail's, before it starts.
  const ctx = Object.create(context);
  ctx.navigate = url => context.navigate(url + '&p4-kits-native=1');
  const id = 'night-mail';
  const world = applyEffects(newWorld({seed: 1234, night: 7, embers: 8}), {
    id: 'qa/night-mail', effects: [{type: 'thread', id, to: 'call'}],
  }).world;
  const first = Object.values(PLACES)[0];
  const {evaluate} = await openFriendsScenario(ctx, id, world, first.at, first.toward);
  await evaluate('setClock', DUSK_START - 600);
  const report = {};
  for (const car of CARS) {
    await context.evaluate(script(setCar, car));
    for (const [name, place] of Object.entries(PLACES)) {
      await evaluate('placeCar', place.at, place.toward);
      for (let i = 0; i < 4; i++) await evaluate('advance', .25);
      await evaluate('placeCar', place.at, place.toward);
      await evaluate('advance', .05);
      // A new car's model loads over a few frames, and the chase camera settles behind it.
      await new Promise(done => setTimeout(done, 2500));
      const row = await context.evaluate(script(measure));
      if (row.car !== car || row.model !== car) throw Error(`Measured ${row.model}, not ${car}`);
      report[car + ' / ' + name] = row;
      if (car === CARS[0]) await context.screenshot(name.replace(/[^a-z0-9]+/gi, '-').toLowerCase());
    }
  }
  await writeFile(join(context.outputDir, 'cars-ground.json'), JSON.stringify(report, null, 2) + '\n');
  for (const [name, row] of Object.entries(report))
    console.log(`${name}: tyres into the drawn surface ${row.tyres.map(tyre => tyre.intoCm).join(', ')} cm`);
  // How far each tyre lies from resting on the surface: negative is into it.
  const fromResting = tyre => tyre.intoCm === null ? null : -tyre.intoCm - TIRE_CLEARANCE * 100;
  const off = Object.entries(report).flatMap(([name, row]) => row.tyres
    .filter(tyre => fromResting(tyre) === null || Math.abs(fromResting(tyre)) > 2.5)
    .map(tyre => `${name}: tyre ${tyre.index} ${tyre.intoCm} cm into ${tyre.on}`));
  if (off.length) throw Error('Tyres not resting on the drawn surface within 2.5 cm: ' + off.join('; '));
}
