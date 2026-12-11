// Clinker sitting, on the camera stand (PEOPLE-REBUILD-LATER-NIGHTS): PEOPLE_STAND=clinker PEOPLE_STAND_TRIAL=clinker.
// Clinker is placed where Night 5 places him on the Girder Bridge (the `bridge-talk` step of night5Job), sitting
// against the girder under his blanket of sacks. The sheet shows him by day from four sides; the arrival cut's own
// camera, its whole frame and cut at full size from a 1920 by 1200 window; and his face and his hand from 2.5 m. The
// second row keeps a cell free for the real screen's picture of him, which the look sheet's composer puts there.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {night5Job} from '../../../src/world/jobs/night-5.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {newWorld} from '../../../src/world/open/open-record.js';
import {pageFunctions as yard} from '../../yard-page.mjs';
import {familyPage as page} from './families.mjs';

const W = 528, H = 520;
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

// How Clinker sits, measured on the drawn body in his own frame (x to his right-named side, y up from the ground he
// sits on, z ahead of him): his joints, the lowest point of his body, the lowest of his soles, and the blanket's box.
function measure() {
  const q = window.familyStand, group = q.api.scene.getObjectByName('Wasteland story people');
  const root = group.getObjectByName('story-person-clinker');
  root.updateMatrixWorld(true);
  const r = v => v.toArray().map(x => +x.toFixed(3));
  const joints = {};
  let body = null, blanket = null;
  root.traverse(n => {
    if (n.isBone) joints[n.name.replace(/_\d+$/, '').replace(/\./g, '')] = r(root.worldToLocal(n.getWorldPosition(n.position.clone())));
    if (n.isSkinnedMesh && n.visible) body = n;
    if (n.name === "Clinker's sack blanket") blanket = n;
  });
  let lowest = Infinity, back = Infinity, seat = Infinity;
  const p = root.position.clone();
  for (let i = 0; i < body.geometry.attributes.position.count; i += 3) {
    root.worldToLocal(body.getVertexPosition(i, p).applyMatrix4(body.matrixWorld));
    lowest = Math.min(lowest, p.y); back = Math.min(back, p.z);
    // His seat: the lowest of him under his hips, behind his knees.
    if (p.z < joints.pelvis[2] + .12) seat = Math.min(seat, p.y);
  }
  const out = {joints, lowest: +lowest.toFixed(3), seat: +seat.toFixed(3), back: +back.toFixed(3), rootY: +root.position.y.toFixed(3),
    blanket: !!blanket && blanket.visible};
  if (blanket) {
    blanket.geometry.computeBoundingBox();
    out.blanketTriangles = (blanket.geometry.index?.count ?? blanket.geometry.attributes.position.count) / 3;
    // How far above the cloth his right elbow, wrist and left wrist are (negative: under it).
    const {Raycaster, Vector3} = window.P4KitsQa, ray = new Raycaster();
    out.above = {};
    for (const name of ['forearmR', 'handR', 'handL']) {
      const at = root.localToWorld(new Vector3(...joints[name]));
      ray.set(new Vector3(at.x, at.y + 2, at.z), new Vector3(0, -1, 0));
      const hit = ray.intersectObject(blanket, false)[0];
      out.above[name] = hit ? +(at.y - hit.point.y).toFixed(3) : null;
    }
  }
  return out;
}

// What stands round his place: how far from it, 0.35 m above the deck, the nearest thing is in each of 32 directions
// (0 is +z, turning towards +x), out to 4 m. The girder shows as the near run.
function around(at) {
  const q = window.familyStand, {Raycaster, Vector3} = window.P4KitsQa, scene = q.api.scene;
  const people = scene.getObjectByName('Wasteland story people'), meshes = [];
  scene.traverseVisible(n => { if (n.isMesh && !n.isSkinnedMesh && !/sky/i.test(n.name) && n.geometry?.attributes.position) meshes.push(n); });
  people?.traverse(n => { const i = meshes.indexOf(n); if (i >= 0) meshes.splice(i, 1); });
  const ray = new Raycaster();
  ray.camera = q.api.camera;
  const root = people.getObjectByName('story-person-clinker'), y = root.position.y + .35, out = [];
  for (let k = 0; k < 32; k++) {
    const a = k * Math.PI / 16;
    ray.set(new Vector3(at.x, y, at.z), new Vector3(Math.sin(a), 0, Math.cos(a)));
    ray.far = 4;
    const hit = ray.intersectObjects(meshes, false)[0];
    out.push(hit ? +hit.distance.toFixed(2) : null);
  }
  // Heights above his root of the first thing under each place of a grid in his own frame (rows from 2 m behind him
  // to 2 m ahead, columns from 2 m to his left-named side to 2 m to his right-named side), every half metre.
  const yaw = root.rotation.y, grid = [];
  for (let b = -4; b <= 4; b++) {
    const row = [];
    for (let s = -4; s <= 4; s++) {
      const x = at.x + Math.sin(yaw) * b * .5 + Math.cos(yaw) * s * .5, z = at.z + Math.cos(yaw) * b * .5 - Math.sin(yaw) * s * .5;
      ray.set(new Vector3(x, root.position.y + 3, z), new Vector3(0, -1, 0)); ray.far = 8;
      const hit = ray.intersectObjects(meshes, false)[0];
      row.push(hit ? +(hit.point.y - root.position.y).toFixed(2) : null);
    }
    grid.push(row);
  }
  // On Night 5 the scene lifts him onto the bridge's drawn deck, 3 cm above it. The stand does the same.
  ray.set(new Vector3(at.x + Math.sin(yaw) * .3, root.position.y + 3, at.z + Math.cos(yaw) * .3), new Vector3(0, -1, 0)); ray.far = 8;
  const deck = ray.intersectObjects(meshes, false)[0];
  q.lift = deck ? deck.point.y - root.position.y + .03 : 0;
  return {rays: out, grid, yaw: +yaw.toFixed(3), lift: +q.lift.toFixed(3)};
}

