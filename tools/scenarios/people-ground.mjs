// Do the game's own scenes stand story people into the drawn ground? (PEOPLE-REBUILD-NIGHT-2: the camera stand's
// figures stand 2.5 cm into it.) Night 2's people at the gate, at the camp and at the pump, as the game places them,
// and one person on the stand's own spot. For each person: the lowest point of the soles, and the ground the game
// draws under that point, found by a ray down onto everything drawn except the people: the near ground, or a road's
// ribbon where one lies on it. Night 2's people must stand on that surface to within 1 cm; the stand's spot is
// reported only. Also writes gate-8m.png, the gate's people from 8 m.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';
import {createStoryPeople} from '../../src/world/jobs/story-people.js';
import {night2Cast} from '../../src/world/jobs/night-2-sites.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {pageFunctions as yard} from '../yard-page.mjs';

const first = NIGHT_1_SITES.home.position;
// The stand's spot, 6 m from Night 1's home, at the ground's height there (the home's own height is 6 cm above it).
const standSpot = {x: first.x, y: scablandsSurfaceHeightAt(first.x, first.z - 6), z: first.z - 6};
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

function prepare() {
  const app = window.__qaApp, s = app.duel.state;
  if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
    throw Error('Memory-only tab required');
  app.stop();
  const w = s.arena.worldJob;
  app.setFootCamera('first-person');
  Object.assign(s, {onFoot: true, paused: false});
  w.job.stepState = {};
  w.night1 = null; w.night2 = null; w.open = null;
  window.groundCheck = {w, s, app, api: window.__render};
}

function place(people, p) {
  const q = window.groundCheck, f = q.s.fighter;
  q.w.storyPeople = people;
  q.w.storySpeaker = null;
  // The viewer stands a few metres off one group: the view draws people within 95 m of the player.
  Object.assign(f, {x: p.x + 4, z: p.z + 4, y: p.y, groundY: p.y, speed: 0, locomotion: 'idle'});
}

// People in groups that the view draws together: each within 60 m of the group's first person.
function groups(people) {
  const left = [...people], out = [];
  while (left.length) {
    const first = left[0].position;
    const near = left.filter(p => Math.hypot(p.position.x - first.x, p.position.z - first.z) < 60);
    out.push(near);
    for (const p of near) left.splice(left.indexOf(p), 1);
  }
  return out;
}

function loaded(ids) {
  const api = window.groundCheck.api;
  api.renderFrame();
  const group = api.scene.getObjectByName('Wasteland story people');
  if (group?.userData.loadError) throw Error(group.userData.loadError);
  return ids.every(id => group?.getObjectByName('story-person-' + id)?.visible);
}

function measure(ids) {
  const q = window.groundCheck, {Raycaster, Vector3} = window.P4KitsQa, scene = q.api.scene;
  for (let i = 0; i < 3; i++) q.api.renderFrame();
  const people = scene.getObjectByName('Wasteland story people');
  const land = scene.getObjectByName('The Scablands').userData;
  const meshes = [];
  scene.traverseVisible(n => {
    if (n.isMesh && !n.isSkinnedMesh && !/sky/i.test(n.name) && n.geometry?.attributes.position) meshes.push(n);
  });
  const skip = new Set();
  people.traverse(n => skip.add(n));
  // The ground is what a sole can rest on. Paint laid over it (a see-through mesh that writes no depth and is walked over, such as Tin
  // Town's trodden paths, drawn 5 cm up) is not: it is drawn under the boots.
  const ground = meshes.filter(n => !skip.has(n) && !(n.material?.transparent && n.material.depthWrite === false && n.userData.walkThrough));
  const ray = new Raycaster();
  ray.camera = q.api.camera;
  const point = new Vector3();
  return ids.map(id => {
    const actor = people.getObjectByName('story-person-' + id);
    let low = null;
    actor.traverse(n => {
      if (!n.isSkinnedMesh || !n.visible) return;
      const count = n.geometry.attributes.position.count;
      for (let i = 0; i < count; i++) {
        n.getVertexPosition(i, point).applyMatrix4(n.matrixWorld);
        if (!low || point.y < low.y) low = point.clone();
      }
    });
    ray.set(new Vector3(low.x, low.y + 3, low.z), new Vector3(0, -1, 0));
    ray.far = 6;
    const hit = ray.intersectObjects(ground, false)[0];
    const drawn = land.drawnGroundHeightAt(low.x, low.z);
    return {id, sole: +low.y.toFixed(4), seen: hit ? +hit.point.y.toFixed(4) : null, seenOn: hit?.object.name ?? null,
      drawn: +drawn.toFixed(4), intoSeenCm: hit ? +((hit.point.y - low.y) * 100).toFixed(1) : null,
      intoDrawnCm: +((drawn - low.y) * 100).toFixed(1)};
  });
}

