// Three sleepers on the camera stand (PEOPLE-ASLEEP-POSE): PEOPLE_STAND=asleep PEOPLE_STAND_TRIAL=asleep. The game's
// asleep-on-a-stool pose on three builds: Old Smoke, a heavy man, whom Night 5 puts to sleep on a stool by the shared
// fire; Dace, a slight young man; and Wim, a child. (Asleep lying down, as Dace and Wim sleep on Night 2, keeps its own
// pose.) Each is photographed by day from the nearest camera the game uses for a person on foot: the camera where
// `talkCameraPose` (src/story/talk-view.js, the game's own function, read from that file) puts it while the person
// speaks to a player standing a metre away, with the on-foot camera's 72 degree view in a 1920 by 1200 window, cut out
// at full size, from the front, three-quarter and side.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {newWorld} from '../../../src/world/open/open-record.js';
import {beginOpenLand} from '../../../src/world/open/open-land.js';
import {pageFunctions as yard} from '../../yard-page.mjs';

const WINDOW = [1920, 1200];
const NEAR = 1;
const SLEEPERS = [
  {id: 'old-smoke', words: 'Old Smoke, a heavy man, 1.83 m, asleep on a stool (as Night 5 puts him by the shared fire)'},
  {id: 'dace', words: 'Dace, a slight young man, 1.58 m, asleep on a stool'},
  {id: 'wim', words: 'Wim, a child, 1.16 m, asleep on a stool'},
  {id: 'dunk', figure: 'road-rat-lookout', words: 'Dunk, asleep on the stool the game sets inside his chair at the Nest (townSleepSeat)'},
];
const T = {w: 528, h: 520};
const home = NIGHT_1_SITES.home.position;
const at = {x: home.x, y: home.y, z: home.z - 6};
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

function prepare(at, open, night2, talkPose, height) {
  const app = window.__qaApp, s = app.duel.state;
  if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value)
    throw Error('Memory-only tab required');
  app.stop();
  const w = s.arena.worldJob;
  app.setFootCamera('first-person');
  Object.assign(s, {onFoot: true, paused: false});
  Object.assign(s.fighter, at, {groundY: at.y, yaw: 0, pitch: -.13});
  w.job.stepState = {};
  w.night1 = null; w.night2 = null; w.open = open;
  const canvas = document.createElement('canvas');
  canvas.width = 3 * 528; canvas.height = height;
  const g = canvas.getContext('2d');
  g.fillStyle = '#171b20'; g.fillRect(0, 0, canvas.width, canvas.height);
  window.sleepTalkPose = new Function('return ' + talkPose)();
  window.sleepStand = {at, w, s, app, api: window.__render, canvas};
}

// Open ground near the home site where the surface the game draws, found by a ray, lies where the game puts a
// person's soles (as on the other stands).
function clearGround(home) {
  const q = window.sleepStand, {Raycaster, Vector3} = window.P4KitsQa, scene = q.api.scene;
  const land = scene.getObjectByName('The Scablands').userData, course = q.app.duel.course;
  const people = scene.getObjectByName('Wasteland story people');
  const ray = new Raycaster();
  ray.camera = q.api.camera;
  const meshes = [];
  scene.traverseVisible(n => {
    if (n.isMesh && !n.isSkinnedMesh && !/sky/i.test(n.name) && n.geometry?.attributes.position) meshes.push(n);
  });
  people?.traverse(n => { const i = meshes.indexOf(n); if (i >= 0) meshes.splice(i, 1); });
  const surface = (x, z) => {
    ray.set(new Vector3(x, land.drawnGroundHeightAt(x, z) + 4, z), new Vector3(0, -1, 0));
    ray.far = 8;
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? hit.point.y : null;
  };
  let best = null;
  for (const r of [6, 9, 12, 16, 20, 26]) for (let k = 0; k < 16; k++) {
    const x = home.x + r * Math.sin(k * Math.PI / 8), z = home.z + r * Math.cos(k * Math.PI / 8);
    const ok = [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([dx, dz]) => {
      const seen = surface(x + dx, z + dz), drawn = land.drawnGroundHeightAt(x + dx, z + dz);
      return seen !== null && Math.abs(seen - drawn) < .006;
    });
    const d = Math.hypot(x - home.x, z - (home.z - 6));
    if (ok && (!best || d < best.d)) best = {x, z, d};
  }
  if (!best) throw Error('No open ground near the home site');
  const n = course.nearest(best.x, best.z);
  const spot = {x: best.x, y: course.groundAt(n.s, n.lateral).y, z: best.z};
  Object.assign(q.at, spot);
  Object.assign(q.s.fighter, spot, {groundY: spot.y});
  return spot;
}