export async function clinkerStand(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  await context.command('Emulation.setDeviceMetricsOverride', {width: 800, height: 540, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices,warlord-cards&harness=story-people&p4-kits-native=1');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only game menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  // Night 5's own placing of Clinker, and its arrival cut's camera.
  const step = night5Job(45, {world: newWorld({night: 5, seed: 45, embers: 2})}).steps.find(row => row.id === 'bridge-talk');
  const [placed] = step.chapterStage.positions, cut = step.camera;
  const at = {...placed.position};
  const job = night1Job(29);
  const start = job.steps.find(s => s.id === 'walk-hearth');
  Object.assign(start, {carStart: {x: at.x + 30, z: at.z - 30, heading: 0}, footStart: {x: cut.position.x, y: at.y, z: cut.position.z, heading: 0}});
  job.steps = [start, ...job.steps.filter(s => s !== start)];
  await call(job => { if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job})) throw Error('World job did not start'); }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status==='racing' && window.__qaApp.duel.state.fighter && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'", 'on foot in the Scablands', 120000);
  const height = 50 + 3 * (26 + H + 8) + 10;
  // No open land: in the open land a sleeper lies on a side, and Night 5 is not the open land.
  await call(page.prepare, at, null, createNight2({seed: 29}), '() => null', height);
  await context.evaluate('window.familyLabel = ' + page.label.toString());
  await call(() => { window.familyStand.gate = {x: 0, y: 0, z: 0}; });
  await call(page.setPeople, createStoryPeople([placed]), ['clinker']);
  await context.waitFor(script(page.loaded), 'Clinker', 30000);
  await call(page.settle, 50);
  const report = {at, yaw: placed.yaw, around: await call(around, at), measure: await call(measure), shots: {}};
  await call(page.text, [process.env.PEOPLE_CLINKER_ROUND ?? 'Clinker sitting against the girder under his blanket of sacks (Night 5, the Girder Bridge)'], 10, 28, 22, '#fff', true);
  let y = 50;
  // The camera angles turn with him, so "front" faces him wherever the bridge points him.
  const yaw = placed.yaw;
  await call(page.text, ['By day on the bridge where Night 5 sits him, from 3.2 m: front, three-quarter, side and back'], 8, y + 16, 15);
  y += 26;
  for (const [i, [words, turn]] of [['front', 0], ['three-quarter', .75], ['side', Math.PI / 2], ['back', Math.PI]].entries())
    report.shots[words] = await call(page.shot, {x: i * W, y, w: W, h: H, angle: yaw + turn, distance: 3.2, rise: .55, height: .45, fov: 40, window: [1200, 1200], scale: .8, label: words});
  y += H + 8;
  await call(page.text, ['The arrival cut\'s own camera (Night 5, bridge-talk): its whole frame; and by day, cut at full size from a 1920 x 1200 window'], 8, y + 16, 15);
  y += 26;
  const eye = [cut.position.x, cut.position.y, cut.position.z], look = [cut.target.x, cut.target.y, cut.target.z];
  report.shots.cutWhole = await call(page.shot, {eye, look, fov: cut.fov, x: 0, y, w: 2 * W, h: H, height: .45, window: [1920, 1200], scale: .55, label: 'Arrival cut, the whole frame'});
  // The third cell is left for the real screen's picture of him (the look sheet's composer puts it there).
  report.shots.cut = await call(page.shot, {eye, look, fov: cut.fov, x: 3 * W, y, w: W, h: H, height: .45, window: [1920, 1200], label: 'Arrival cut by day, full size'});
  y += H + 8;
  await call(page.text, ['His face and his hand from 2.5 m, at full size; and from above his knees'], 8, y + 16, 15);
  y += 26;
  for (const [i, [words, turn, rise, high]] of [['face, front', .15, .35, .75], ['face, three-quarter', -.7, .35, .75], ['hand on the knee', .6, .5, .5], ['from above', .2, 2.2, .4]].entries())
    report.shots[words] = await call(page.shot, {x: i * W, y, w: W, h: H, angle: yaw + turn, distance: 2.5, rise, height: high, fov: 40, window: [1920, 1200], label: words});
  const jpg = await call(page.sheet);
  const path = join(context.outputDir, 'clinker.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'clinker-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('clinker: ' + JSON.stringify(report));
}
