// The line of families on the camera stand (PEOPLE-REBUILD-LATER-NIGHTS): PEOPLE_STAND=families
// PEOPLE_STAND_TRIAL=families. The four families as Day 4's queue stands them (day4QueuePeople, src/world/jobs/day-4.js),
// each on a Walker body or Wim's in a look of its own, with the bedding built in code: close by day from four sides,
// then from the chapter's own cameras placed as they stand to the gate: the school talk's camera, the nearest the game
// puts to them (6 to 8 m), cut at full size from a 1920 by 1200 window so their faces are as many pixels as the player
// sees. Between them, each load from 4 m, cut at full size about the load.
// PEOPLE_FAMILIES_WATCH=1 photographs the same four on Night 5 instead: standing their watch as the fence's line stands
// them (src/world/jobs/night-5-last.js), each one's pole or pan from 4 m, and the ending picture's camera at the hearth,
// which is the nearest Night 5 puts to them (3 to 6 m), at full size.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {NIGHT_2_SITES} from '../../../src/world/jobs/night-2-sites.js';
import {day4QueuePeople} from '../../../src/world/jobs/day-4.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {newWorld} from '../../../src/world/open/open-record.js';
import {beginOpenLand} from '../../../src/world/open/open-land.js';
import {pageFunctions as yard} from '../../yard-page.mjs';

const W = 528, H = 520;
const home = NIGHT_1_SITES.home.position;
const at = {x: home.x, y: home.y, z: home.z - 6};
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
// Day 4's cameras as src/world/jobs/day-4.js places them from the gate: eye and look offsets and the view.
const SCHOOL = {eye: [8.7, 2.7, 13], look: [1.1, 1.05, 7], fov: 48};
// Night 5 (src/world/jobs/night-5-last.js). The fence's line: the families take its third to sixth places, 1.6 m apart
// along the fence and a metre apart across it by turns, all facing along it. The hearth, when the town is held: the
// four behind the others, and the ending picture's camera from the hearth point (lowFrame, eye height 1.58 m).
const WATCH = process.env.PEOPLE_FAMILIES_WATCH === '1';
const LINE = ['day-4-family-1', 'day-4-family-2', 'day-4-family-4', 'day-4-family-3'];
const FENCE = LINE.map((id, k) => ({id, dx: (k - 1.5) * 1.6, dz: k % 2 - .5, yaw: Math.PI / 2, watch: 'fence'}));
const HEARTH = ['day-4-family-1', 'day-4-family-4', 'day-4-family-3', 'day-4-family-2'].map((id, k) => ({id, dx: 2.9 - k * 1.45, dz: 3.8 + k % 2, yaw: Math.atan2(1.1 - (2.9 - k * 1.45), 1.8 - (3.8 + k % 2)), watch: 'ease'}));
const HEARTH_CAMERA = (() => {
  const d = Math.hypot(3.7, 7), pitch = Math.atan2(1.58, d) - 1.5 * Math.PI / 180;
  return {eye: [3.7, 1.58, 7], look: [0, 1.58 - d * Math.tan(pitch), 0], fov: 51};
})();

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
  canvas.width = 4 * 528; canvas.height = height;
  const g = canvas.getContext('2d');
  g.fillStyle = '#171b20'; g.fillRect(0, 0, canvas.width, canvas.height);
  window.familyTalkPose = new Function('return ' + talkPose)();
  window.familyStand = {at, w, s, app, api: window.__render, canvas};
}