// The gate's people from 8 m, the distance of Night 2's gate camera, facing them at a standing eye's height.
function photograph(ids) {
  const {api} = window.groundCheck, {camera, scene, renderer} = api;
  const people = scene.getObjectByName('Wasteland story people');
  const centre = camera.position.clone().set(0, 0, 0);
  for (const id of ids) centre.add(people.getObjectByName('story-person-' + id).getWorldPosition(camera.position.clone()));
  centre.divideScalar(ids.length);
  api.renderFrame();
  camera.position.set(centre.x, centre.y + 1.6, centre.z - 8);
  camera.lookAt(centre.x, centre.y + .9, centre.z);
  camera.updateMatrixWorld(true);
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png').split(',')[1];
}

export async function run(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  await context.command('Emulation.setDeviceMetricsOverride', {width: 800, height: 540, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices,warlord-cards&harness=story-people&p4-kits-native=1');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only game menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  const job = night1Job(29);
  const start = job.steps.find(s => s.id === 'walk-hearth');
  Object.assign(start, {carStart: {x: standSpot.x + 12, z: standSpot.z - 10, heading: 0}, footStart: {...standSpot, heading: 0}});
  job.steps = [start, ...job.steps.filter(s => s !== start)];
  await call(job => { if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job})) throw Error('World job did not start'); }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status==='racing' && window.__qaApp.duel.state.fighter && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'", 'on foot in the Scablands', 120000);
  await call(prepare);
  const sets = {
    'Night 2, the gate': night2Cast('gate'),
    'Night 2, the camp': night2Cast('camp'),
    'Night 2, the pump': night2Cast('pump'),
    "the camera stand's spot": [{id: 'rell', position: standSpot}],
  };
  const report = {};
  for (const [name, rows] of Object.entries(sets)) {
    const people = createStoryPeople(rows).filter(p => p.action !== 'sleep' && p.action !== 'sit' && !p.seat);
    report[name] = [];
    for (const group of groups(people)) {
      await call(place, people, group[0].position);
      const ids = group.map(p => p.figure ?? p.id);
      await context.waitFor(script(loaded, ids), name, 60000);
      report[name].push(...await call(measure, ids));
      if (name === 'Night 2, the gate' && ids.includes('rell')) {
        const output = join(context.outputDir, 'gate-8m.png');
        await writeFile(output, Buffer.from(await call(photograph, ids), 'base64'));
        context.screenshots.push(output);
      }
    }
    const into = report[name].map(r => r.intoSeenCm).filter(v => v !== null);
    console.log(`${name}: soles into the drawn ground ${into.map(v => v.toFixed(1)).join(', ')} cm ` +
      `(${report[name].map(r => r.id).join(', ')})`);
  }
  await writeFile(join(context.outputDir, 'people-ground.json'), JSON.stringify(report, null, 2) + '\n');
  // The game's own scenes: every planted sole on the top surface drawn under it (ground or road) to within 1 cm.
  // The camera stand's spot is reported only.
  const off = Object.entries(report).filter(([name]) => name.startsWith('Night 2'))
    .flatMap(([name, rows]) => rows.filter(row => row.intoSeenCm === null || Math.abs(row.intoSeenCm) > 1)
      .map(row => `${name}: ${row.id} ${row.intoSeenCm} cm into ${row.seenOn}`));
  if (off.length) throw Error('People not on the drawn surface within 1 cm: ' + off.join('; '));
}
