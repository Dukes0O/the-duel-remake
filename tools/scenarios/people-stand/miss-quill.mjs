// Miss Quill, dressed, on the camera stand (PEOPLE-REBUILD-LATER-NIGHTS): PEOPLE_STAND=miss-quill
// PEOPLE_STAND_TRIAL=miss-quill. Bo's stand (bo.mjs), with her photographs. The game draws her from
// public/assets/models/wasteland/people/miss-quill.glb. The stand puts her by the Night 2 gate's lamps, the nearest
// lamp-lit place the stand can set up; Day 4's queue is photographed in the game by its own scene. A person is judged
// at the nearest distance the game shows her:
// - the talk distance: the camera where `talkCameraPose` (src/story/talk-view.js, the game's own function, read from
//   that file) puts it while she speaks to a player on foot standing a metre from her, with the on-foot camera's 72
//   degree view in a 1920 by 1200 window; each picture is cut from that window at full size, so her head is as many
//   pixels tall as the player sees it. Beside each row, her head photograph; below them, her head from each of those
//   pictures enlarged four times, pixel for pixel;
// - the Night 2 gate row at 8 m, the gate camera's height and view, and her far level at 14 m.
// Below them, full length by day beside her body photographs, her walk, and her hands with the chalk, then her
// measures.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {NIGHT_2_SITES, night2Point} from '../../../src/world/jobs/night-2-sites.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {newWorld} from '../../../src/world/open/open-record.js';
import {beginOpenLand} from '../../../src/world/open/open-land.js';
import {pageFunctions as yard} from '../../yard-page.mjs';

// Her body photographs: metres for each pixel, the soles' row, the rows drawn and each view's centre column; then the
// part of each head photograph drawn beside the talk rows.
const PHOTO = {scale: 1.70 / (1463 - 72), ground: 1463, top: 40, rows: 1440, centre: {front: 507, left: 510, rear: 512}};
const HEAD_PHOTO = {'head-front': {centre: 518, top: 20}, 'head-left': {centre: 520, top: 40}, rows: 1000};
// The window the talk rows are cut from, and the player's distance from her while she speaks.
const WINDOW = [1920, 1200];
const NEAR = 1;
// Her card's height and an adult's usual head count, for the measures.
const TABLE = {height: 1.70, heads: 7.5};
const ROUND = 'Miss Quill, the schoolteacher, round 2 (her skirt swings as cloth): dressed from her photographs on the female jointed body, chalk on one sleeve and a piece in her hand';
const home = NIGHT_1_SITES.home.position;
let at = {x: home.x, y: home.y, z: home.z - 6};
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

function cast(yaw = 0) {
  const people = createStoryPeople([{id: 'miss-quill', figure: 'miss-quill', position: {x: at.x, y: at.y, z: at.z}, yaw}]);
  return people;
}

function prepare(at, open, night2, talkPose) {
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
  canvas.width = 2112; canvas.height = 5760;
  const g = canvas.getContext('2d');
  g.fillStyle = '#171b20'; g.fillRect(0, 0, canvas.width, canvas.height);
  // The game's own talk camera, from its source text.
  window.quillTalkPose = new Function('return ' + talkPose)();
  window.quillStand = {at, w, s, app, api: window.__render, canvas, night2, photos: {}};
}

async function loadPhotos(photos) {
  const q = window.quillStand;
  for (const [name, data] of Object.entries(photos)) {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,' + data;
    await image.decode();
    q.photos[name] = image;
  }
  return Object.keys(q.photos);
}

// Stand her on a chosen spot, with the ground the game puts her soles on.
function moveStand(spot) {
  const q = window.quillStand, course = q.app.duel.course, n = course.nearest(spot.x, spot.z);
  const place = {x: spot.x, y: course.groundAt(n.s, n.lateral).y, z: spot.z};
  Object.assign(q.at, place);
  Object.assign(q.s.fighter, place, {groundY: place.y});
  return place;
}