// Open ground near the home site where the surface the game draws, found by a ray, lies where the game puts a
// person's soles (as on the other stands).
function clearGround(home) {
  const q = window.familyStand, {Raycaster, Vector3} = window.P4KitsQa, scene = q.api.scene;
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

function setPeople(people, ids) {
  const q = window.familyStand, f = q.s.fighter;
  q.ids = ids;
  q.w.storyPeople = people;
  q.w.storySpeaker = null;
  Object.assign(f, {x: q.at.x + 40, z: q.at.z - 40, speed: 0, locomotion: 'idle'});
}

function loaded() {
  const q = window.familyStand, api = q.api;
  api.renderFrame();
  const group = api.scene.getObjectByName('Wasteland story people');
  if (group?.userData.loadError) throw Error(group.userData.loadError);
  return q.ids.every(id => !!group?.getObjectByName('story-person-' + id)?.visible);
}

// The game counts at most a twentieth of a second for each frame, so the sleeper is given real frames that far apart
// to sit and fall asleep.
async function settle(frames) {
  const q = window.familyStand;
  q.s.stageTimeSec = 12;
  let last = 0;
  for (let i = 0; i < frames; i++) {
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    q.api.renderFrame();
  }
}

function text(lines, x, y, size = 14, colour = '#fff', bold = false) {
  const g = window.familyStand.canvas.getContext('2d');
  g.font = (bold ? 'bold ' : '') + size + 'px sans-serif'; g.fillStyle = colour;
  lines.forEach((line, i) => g.fillText(line, x, y + i * (size + 6)));
}

function label(words, x, y) {
  const g = window.familyStand.canvas.getContext('2d');
  g.font = '13px sans-serif'; g.fillStyle = '#15191d';
  const width = g.measureText(words).width + 8;
  g.fillRect(x, y, width, 18); g.fillStyle = '#fff'; g.fillText(words, x + 4, y + 14);
}

// Draws the scene from a camera at `eye` looking at `look` (both from the stand's gate point) with view `fov` in a
// `window` of pixels, and cuts the picture at full size (or `scale`d) about the group's middle into one place on the sheet.
function shot(spec) {
  const q = window.familyStand, {api} = q, {camera, scene, renderer} = api;
  api.renderFrame();
  const group = scene.getObjectByName('Wasteland story people');
  const centre = new camera.position.constructor(), feet = [];
  for (const id of q.ids) {
    const root = group.getObjectByName('story-person-' + id);
    root.traverse(n => { if (n.isSkinnedMesh) n.visible = q.level ? n.name.includes('-far') === (q.level === 'far') : n.visible; });
    // `lift`: the stand raises the person onto a deck the game would raise the person onto (Clinker on the Girder
    // Bridge, where the scene lifts him to the bridge's deck on Night 5).
    if (q.lift) { root.position.y += q.lift; root.updateMatrixWorld(true); }
    feet.push(root.getWorldPosition(centre.clone()));
  }
  // `alone`: only the person whose load it is, so nobody else stands between the camera and that person.
  const hidden = spec.alone ? q.ids.filter(id => id !== spec.load[0]).map(id => group.getObjectByName('story-person-' + id)) : [];
  centre.set(0, 0, 0); for (const f of feet) centre.add(f); centre.multiplyScalar(1 / feet.length); centre.y += spec.height ?? .8;
  if (spec.load) {
    // About one load: the middle of that piece of bedding.
    const pieces = [];
    group.getObjectByName('story-person-' + spec.load[0]).traverse(n => { if (n.name === spec.load[0] + '-bedding') pieces.push(n); });
    pieces[spec.load[1]].geometry.computeBoundingBox();
    pieces[spec.load[1]].geometry.boundingBox.getCenter(centre);
    pieces[spec.load[1]].localToWorld(centre);
  }
  const g0 = q.gate;
  if (spec.eye) {
    camera.position.set(g0.x + spec.eye[0], g0.y + spec.eye[1], g0.z + spec.eye[2]);
    camera.lookAt(g0.x + spec.look[0], g0.y + spec.look[1], g0.z + spec.look[2]);
  } else {
    camera.position.set(centre.x + Math.sin(spec.angle) * spec.distance, centre.y + spec.rise, centre.z + Math.cos(spec.angle) * spec.distance);
    camera.lookAt(centre.x, centre.y, centre.z);
  }
  const view = renderer.domElement, ratio = renderer.getPixelRatio(), wide = view.width / ratio, tall = view.height / ratio;
  const aspect = camera.aspect, fov = camera.fov, target = renderer.getRenderTarget();
  const cars = [];
  scene.traverse(n => { if (n.userData?.vehicleKey && n.visible) cars.push(n); });
  let out = null;
  try {
    for (const car of cars) car.visible = false;
    for (const root of hidden) root.visible = false;
    renderer.setRenderTarget(null);
    renderer.setPixelRatio(1);
    renderer.setSize(spec.window[0], spec.window[1], false);
    camera.aspect = spec.window[0] / spec.window[1]; camera.fov = spec.fov;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.clear(); renderer.render(scene, camera);
    const s = centre.clone().project(camera), cx = (s.x + 1) / 2 * spec.window[0], cy = (1 - s.y) / 2 * spec.window[1];
    const k = spec.scale ?? 1, cw = spec.w / k, ch = spec.h / k;
    const g = q.canvas.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(spec.x, spec.y, spec.w, spec.h);
    // Kept inside the window, so the cut never runs off its edge.
    const left = Math.min(Math.max(0, cx - cw / 2), spec.window[0] - cw), top = Math.min(Math.max(0, cy - ch / 2), spec.window[1] - ch);
    g.drawImage(view, Math.round(left), Math.round(top), cw, ch, spec.x, spec.y, spec.w, spec.h);
    out = {metres: feet.map(f => +camera.position.distanceTo(f).toFixed(1))};
  } finally {
    for (const car of cars) car.visible = true;
    for (const root of hidden) root.visible = true;
    renderer.setSize(wide, tall, false); renderer.setPixelRatio(ratio);
    camera.aspect = aspect; camera.fov = fov; camera.updateProjectionMatrix();
    renderer.setRenderTarget(target);
  }
  window.familyLabel(spec.label + (out ? ' (' + Math.min(...out.metres) + ' to ' + Math.max(...out.metres) + ' m)' : ''), spec.x, spec.y);
  return out;
}

// The group walked on the spot: each person's walked distance runs on at `speed` while the person stays in place, so
// the view walks them as the game draws a walk (at most a twentieth of a second a frame). After a second and a half
// to settle, every `every`th frame is photographed.
async function walkStrip(spec) {
  const q = window.familyStand, people = q.w.storyPeople;
  for (const person of people) { person.action = 'walk'; person.distance = person.distance ?? 0; }
  let last = 0, frame = 0, taken = 0;
  while (taken < spec.count) {
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    for (const person of people) person.distance += spec.speed * .05;
    q.api.renderFrame();
    frame++;
    if (frame >= 30 && (frame - 30) % spec.every === 0) {
      window.familyShot({...spec.camera, x: taken * spec.camera.w, y: spec.y, label: 'Walking ' + (taken + 1)});
      taken++;
    }
  }
  for (const person of people) person.action = 'stand';
  return frame;
}

function sheet() {
  const c = window.familyStand.canvas;
  for (const quality of [.86, .78, .68, .58, .48, .42, .36, .3]) {
    const data = c.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length * .75 < 500000) return data;
  }
  throw Error('The families\' sheet exceeds 500 KB');
}