function setPeople(people, id) {
  const q = window.sleepStand, f = q.s.fighter;
  q.id = id;
  q.w.storyPeople = people;
  q.w.storySpeaker = null;
  Object.assign(f, {x: q.at.x + 40, z: q.at.z - 40, speed: 0, locomotion: 'idle'});
}

function loaded() {
  const q = window.sleepStand, api = q.api;
  api.renderFrame();
  const group = api.scene.getObjectByName('Wasteland story people');
  if (group?.userData.loadError) throw Error(group.userData.loadError);
  return !!group?.getObjectByName('story-person-' + q.id)?.visible;
}

// The game counts at most a twentieth of a second for each frame, so the sleeper is given real frames that far apart
// to sit and fall asleep.
async function settle(frames) {
  const q = window.sleepStand;
  q.s.stageTimeSec = 12;
  let last = 0;
  for (let i = 0; i < frames; i++) {
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    q.api.renderFrame();
  }
}

function text(lines, x, y, size = 14, colour = '#fff', bold = false) {
  const g = window.sleepStand.canvas.getContext('2d');
  g.font = (bold ? 'bold ' : '') + size + 'px sans-serif'; g.fillStyle = colour;
  lines.forEach((line, i) => g.fillText(line, x, y + i * (size + 6)));
}

function label(words, x, y) {
  const g = window.sleepStand.canvas.getContext('2d');
  g.font = '13px sans-serif'; g.fillStyle = '#15191d';
  const width = g.measureText(words).width + 8;
  g.fillRect(x, y, width, 18); g.fillStyle = '#fff'; g.fillText(words, x + 4, y + 14);
}

// The talk camera for a player a metre from the sleeper on the side `angle` names (0 is in front), its look raised to
// the head point as render3d does; the picture is cut at full size about the middle of the sleeper's body.
function talkShot(spec) {
  const q = window.sleepStand, {api} = q, {camera, scene, renderer} = api;
  const root = scene.getObjectByName('Wasteland story people').getObjectByName('story-person-' + q.id);
  api.renderFrame();
  const feet = root.getWorldPosition(camera.position.clone());
  const head = scene.getObjectByName('story-bubble-' + q.id).getWorldPosition(camera.position.clone());
  let headBone = null;
  root.traverse(n => { if (n.isBone && /^head/.test(n.name) && !headBone) headBone = n; });
  const seen = headBone ? headBone.getWorldPosition(camera.position.clone()) : head;
  const facing = root.rotation.y + spec.angle;
  const player = {x: feet.x + Math.sin(facing) * spec.near, z: feet.z + Math.cos(facing) * spec.near};
  const pose = window.sleepTalkPose(player, head, true);
  camera.position.set(pose.position.x, pose.position.y, pose.position.z);
  camera.lookAt(head.x, head.y + .25, head.z);
  const view = renderer.domElement, ratio = renderer.getPixelRatio(), wide = view.width / ratio, tall = view.height / ratio;
  const aspect = camera.aspect, fov = camera.fov, target = renderer.getRenderTarget();
  const cars = [];
  scene.traverse(n => { if (n.userData?.vehicleKey && n.visible) cars.push(n); });
  try {
    for (const car of cars) car.visible = false;
    renderer.setRenderTarget(null);
    renderer.setPixelRatio(1);
    renderer.setSize(spec.window[0], spec.window[1], false);
    camera.aspect = spec.window[0] / spec.window[1]; camera.fov = 72;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.clear(); renderer.render(scene, camera);
    const px = p => { const s = p.clone().project(camera); return [(s.x + 1) / 2 * spec.window[0], (1 - s.y) / 2 * spec.window[1]]; };
    const middle = seen.clone().lerp(feet, .45);
    const [cx, cy] = px(middle);
    const g = q.canvas.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(spec.x, spec.y, spec.w, spec.h);
    g.drawImage(view, Math.round(cx - spec.w / 2), Math.round(cy - spec.h / 2), spec.w, spec.h, spec.x, spec.y, spec.w, spec.h);
  } finally {
    for (const car of cars) car.visible = true;
    renderer.setSize(wide, tall, false); renderer.setPixelRatio(ratio);
    camera.aspect = aspect; camera.fov = fov; camera.updateProjectionMatrix();
    renderer.setRenderTarget(target);
  }
  window.sleepLabel(spec.label, spec.x, spec.y);
}