// Open ground near the home site where the surface the game draws, found by a ray, lies where the game puts a
// person's soles (as on Wim's and Rell's stands).
function clearGround(home) {
  const q = window.quillStand, {Raycaster, Vector3} = window.P4KitsQa, scene = q.api.scene;
  const land = scene.getObjectByName('The Scablands').userData, course = q.app.duel.course;
  const people = scene.getObjectByName('Wasteland story people');
  const ray = new Raycaster();
  ray.camera = q.api.camera;
  const meshes = [];
  scene.traverseVisible(n => {
    if (n.isMesh && !n.isSkinnedMesh && !/sky/i.test(n.name) && n.geometry?.attributes.position) meshes.push(n);
  });
  people.traverse(n => { const i = meshes.indexOf(n); if (i >= 0) meshes.splice(i, 1); });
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

function setPeople(people) {
  const q = window.quillStand, f = q.s.fighter;
  q.w.storyPeople = people;
  q.w.storySpeaker = null;
  Object.assign(f, {x: q.at.x + 40, z: q.at.z - 40, speed: 0, locomotion: 'idle'});
}

function loaded() {
  const q = window.quillStand, api = q.api;
  api.renderFrame();
  const group = api.scene.getObjectByName('Wasteland story people');
  if (group?.userData.loadError) throw Error(group.userData.loadError);
  return !!group?.getObjectByName('story-person-miss-quill')?.visible;
}

function settle() {
  const q = window.quillStand;
  q.s.stageTimeSec = 12;
  for (let i = 0; i < 3; i++) q.api.renderFrame();
}

// Draws the near or the far level of her body (q.level). The game picks by the player's distance from her, and the stand
// parks the player far off, so each picture chooses its level itself after the frame is drawn.
function showLevel() {
  const q = window.quillStand, root = q.api.scene.getObjectByName('story-person-miss-quill');
  root?.traverse(n => { if (n.isSkinnedMesh) n.visible = n.name.includes('-far') === (q.level === 'far'); });
}

// A stop ends in steps home: given real frames, each a twentieth of a second apart, her feet come together.
async function standStill(frames = 40) {
  const q = window.quillStand;
  let last = 0;
  for (let i = 0; i < frames; i++) {
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    q.api.renderFrame();
  }
}

// Night 2 at the gate, or day again: the game brings its night light on (and off) over four seconds of drawn frames,
// and counts at most a twentieth of a second for each frame, so it is given enough frames, each that far apart.
async function lightAt(night) {
  const q = window.quillStand;
  q.w.night2 = night ? q.night2 : null;
  if (night) { q.night2.night = true; q.night2.camera = null; }
  let frames = 0, last = 0;
  while (frames < 150) {
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    q.api.renderFrame();
    frames++;
  }
  return {frames, mood: document.querySelector('[data-lighting-mood]')?.dataset.lightingMood ?? null,
    exposure: +q.api.renderer.toneMappingExposure.toFixed(3)};
}

function label(words, x, y) {
  const g = window.quillStand.canvas.getContext('2d');
  g.font = '13px sans-serif'; g.fillStyle = '#15191d';
  const width = g.measureText(words).width + 8;
  g.fillRect(x, y, width, 18); g.fillStyle = '#fff'; g.fillText(words, x + 4, y + 14);
}

function text(lines, x, y, size = 14, colour = '#fff', bold = false) {
  const g = window.quillStand.canvas.getContext('2d');
  g.font = (bold ? 'bold ' : '') + size + 'px sans-serif'; g.fillStyle = colour;
  lines.forEach((line, i) => g.fillText(line, x, y + i * (size + 6)));
}

// One of her photographs, cropped about her figure, into one place on the sheet.
function drawPhoto(spec) {
  const q = window.quillStand, image = q.photos[spec.name], g = q.canvas.getContext('2d');
  const sh = spec.rows, sw = sh * spec.w / spec.h;
  g.fillStyle = '#000'; g.fillRect(spec.x, spec.y, spec.w, spec.h);
  g.drawImage(image, spec.centre - sw / 2, spec.top, sw, sh, spec.x, spec.y, spec.w, spec.h);
  window.quillLabel(spec.label, spec.x, spec.y);
}

// Her crown and chin above her soles: the highest point of her body, and the lowest point of the face carried by the
// head joint in front of it.
function headRows() {
  const q = window.quillStand, root = q.api.scene.getObjectByName('Wasteland story people').getObjectByName('story-person-miss-quill');
  let mesh = null;
  root.traverse(n => { if (n.isSkinnedMesh && !mesh && !n.name.includes('-far')) mesh = n; });
  root.updateMatrixWorld(true);
  const pos = mesh.geometry.attributes.position, idx = mesh.geometry.attributes.skinIndex, wt = mesh.geometry.attributes.skinWeight;
  const names = mesh.skeleton.bones.map(b => b.name.replace(/_\d+$/, '').replace(/\./g, ''));
  const inverse = root.matrixWorld.clone().invert(), v = root.position.clone();
  const head = names.indexOf('head'), headBone = mesh.skeleton.bones[head].getWorldPosition(v.clone()).applyMatrix4(inverse);
  let top = -1e9, ground = 1e9, chin = 1e9;
  for (let i = 0; i < pos.count; i++) {
    mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
    top = Math.max(top, v.y); ground = Math.min(ground, v.y);
    let w = 0;
    for (let k = 0; k < 4; k++) if (idx.getComponent(i, k) === head) w += wt.getComponent(i, k);
    if (w > .5 && v.z > headBone.z + .045 && Math.abs(v.x) < .03) chin = Math.min(chin, v.y);
  }
  const triangles = (mesh.geometry.index?.count ?? pos.count) / 3;
  return {top: top - ground, chin: chin - ground, ground, triangles};
}

// The camera as the game places it while she speaks to a player on foot `near` metres from her, on the side `angle`
// names (0 is in front of her when she faces +z): `talkCameraPose`, then the look raised to her head point for a spoken
// line, as render3d does, with the on-foot camera's 72 degree view. The picture is drawn in a window of `window`
// pixels and cut out at full size about her head.
function talkShot(spec) {
  const q = window.quillStand, {api} = q, {camera, scene, renderer} = api;
  const group = scene.getObjectByName('Wasteland story people'), root = group.getObjectByName('story-person-miss-quill');
  api.renderFrame();
  window.quillShowLevel();
  const feet = root.getWorldPosition(camera.position.clone());
  const head = scene.getObjectByName('story-bubble-miss-quill').getWorldPosition(camera.position.clone());
  const facing = root.rotation.y + spec.angle;
  const player = {x: feet.x + Math.sin(facing) * spec.near, z: feet.z + Math.cos(facing) * spec.near};
  const pose = window.quillTalkPose(player, head, true);
  camera.position.set(pose.position.x, pose.position.y, pose.position.z);
  camera.lookAt(head.x, head.y + .25, head.z);
  const view = renderer.domElement, ratio = renderer.getPixelRatio(), wide = view.width / ratio, tall = view.height / ratio;
  const aspect = camera.aspect, fov = camera.fov, target = renderer.getRenderTarget();
  const rows = q.headRows;
  const crown = feet.clone().setY(feet.y + rows.top), chin = feet.clone().setY(feet.y + rows.chin);
  // The player's parked car, drawn on the course far off, can show in the sky behind her: it is put out of these
  // pictures.
  const cars = [];
  scene.traverse(n => { if (n.userData?.vehicleKey && n.visible) cars.push(n); });
  let out;
  try {
    for (const car of cars) car.visible = false;
    renderer.setRenderTarget(null);
    renderer.setPixelRatio(1);
    renderer.setSize(spec.window[0], spec.window[1], false);
    camera.aspect = spec.window[0] / spec.window[1]; camera.fov = 72;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.clear(); renderer.render(scene, camera);
    const px = p => { const s = p.clone().project(camera); return [(s.x + 1) / 2 * spec.window[0], (1 - s.y) / 2 * spec.window[1]]; };
    const [cx, cy] = px(crown), [, chinY] = px(chin);
    const g = q.canvas.getContext('2d');
    // Cut from 60 px above her crown, so her chest and hands are in the picture below her head.
    const left = Math.round(cx - spec.w / 2), top = Math.round(cy - 60);
    g.fillStyle = '#000'; g.fillRect(spec.x, spec.y, spec.w, spec.h);
    g.drawImage(view, left, top, spec.w, spec.h, spec.x, spec.y, spec.w, spec.h);
    const crop = document.createElement('canvas');
    crop.width = crop.height = 352;
    const cg = crop.getContext('2d');
    cg.imageSmoothingEnabled = false;
    cg.drawImage(view, Math.round(cx - 44), Math.round(cy - 12), 88, 88, 0, 0, 352, 352);
    (window.quillStand.crops ??= []).push({crop, label: spec.label});
    out = {headPixels: Math.round(chinY - cy), fromHead: +camera.position.distanceTo(crown.clone().setY((crown.y + chin.y) / 2)).toFixed(2),
      camera: Object.fromEntries(['x', 'y', 'z'].map(k => [k, +(camera.position[k] - feet[k]).toFixed(2)]))};
  } finally {
    for (const car of cars) car.visible = true;
    renderer.setSize(wide, tall, false); renderer.setPixelRatio(ratio);
    camera.aspect = aspect; camera.fov = fov; camera.updateProjectionMatrix();
    renderer.setRenderTarget(target);
  }
  window.quillLabel(spec.label + ` (head ${out.headPixels} px)`, spec.x, spec.y);
  return out;
}

// Draw the scene from one camera into one place on the sheet (Wim's stand's way): of the angles offered, the first
// from which she is not hidden behind a wall or fence.
function photograph(spec) {
  const q = window.quillStand, {api} = q, {camera, scene, renderer} = api;
  const group = scene.getObjectByName('Wasteland story people'), actor = group.getObjectByName('story-person-miss-quill');
  api.renderFrame();
  window.quillShowLevel();
  const pos = actor.getWorldPosition(camera.position.clone()), turn = actor.rotation.y;
  const aim = angle => {
    camera.position.set(pos.x + Math.sin(turn + angle) * spec.distance, pos.y + spec.eye, pos.z + Math.cos(turn + angle) * spec.distance);
    camera.lookAt(pos.x, pos.y + spec.look, pos.z);
    camera.fov = spec.fov ?? 40; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  const target = renderer.getRenderTarget(), view = renderer.domElement, g = q.canvas.getContext('2d');
  const crop = Math.min(view.width, view.height * spec.w / spec.h);
  const sample = document.createElement('canvas'); sample.width = sample.height = 96;
  const sg = sample.getContext('2d', {willReadFrequently: true});
  const draw = () => { renderer.clear(); renderer.render(scene, camera);
    sg.drawImage(view, (view.width - crop) / 2, 0, crop, view.height, 0, 0, 96, 96); return sg.getImageData(0, 0, 96, 96).data; };
  try {
    renderer.setRenderTarget(null);
    for (const angle of spec.angles ?? [spec.angle ?? 0]) {
      aim(angle);
      const seen = draw(); group.visible = false;
      const empty = draw(); group.visible = true;
      let changed = 0;
      for (let i = 0; i < seen.length; i += 4) if (Math.abs(seen[i] - empty[i]) + Math.abs(seen[i + 1] - empty[i + 1]) > 14) changed++;
      if (changed >= 6) break;
    }
    renderer.clear(); renderer.render(scene, camera);
    g.drawImage(view, (view.width - crop) / 2, 0, crop, view.height, spec.x, spec.y, spec.w, spec.h);
  } finally { renderer.setRenderTarget(target); group.visible = true; }
  window.quillLabel(spec.label, spec.x, spec.y);
}

// A movement held in place: the person's walked distance runs on at `speed` while she stands on her spot, so the view
// walks or runs her on the spot (the ground slides back under her feet), as the game counts it, at most a twentieth
// of a second a frame. After a second and a half to settle, every third frame is photographed from the side.
async function moveStrip(spec) {
  const q = window.quillStand, person = q.w.storyPeople[0];
  person.action = spec.action;
  person.distance = person.distance ?? 0;
  let last = 0, frame = 0, shot = 0;
  while (shot < spec.count) {
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    person.distance += spec.speed * .05;
    q.api.renderFrame();
    frame++;
    if (frame >= 30 && (frame - 30) % spec.every === 0) {
      window.quillPhotograph({...spec.camera, x: spec.x + shot * spec.camera.w, y: spec.y,
        label: spec.label + ' ' + (shot + 1)});
      shot++;
    }
  }
  person.action = 'stand';
  return frame;
}

function sheet() {
  const c = window.quillStand.canvas;
  for (const quality of [.86, .78, .68, .58, .48, .42, .36]) {
    const data = c.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length * .75 < 500000) return data;
  }
  throw Error('Miss Quill’s sheet exceeds 500 KB');
}

export async function quillStand(context) {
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
  await call(prepare, at, beginOpenLand({open: {world: newWorld({seed: 29})}}), createNight2({seed: 29}), talkPose);
  await context.evaluate('window.quillLabel = ' + label.toString());
  await context.evaluate('window.quillShowLevel = ' + showLevel.toString());
  await call(() => { window.quillStand.level = 'near'; });
  const photos = {};
  for (const name of ['front', 'left', 'rear', 'head-front', 'head-left'])
    photos[name] = (await readFile(new URL('../../blender/references/later-nights/miss-quill-' + name + '.jpg', import.meta.url))).toString('base64');
  await call(loadPhotos, photos);
  const open = await call(clearGround, {x: home.x, z: home.z});

  async function people(yaw) {
    await call(setPeople, cast(yaw));
    await context.waitFor(script(loaded), 'Miss Quill', 30000);
    await call(settle);
  }
  const report = {spot: open};
  await call(text, [ROUND], 10, 28, 22, '#fff', true);
  const T = {w: 528, h: 520};
  const TALK = {w: 528, h: 520, distance: 8, eye: 2.2, look: .85, fov: 55};
  // Angles from the way she faces.
  const front = [0, -.3, .3], three = [.75, -.75, 1.1];

  // By the Night 2 gate's lamps, facing the gate: the nearest lamp-lit place the stand can set up.
  const gate = NIGHT_2_SITES.gate;
  const own = {position: night2Point(gate.x, gate.z + 5.2)};
  at = await call(moveStand, {x: own.position.x, z: own.position.z});
  report.gateSpot = at;
  await people(Math.PI + .13);
  report.head = await call(headRows);
  await call(r => { window.quillStand.headRows = r; }, report.head);
  report.talk = {};
  let y = 50;
  for (const night of [false, true]) {
    if (night) report.night = await call(lightAt, true);
    const when = night ? 'By lamp light' : 'By day';
    await call(text, [`${when}, at talk distance: the camera where the game puts it while she speaks to a player on foot a metre from her, its 72 degree view, a 1920 x 1200 window, cut out at full size`], 8, y + 16, 15);
    y += 26;
    const name = night ? 'head-left' : 'head-front';
    await call(drawPhoto, {name, centre: HEAD_PHOTO[name].centre, top: HEAD_PHOTO[name].top, rows: HEAD_PHOTO.rows, x: 0, y, w: T.w, h: T.h,
      label: (night ? 'Side' : 'Front') + ', head photograph'});
    for (const [i, [words, angle]] of [['front', 0], ['three-quarter', .75], ['side', Math.PI / 2]].entries())
      report.talk[when + ' ' + words] = await call(talkShot, {...T, x: (i + 1) * T.w, y, angle, near: NEAR, window: WINDOW,
        label: `${when}, ${words}, talk distance`});
    y += T.h + 8;
  }
  await call(text, ['Her head at talk distance, from each picture above, enlarged four times pixel for pixel (88 px square)'], 8, y + 16, 15);
  y += 26;
  await call(spec => {
    const q = window.quillStand, g = q.canvas.getContext('2d');
    for (const [i, {crop, label}] of q.crops.entries()) {
      g.drawImage(crop, i * 352, spec.y);
      window.quillLabel(label.replace(', talk distance', ''), i * 352, spec.y);
    }
  }, {y});
  y += 352 + 8;
  // Her side head photograph framed as the crops are, beside the two side crops, as the look judge asked.
  await call(text, ['Her side head photograph, framed as the crops are, beside her side head at talk distance by day and by lamp light'], 8, y + 16, 15);
  y += 26;
  await call(drawPhoto, {name: 'head-left', centre: 520, top: 0, rows: 990, x: 0, y, w: 352, h: 352, label: 'Side, head photograph'});
  await call(spec => {
    const q = window.quillStand, g = q.canvas.getContext('2d');
    for (const [i, index] of [2, 5].entries()) {
      g.drawImage(q.crops[index].crop, (i + 1) * 352, spec.y);
      window.quillLabel(q.crops[index].label.replace(', talk distance', ''), (i + 1) * 352, spec.y);
    }
  }, {y});
  y += 352 + 8;
  // As the player sees her from the Night 2 gate camera's distance, height and view: by lamp light, then by day.
  await call(text, ['At the Night 2 gate distance (8 m, the gate camera\'s height and 55 degree view)'], 8, y + 16, 15);
  y += 26;
  for (const [i, [words, angles]] of [['front', front], ['three-quarter', three]].entries())
    await call(photograph, {...TALK, x: (2 + i) * TALK.w, y, angles, label: 'By lamp light, ' + words + ', 8 m'});
  await call(lightAt, false);
  for (const [i, [words, angles]] of [['front', front], ['three-quarter', three]].entries())
    await call(photograph, {...TALK, x: i * TALK.w, y, angles, label: 'By day, ' + words + ', 8 m'});
  y += TALK.h + 8;
  // Beyond 12 m the game draws her far level: at 14 m by day, front and three-quarter.
  await call(text, ['Her far level, as the game draws her beyond 12 m: 14 m by day, the same height and view'], 8, y + 16, 15);
  y += 26;
  await call(() => { window.quillStand.level = 'far'; });
  for (const [i, [words, angles]] of [['front', front], ['three-quarter', three]].entries())
    await call(photograph, {...TALK, distance: 14, eye: 2.6, x: i * TALK.w, y, angles, label: 'Far level, ' + words + ', 14 m'});
  await call(() => { window.quillStand.level = 'near'; });
  y += TALK.h + 8;

  // Full length by day, beside her photographs, with a long lens as they were taken.
  await call(text, ['Full length by day: each photograph, then the game drawing her from the same side'], 8, y + 16, 15);
  y += 26;
  at = await call(moveStand, open);
  await people(0);
  const views = [['front', 'Front', 0], ['left', 'Side', Math.PI / 2], ['rear', 'Back', Math.PI]];
  for (const [i, [name, words, angle]] of views.entries()) {
    await call(drawPhoto, {name, centre: PHOTO.centre[name], top: PHOTO.top, rows: PHOTO.rows, x: i * 704, y, w: 352, h: 528,
      label: words + ', photograph'});
    await call(photograph, {x: i * 704 + 352, y, w: 352, h: 528, distance: 6.2, eye: .9, look: .88, fov: 20, angle,
      label: words + ', in the game'});
  }
  y += 536;

  // Her walk from the side, six frames; then standing with the chalk in her hand.
  await context.evaluate('window.quillPhotograph = ' + photograph.toString());
  const STRIP = {w: 352, h: 440, distance: 6, eye: .9, look: .88, fov: 22, angle: Math.PI / 2};
  report.strips = {};
  for (const [action, speed, words] of [['walk', 1.15, 'Walk, 1.15 m/s']]) {
    await call(text, [words + ', walked on the spot as the game draws it, every 0.15 s'], 8, y + 16, 15);
    y += 26;
    report.strips[action] = await call(moveStrip, {action, speed, every: 3, count: 6, x: 0, y, label: words.split(',')[0], camera: STRIP});
    y += STRIP.h + 8;
  }
  // Round 2, as the look judge asked: the back of the skirt from behind at mid-stride (three frames, so one is at
  // mid-stride), then her stepping aside as the driving camera sees her. She steps aside when a car comes within 9 m
  // (OUTPOST_STEP_ASIDE), and the chase camera stands 8.7 m behind the car and 3.65 m up with a 54 degree view
  // (src/render3d.js), so the player sees her from about 15 m, on her far level. She walks on the spot at the stand,
  // not at the school outpost.
  await call(text, ['Walk from behind, 1.15 m/s, every 0.15 s'], 8, y + 16, 15);
  y += 26;
  report.strips.behind = await call(moveStrip, {action: 'walk', speed: 1.15, every: 3, count: 3, x: 0, y, label: 'Walk, from behind',
    camera: {...STRIP, angle: Math.PI}});
  y += STRIP.h + 8;
  await call(text, ['Stepping aside as the driving camera sees her: 15 m, 3.65 m up, 54 degree view, her far level (walked on the spot at the stand)'], 8, y + 16, 15);
  y += 26;
  await call(() => { window.quillStand.level = 'far'; });
  const CHASE = {w: 528, h: 440, distance: 15, eye: 3.65, look: 1.05, fov: 54};
  report.strips.aside = await call(moveStrip, {action: 'walk', speed: 1.15, every: 4, count: 2, x: 0, y, label: 'Stepping aside, driving camera',
    camera: {...CHASE, angle: 1.1}});
  await call(() => { window.quillStand.level = 'near'; });
  y += CHASE.h + 8;
  await call(text, ['Standing, the chalk in her right hand: front, three-quarter, side'], 8, y + 16, 15);
  y += 26;
  await call(() => { window.quillStand.w.storyPeople[0].action = 'stand'; });
  await call(standStill, 50);
  // From her right, the side of the chalk (her side photograph's side).
  for (const [i, angle] of [0, .75, Math.PI / 2].entries())
    await call(photograph, {...STRIP, angle, x: i * STRIP.w, y, label: 'Standing'});
  y += STRIP.h + 8;

  const h = report.head, talk = Object.values(report.talk).map(t => t.headPixels);
  await call(text, ['Measured'], 8, y + 22, 18, '#fff', true);
  await call(text, [
    `Height ${h.top.toFixed(3)} m (her card: ${TABLE.height} m); head, top of her hair to chin, ${(h.top - h.chin).toFixed(3)} m; ${(h.top / (h.top - h.chin)).toFixed(2)} heads tall (an adult, about ${TABLE.heads.toFixed(1)})`,
    `Head at talk distance: ${Math.min(...talk) === Math.max(...talk) ? Math.min(...talk) : Math.min(...talk) + ' to ' + Math.max(...talk)} px tall; camera ${Object.values(report.talk)[0].fromHead} m from her head`,
    `Triangles: ${h.triangles} near (limit 6,500); the far level is the same body thinned to at most 1,740`,
  ], 8, y + 50, 16);
  const jpg = await call(sheet);
  const path = join(context.outputDir, 'miss-quill.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'miss-quill-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('miss-quill: ' + JSON.stringify(report));
}