// The page's functions, for another stand that photographs the same way (Clinker sitting, clinker.mjs).
export const familyPage = {prepare, setPeople, loaded, settle, text, label, shot, sheet};

// People for the stand from rows of {id, dx, dz, yaw, watch}, placed from a point.
const standing = (rows, from) => createStoryPeople(rows.map(({id, dx, dz, yaw, watch}) =>
  ({id, yaw, watch, position: {x: from.x + dx, y: from.y, z: from.z + dz}})));

// Night 5: the watch on the fence, each pole or pan close, and the ending picture's camera at the hearth.
async function watchSheet(context, call, spot) {
  const report = {spot, shots: {}};
  // How far the man's right palm is from his pole, and how far the pole's foot is from the ground he stands on.
  report.pole = await call(() => {
    const group = window.familyStand.api.scene.getObjectByName('Wasteland story people');
    const root = group.getObjectByName('story-person-day-4-family-1');
    let pole = null, hand = null, elbow = null;
    root.traverse(n => {
      if (n.name === 'day-4-family-1-bedding') pole = n;
      const name = n.isBone ? n.name.replace(/_\d+$/, '').replace(/\./g, '') : '';
      if (name === 'handR') hand = n.getWorldPosition(n.position.clone());
      if (name === 'forearmR') elbow = n.getWorldPosition(n.position.clone());
    });
    const foot = pole.getWorldPosition(pole.position.clone());
    return {handHeight: +(hand.y - root.position.y).toFixed(3), handFromPole: +Math.hypot(hand.x - foot.x, hand.z - foot.z).toFixed(3),
      footBelowRoot: +(root.position.y - foot.y).toFixed(3), forearm: hand.clone().sub(elbow).toArray().map(v => +v.toFixed(3))};
  });
  await call(text, [process.env.PEOPLE_FAMILIES_ROUND ?? 'The line of families on Night 5: standing a watch on Tin Town\'s fence with a pole and pans'], 10, 28, 22, '#fff', true);
  let y = 50;
  await call(text, ['The watch as the fence stands them (in a file, facing along it), by day: front, three-quarter, side and back (the near level)'], 8, y + 16, 15);
  y += 26;
  await call(() => { window.familyStand.level = 'near'; });
  for (const [i, [words, angle]] of [['front', Math.PI / 2], ['three-quarter', Math.PI / 2 - .75], ['side', 0], ['back', -Math.PI / 2]].entries())
    report.shots[words] = await call(shot, {x: i * W, y, w: W, h: H, angle, distance: 6, rise: .5, fov: 40, window: [1200, 1200], scale: .6, label: words});
  y += H + 8;
  await call(text, ['Each alone from 4 m, cut at full size from a 1920 x 1200 window: the woman\'s pan held up, the woman from the front, the child\'s small pan, the man\'s pole'], 8, y + 16, 15);
  y += 26;
  for (const [i, [words, load, angle]] of [['the woman\'s pan', ['day-4-family-2', 0], 1.0], ['the woman from the front', ['day-4-family-2', 0], Math.PI / 2],
    ['the child\'s pan', ['day-4-family-4', 0], 1.2], ['the man\'s pole', ['day-4-family-1', 0], 1.1]].entries())
    report.shots[words] = await call(shot, {x: i * W, y, w: W, h: H, load, alone: true, angle, distance: 4, rise: .35, fov: 40, window: [1920, 1200], label: words});
  // How far each pan's handle end is from the middle of the hand that holds it.
  report.grips = await call(() => {
    const group = window.familyStand.api.scene.getObjectByName('Wasteland story people'), out = {};
    for (const id of ['day-4-family-2', 'day-4-family-4']) {
      const root = group.getObjectByName('story-person-' + id);
      let pan = null, body = null;
      root.traverse(n => { if (n.name === id + '-bedding') pan = n; if (n.isSkinnedMesh && n.visible) body = n; });
      const hand = body.skeleton.bones.findIndex(b => b.name.replace(/_\d+$/, '').replace(/\./g, '') === 'handR');
      const {skinIndex, skinWeight} = body.geometry.attributes, p = pan.position.clone(), sum = p.clone().set(0, 0, 0);
      let n = 0;
      for (let i = 0; i < skinIndex.count; i++) if (skinIndex.getX(i) === hand && skinWeight.getX(i) > .8) { sum.add(body.getVertexPosition(i, p).applyMatrix4(body.matrixWorld)); n++; }
      sum.divideScalar(n);
      pan.geometry.computeBoundingBox();
      const end = pan.localToWorld(p.set(0, pan.geometry.boundingBox.max.y, 0));
      out[id] = {endFromPalm: +end.distanceTo(sum).toFixed(3), handleUp: +pan.localToWorld(p.clone().set(0, -.1, 0)).sub(end).normalize().y.toFixed(2)};
    }
    return out;
  });
  y += H + 8;
  // The hearth: the four behind the others, turned to Auntie Solder as a talk turns them, from the ending's camera.
  const hearth = {x: spot.x - 1.2, y: spot.y, z: spot.z - 4.3};
  await call(g => { window.familyStand.gate = g; }, hearth);
  await call(setPeople, standing(HEARTH, hearth), LINE);
  await context.waitFor(script(loaded), 'the families at the hearth', 30000);
  await call(settle, 40);
  await call(text, ['From the ending picture\'s camera at the hearth, the nearest Night 5 puts to them, cut at full size from a 1920 x 1200 window, and its whole view'], 8, y + 16, 15);
  y += 26;
  await call(() => { window.familyStand.level = null; });
  report.shots.hearth = await call(shot, {...HEARTH_CAMERA, x: 0, y, w: 2 * W, h: H, window: [1920, 1200], label: 'Hearth camera, full size'});
  report.shots.hearthWhole = await call(shot, {...HEARTH_CAMERA, x: 2 * W, y, w: 2 * W, h: H, window: [1920, 1200], scale: .55, label: 'The same, the whole view'});
  y += H + 8;
  // By day with their bedding, as Day 4's queue groups them: the group walking, three moments 0.2 s apart.
  const gate = NIGHT_2_SITES.gateOutside.position;
  const rows = day4QueuePeople({families: true}).filter(p => p.id.startsWith('day-4-family-'));
  const here = {x: spot.x, y: spot.y, z: spot.z - 11.8};
  await call(setPeople, createStoryPeople(rows.map(p => ({...p, position: {x: here.x + p.position.x - gate.x, y: spot.y, z: here.z + p.position.z - gate.z}}))), rows.map(p => p.id));
  await context.waitFor(script(loaded), 'the families with their bedding', 30000);
  await call(settle, 20);
  await call(text, ['By day with their bedding: the group walking at 1 m/s (on the spot, as the game draws a walk), every 0.2 s; and the watch on the real screen'], 8, y + 16, 15);
  y += 26;
  await context.evaluate('window.familyShot = ' + shot.toString());
  await call(() => { window.familyStand.level = 'near'; });
  report.walk = await call(walkStrip, {speed: 1, every: 4, count: 3, y,
    camera: {w: W, h: H, angle: .95, distance: 5.2, rise: .4, fov: 40, window: [1200, 1200], scale: .6}});
  await call(() => { window.familyStand.level = null; });
  const jpg = await call(sheet);
  const path = join(context.outputDir, 'families-watch.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'families-watch-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('families watch: ' + JSON.stringify(report));
}

export async function familiesStand(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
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
  const height = 50 + (WATCH ? 4 : 3) * (26 + H + 8) + 10;
  await call(prepare, at, beginOpenLand({open: {world: newWorld({seed: 29})}}), createNight2({seed: 29}), '() => null', height);
  await context.evaluate('window.familyLabel = ' + label.toString());
  const spot = await call(clearGround, {x: home.x, z: home.z});
  // The queue's families as Day 4 stands them, moved so its gate point is the stand's open ground less 11.8 m.
  const gate = NIGHT_2_SITES.gateOutside.position;
  const rows = day4QueuePeople({families: true}).filter(p => p.id.startsWith('day-4-family-'));
  const here = {x: spot.x, y: spot.y, z: spot.z - 11.8};
  const people = WATCH ? standing(FENCE, spot)
    : createStoryPeople(rows.map(p => ({...p, position: {x: here.x + p.position.x - gate.x, y: spot.y, z: here.z + p.position.z - gate.z}})));
  await call((ids, g) => { window.familyStand.gate = g; }, null, here);
  await call(setPeople, people, WATCH ? LINE : rows.map(p => p.id));
  await context.waitFor(script(loaded), 'the families', 30000);
  await call(settle, 60);
  // How far the child's right hand is from the man's left, which it holds.
  const hands = WATCH ? null : await call(() => {
    const group = window.familyStand.api.scene.getObjectByName('Wasteland story people');
    const hand = (id, name) => { let p = null; group.getObjectByName('story-person-' + id).traverse(n => { if (!p && n.isBone && n.name.replace(/_\d+$/, '').replace(/\./g, '') === name) p = n.getWorldPosition(n.position.clone()); }); return p; };
    const man = hand('day-4-family-1', 'handL'), child = hand('day-4-family-4', 'handR');
    const r = v => v.toArray().map(x => +x.toFixed(3));
    const rel = (id, name, from) => { const a = hand(id, name), b = hand(id, from); return r(a.sub(b)); };
    return {man: r(man), child: r(child), apart: +man.distanceTo(child).toFixed(3),
      oldWomanHandsFromNeck: [rel('day-4-family-3', 'handL', 'neck'), rel('day-4-family-3', 'handR', 'neck')],
      manRightHandFromShoulder: rel('day-4-family-1', 'handR', 'upper_armR'),
      womanHandsFromPelvis: [rel('day-4-family-2', 'handL', 'pelvis'), rel('day-4-family-2', 'handR', 'pelvis')]};
  });
  if (WATCH) return watchSheet(context, call, spot);
  const report = {spot, hands, shots: {}};
  await call(text, [process.env.PEOPLE_FAMILIES_ROUND ?? 'The line of families, round 2: their bedding redrawn (ticking, wool, check cloth and sooty iron)'], 10, 28, 22, '#fff', true);
  let y = 50;
  await call(text, ['Close by day, 4 m: front, three-quarter, side and back (the near level)'], 8, y + 16, 15);
  y += 26;
  await call(() => { window.familyStand.level = 'near'; });
  for (const [i, [words, angle]] of [['front', 0], ['three-quarter', .75], ['side', Math.PI / 2], ['back', Math.PI]].entries())
    report.shots[words] = await call(shot, {x: i * W, y, w: W, h: H, angle, distance: 4, rise: .5, fov: 40, window: [1200, 1200], scale: .6, label: words});
  y += H + 8;
  await call(text, ['Each load from 4 m, cut at full size from a 1920 x 1200 window: the mattress roll, the blanket, the pan and the bundle'], 8, y + 16, 15);
  y += 26;
  for (const [i, [words, load, angle]] of [['the man\'s mattress roll', ['day-4-family-1', 0], .9], ['the old woman\'s blanket', ['day-4-family-3', 0], .5],
    ['the woman\'s pan', ['day-4-family-2', 1], 1.1], ['the woman\'s bundle', ['day-4-family-2', 0], -1.0]].entries())
    report.shots[words] = await call(shot, {x: i * W, y, w: W, h: H, load, angle, distance: 4, rise: .35, fov: 40, window: [1920, 1200], label: words});
  y += H + 8;
  await call(text, ['From Day 4\'s school-talk camera, the nearest the game puts to them, cut at full size from a 1920 x 1200 window (their faces as the player sees them)'], 8, y + 16, 15);
  y += 26;
  await call(() => { window.familyStand.level = null; });
  report.shots.school = await call(shot, {...SCHOOL, x: 0, y, w: 2 * W, h: H, window: [1920, 1200], label: 'School-talk camera, full size'});
  report.shots.schoolWhole = await call(shot, {...SCHOOL, x: 2 * W, y, w: 2 * W, h: H, window: [1920, 1200], scale: .55, label: 'The same, the whole view'});
  y += H + 8;
  await call(() => { window.familyStand.level = null; });
  const jpg = await call(sheet);
  const path = join(context.outputDir, 'families.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'families-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('families: ' + JSON.stringify(report));
}