// Where the hands and the chin are against the knees and the face, in the sleeper's own frame: the hands' height over
// the seat, how far the hands are below the chin, and how far the chin is ahead of the neck.
function measure() {
  const q = window.sleepStand, root = q.api.scene.getObjectByName('Wasteland story people').getObjectByName('story-person-' + q.id);
  root.updateMatrixWorld(true);
  const bones = {};
  root.traverse(n => { if (n.isBone) bones[n.name.replace(/_\d+$/, '').replace(/\./g, '')] ??= n; });
  const inverse = root.matrixWorld.clone().invert();
  const local = name => bones[name]?.getWorldPosition(root.position.clone()).applyMatrix4(inverse);
  const head = local('head'), neck = local('neck'), handL = local('handL') ?? local('forearmL'), handR = local('handR') ?? local('forearmR');
  const kneeL = local('shinL'), kneeR = local('shinR');
  const r = v => +v.toFixed(3);
  // How high each hand is above the middle of its own thigh bone (the thigh's top lies some 6 to 9 cm above it).
  const thigh = side => local('thigh' + side).clone().add(local('shin' + side)).multiplyScalar(.5);
  const overThigh = Math.max(handL.y - thigh('L').y, handR.y - thigh('R').y);
  return {headOverNeck: r(head.y - neck.y), headAheadOfNeck: r(head.z - neck.z),
    handsBelowHead: r(head.y - Math.max(handL.y, handR.y)), handsOverKnees: r(Math.max(handL.y, handR.y) - Math.max(kneeL.y, kneeR.y)),
    handsApart: r(handL.distanceTo(handR)), handsOverThighs: r(overThigh)};
}

function sheet() {
  const c = window.sleepStand.canvas;
  for (const quality of [.86, .78, .68, .58, .48, .42, .36, .3]) {
    const data = c.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length * .75 < 500000) return data;
  }
  throw Error('The sleepers\' sheet exceeds 500 KB');
}

export async function asleepStand(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  const talkSource = await readFile(new URL('../../../src/story/talk-view.js', import.meta.url), 'utf8');
  const talkPose = talkSource.match(/export function talkCameraPose\([\s\S]*?\n}\n/)?.[0].replace(/^export /, '');
  if (!talkPose) throw Error('talkCameraPose not found in src/story/talk-view.js');
  await context.command('Emulation.setDeviceMetricsOverride', {width: 800, height: 540, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices,warlord-cards&harness=story-people&p4-kits-native=1');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only game menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  const job = night1Job(29);
  const start = job.steps.find(s => s.id === 'walk-hearth');
  Object.assign(start, {carStart: {x: at.x + 12, z: at.z - 10, heading: 0}, footStart: {...at, heading: 0}});
  job.steps = [start, ...job.steps.filter(s => s !== start)];
  await call(job => { if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job})) throw Error('World job did not start'); }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status==='racing' && window.__qaApp.duel.state.fighter && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'", 'on foot in the Scablands', 120000);
  const height = 50 + SLEEPERS.length * (26 + T.h + 8) + 10;
  await call(prepare, at, beginOpenLand({open: {world: newWorld({seed: 29})}}), createNight2({seed: 29}), talkPose, height);
  await context.evaluate('window.sleepLabel = ' + label.toString());
  const spot = await call(clearGround, {x: home.x, z: home.z});
  const report = {spot, sleepers: {}};
  await call(text, [process.env.PEOPLE_ASLEEP_ROUND ?? 'Asleep on a stool, round 2: four sleepers by day at talk distance; a slight build\'s hands come down into his lap'], 10, 28, 22, '#fff', true);
  let y = 50;
  for (const sleeper of SLEEPERS) {
    const people = createStoryPeople([{id: sleeper.id, figure: sleeper.figure ?? sleeper.id, position: {...spot}, yaw: Math.PI,
      action: 'sleep', seat: 'stool'}]);
    await call(setPeople, people, sleeper.figure ?? sleeper.id);
    await context.waitFor(script(loaded), sleeper.id, 30000);
    await call(settle, 60);
    await call(text, [sleeper.words + ': front, three-quarter and side at talk distance'], 8, y + 16, 15);
    y += 26;
    for (const [i, [words, angle]] of [['front', 0], ['three-quarter', .75], ['side', Math.PI / 2]].entries())
      await call(talkShot, {...T, x: i * T.w, y, angle, near: NEAR, window: WINDOW, label: `${sleeper.id}, ${words}`});
    report.sleepers[sleeper.id] = await call(measure);
    y += T.h + 8;
  }
  const jpg = await call(sheet);
  const path = join(context.outputDir, 'asleep.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'asleep-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('asleep: ' + JSON.stringify(report));
}
