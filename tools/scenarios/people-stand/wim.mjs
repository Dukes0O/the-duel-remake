// Wim, dressed, on the camera stand (PEOPLE-REBUILD-NIGHT-2): PEOPLE_STAND=wim PEOPLE_STAND_TRIAL=wim.
// The game itself draws and moves her from public/assets/models/wasteland/trial/wim.glb, beside her photographs,
// a plain grown woman on the same base (trial/base-woman.glb) and the rebuilt Auntie Solder. Her two new movements
// and her lighter level are shown on a copy of her file. The sheet prints her measures against the child's table,
// her neck against her head, and her jacket, face and boots as the game draws them against her photograph.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {NIGHT_2_SITES} from '../../../src/world/jobs/night-2-sites.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {newWorld} from '../../../src/world/open/open-record.js';
import {beginOpenLand} from '../../../src/world/open/open-land.js';
import {pageFunctions as yard} from '../everburn-job2.mjs';

const TABLE = {height: 1.16, headsTall: 5.5, legs: .45, shouldersInHeads: 1.5};
// Her body photographs: metres for each pixel, the soles' row and each view's centre column.
const PHOTO = {scale: 1.16 / 950, ground: 1464, top: 480, rows: 1000, centre: {front: 508, left: 541, rear: 512}};
// Where her jacket, face and boots are sampled: across (metres, x below zero on the left of the front photograph),
// height above the soles, and the side of the sample square on the photograph in pixels.
const SAMPLES = {jacket: [-.06, .70, 36], middle: [-.09, .60, 30], skirt: [.07, .45, 36], face: [0, .99, 18], hat: [0, 1.12, 24], legs: [-.09, .22, 14],
  boots: [-.096, .09, 22]};
const home = NIGHT_1_SITES.home.position;
// Tin Town by day: the stand's usual spot in the home yard, with the gate behind. Open ground nearby: see clearGround.
const yardSpot = {x: home.x, y: home.y, z: home.z - 6};
let at = {...yardSpot};
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

function cast(yaw = 0, only = null) {
  const rows = [
    {id: 'wim', figure: 'wim', trialBody: 'wim', dx: 0},
    // An unnamed extra on a 1.70 m, full-width profile, wearing the plain grown woman.
    {id: 'plain-woman', figure: 'cinder', trialBody: 'base-woman', dx: -.8},
    {id: 'auntie-solder', figure: 'auntie-solder', dx: .8},
  ].filter(row => !only || only.includes(row.id));
  const people = createStoryPeople(rows.map(({id, figure, dx}) =>
    ({id, figure, position: {x: at.x + dx, y: at.y, z: at.z}, yaw})));
  rows.forEach((row, i) => { if (row.trialBody) people[i].trialBody = row.trialBody; });
  return people;
}

function prepare(at, open, night2) {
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
  canvas.width = 1320; canvas.height = 1974;
  const g = canvas.getContext('2d');
  g.fillStyle = '#171b20'; g.fillRect(0, 0, canvas.width, canvas.height);
  window.wimStand = {at, w, s, app, api: window.__render, canvas, night2, photos: {}};
}

async function loadPhotos(photos) {
  const q = window.wimStand;
  for (const [name, data] of Object.entries(photos)) {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,' + data;
    await image.decode();
    q.photos[name] = image;
  }
  return Object.keys(q.photos);
}

// Stand the people on a chosen spot, with the ground the game puts their soles on.
function moveStand(spot) {
  const q = window.wimStand, course = q.app.duel.course, n = course.nearest(spot.x, spot.z);
  const place = {x: spot.x, y: course.groundAt(n.s, n.lateral).y, z: spot.z};
  Object.assign(q.at, place);
  Object.assign(q.s.fighter, place, {groundY: place.y});
  return place;
}

// The stand's usual spot in the home yard draws its ground a few centimetres above where people stand, so
// soles vanish into it. Find the nearest open ground where the surface the game draws, found by a ray, lies where
// the game puts a person's soles.
function clearGround(home) {
  const q = window.wimStand, {Raycaster, Vector3} = window.P4KitsQa, scene = q.api.scene;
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
    const top = land.drawnGroundHeightAt(x, z) + 4;
    ray.set(new Vector3(x, top, z), new Vector3(0, -1, 0));
    ray.far = 8;
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? hit.point.y : null;
  };
  const ground = (x, z) => { const n = course.nearest(x, z); return course.groundAt(n.s, n.lateral).y; };
  let best = null;
  for (const r of [6, 9, 12, 16, 20, 26]) for (let k = 0; k < 16; k++) {
    const x = home.x + r * Math.sin(k * Math.PI / 8), z = home.z + r * Math.cos(k * Math.PI / 8);
    const ok = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([dx, dz]) => {
      const seen = surface(x + dx, z + dz), drawn = land.drawnGroundHeightAt(x + dx, z + dz);
      return seen !== null && Math.abs(seen - drawn) < .006;
    });
    const d = Math.hypot(x - home.x, z - (home.z - 6));
    if (ok && (!best || d < best.d)) best = {x, z, d};
  }
  if (!best) throw Error('No open ground near the home site');
  const spot = {x: best.x, y: ground(best.x, best.z), z: best.z};
  Object.assign(q.at, spot);
  Object.assign(q.s.fighter, spot, {groundY: spot.y});
  return {...spot, drawn: land.drawnGroundHeightAt(spot.x, spot.z), seen: surface(spot.x, spot.z)};
}

function setPeople(people, speaker, listener) {
  const q = window.wimStand, f = q.s.fighter;
  q.w.storyPeople = people;
  q.w.storySpeaker = speaker;
  Object.assign(f, {x: q.at.x + listener[0], z: q.at.z + listener[1], speed: 0, locomotion: 'idle'});
}

function loaded(ids) {
  const q = window.wimStand, api = q.api;
  api.renderFrame();
  const group = api.scene.getObjectByName('Wasteland story people');
  if (group?.userData.loadError) throw Error(group.userData.loadError);
  return ids.every(id => group?.getObjectByName('story-person-' + id)?.visible);
}

function pose(changes, clock) {
  const q = window.wimStand;
  q.s.stageTimeSec = 12 + clock;
  for (const p of q.w.storyPeople) Object.assign(p, changes[p.id] ?? {});
  for (let i = 0; i < 3; i++) q.api.renderFrame();
}

// Night 2 at the gate: the game brings its night light on over four seconds of drawn frames, and counts at most a
// twentieth of a second for each frame, however slowly this page draws. So it is given enough frames, each at least
// that far apart, for the night to come fully on and the sky and light to settle.
async function nightAt() {
  const q = window.wimStand;
  q.w.night2 = q.night2;
  q.night2.night = true; q.night2.camera = null;
  let frames = 0, last = 0;
  const started = performance.now();
  while (frames < 150) {
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    q.api.renderFrame();
    frames++;
  }
  return {frames, seconds: +((performance.now() - started) / 1000).toFixed(1),
    mood: document.querySelector('[data-lighting-mood]')?.dataset.lightingMood ?? null,
    exposure: +q.api.renderer.toneMappingExposure.toFixed(3)};
}

// Draw the scene from one camera into one place on the sheet.
function photograph(spec) {
  const q = window.wimStand, {api} = q, {camera, scene, renderer} = api;
  const group = api.scene.getObjectByName('Wasteland story people');
  const actor = group.getObjectByName('story-person-' + (spec.on ?? 'wim')) ?? q.clipModel;
  api.renderFrame();
  const pos = spec.on === 'clip' ? q.clipModel.position.clone() : actor.getWorldPosition(camera.position.clone());
  const aim = angle => {
    camera.position.set(pos.x + (spec.dx ?? 0) + Math.sin(angle) * spec.distance, pos.y + spec.eye,
      pos.z + Math.cos(angle) * spec.distance);
    camera.lookAt(pos.x + (spec.dx ?? 0), pos.y + spec.look, pos.z);
    camera.fov = spec.fov ?? 40; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  if (q.clipModel) q.clipModel.visible = spec.on === 'clip';
  if (spec.on === 'clip') group.visible = false;
  const target = renderer.getRenderTarget(), view = renderer.domElement, g = q.canvas.getContext('2d');
  const crop = Math.min(view.width, view.height * spec.w / spec.h);
  const sample = document.createElement('canvas'); sample.width = sample.height = 96;
  const sg = sample.getContext('2d', {willReadFrequently: true});
  const draw = () => { renderer.clear(); renderer.render(scene, camera);
    sg.drawImage(view, (view.width - crop) / 2, 0, crop, view.height, 0, 0, 96, 96); return sg.getImageData(0, 0, 96, 96).data; };
  try {
    renderer.setRenderTarget(null);
    // Of the angles offered, the first from which the person is not hidden behind a wall or fence.
    const subject = spec.on === 'clip' ? q.clipModel : group;
    for (const angle of spec.angles ?? [spec.angle ?? 0]) {
      aim(angle);
      const seen = draw(); subject.visible = false;
      const empty = draw(); subject.visible = true;
      let changed = 0;
      for (let i = 0; i < seen.length; i += 4) if (Math.abs(seen[i] - empty[i]) + Math.abs(seen[i + 1] - empty[i + 1]) > 14) changed++;
      if (changed >= 6) break;
    }
    renderer.clear(); renderer.render(scene, camera);
    g.drawImage(view, (view.width - crop) / 2, 0, crop, view.height, spec.x, spec.y, spec.w, spec.h);
  } finally { renderer.setRenderTarget(target); group.visible = true; if (q.clipModel) q.clipModel.visible = false; }
  window.wimLabel(spec.label, spec.x, spec.y);
}

function label(words, x, y) {
  const g = window.wimStand.canvas.getContext('2d');
  g.font = '13px sans-serif'; g.fillStyle = '#15191d';
  const width = g.measureText(words).width + 8;
  g.fillRect(x, y, width, 18); g.fillStyle = '#fff'; g.fillText(words, x + 4, y + 14);
}

// One of her photographs, cropped about her figure, into one place on the sheet.
function drawPhoto(spec) {
  const q = window.wimStand, image = q.photos[spec.name], g = q.canvas.getContext('2d');
  const sh = spec.rows, sw = sh * spec.w / spec.h;
  g.drawImage(image, spec.centre - sw / 2, spec.top, sw, sh, spec.x, spec.y, spec.w, spec.h);
  window.wimLabel(spec.label, spec.x, spec.y);
}

function text(lines, x, y, size = 14, colour = '#fff', bold = false) {
  const g = window.wimStand.canvas.getContext('2d');
  g.font = (bold ? 'bold ' : '') + size + 'px sans-serif'; g.fillStyle = colour;
  lines.forEach((line, i) => g.fillText(line, x, y + i * (size + 6)));
}

// Skinned points of one person in her own standing frame (x to her side, y up, z forward), with each point's
// strongest joint and that joint's weight.
function skinned(root) {
  let mesh = null;
  root.traverse(n => { if (n.isSkinnedMesh && !mesh && n.visible) mesh = n; });
  root.updateMatrixWorld(true);
  const pos = mesh.geometry.attributes.position, idx = mesh.geometry.attributes.skinIndex,
    wt = mesh.geometry.attributes.skinWeight, v = root.position.clone(), out = [];
  const names = mesh.skeleton.bones.map(b => b.name.replace(/_\d+$/, '').replace(/\./g, ''));
  const inverse = root.matrixWorld.clone().invert();
  for (let i = 0; i < pos.count; i++) {
    mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
    let best = 0, joint = null;
    const weights = {};
    for (let k = 0; k < 4; k++) {
      const name = names[idx.getComponent(i, k)], w = wt.getComponent(i, k);
      weights[name] = (weights[name] ?? 0) + w;
      if (w > best) { best = w; joint = name; }
    }
    out.push({x: v.x, y: v.y, z: v.z, joint, weights});
  }
  const bones = Object.fromEntries(mesh.skeleton.bones.map((b, i) => [names[i],
    b.getWorldPosition(v.clone()).applyMatrix4(inverse)]));
  return {points: out, bones, mesh};
}

function measure(id) {
  const q = window.wimStand, group = q.api.scene.getObjectByName('Wasteland story people');
  const {points, bones, mesh} = window.wimSkinned(group.getObjectByName('story-person-' + id));
  const ys = points.map(p => p.y), top = Math.max(...ys), ground = Math.min(...ys), height = top - ground;
  const chin = Math.min(...points.filter(p => (p.weights.head ?? 0) > .5 && p.z > bones.head.z + .045 && Math.abs(p.x) < .03).map(p => p.y));
  const shoulderY = (bones.upper_armL.y + bones.upper_armR.y) / 2;
  const band = points.filter(p => Math.abs(p.y - shoulderY) < .012 * height).map(p => p.x);
  const head = top - chin, across = Math.max(...band) - Math.min(...band);
  // The neck at the middle of its joint, against the head at its widest below the hat's crown, across and from
  // front to back: each a level cut through the surfaces that the head and neck joints carry (so not the collar).
  const index = mesh.geometry.index?.array ?? [...points.keys()];
  const carried = p => (p.weights.head ?? 0) + (p.weights.neck ?? 0) > .5;
  const widths = level => {
    const cut = [];
    for (let i = 0; i < index.length; i += 3) {
      const t = [points[index[i]], points[index[i + 1]], points[index[i + 2]]];
      if (!t.every(carried)) continue;
      for (let k = 0; k < 3; k++) {
        const a = t[k], b = t[(k + 1) % 3];
        if ((a.y - level) * (b.y - level) < 0) {
          const f = (level - a.y) / (b.y - a.y);
          cut.push([a.x + f * (b.x - a.x), a.z + f * (b.z - a.z)]);
        }
      }
    }
    if (!cut.length) return {across: 0, deep: 0};
    const xs = cut.map(c => c[0]), zs = cut.map(c => c[1]);
    return {across: Math.max(...xs) - Math.min(...xs), deep: Math.max(...zs) - Math.min(...zs)};
  };
  const mid = (bones.neck.y + bones.head.y) / 2, neck = widths(mid);
  let skull = {across: 0, deep: 0};
  for (let y = bones.head.y + .02; y < top - .02; y += .005) {
    const w = widths(y);
    skull = {across: Math.max(skull.across, w.across), deep: Math.max(skull.deep, w.deep)};
  }
  return {height: +height.toFixed(3), head: +head.toFixed(3), headsTall: +(height / head).toFixed(2),
    shouldersInHeads: +(across / head).toFixed(2), shoulderWidth: +across.toFixed(3),
    handHeight: +((bones.handL.y + bones.handR.y) / 2 - ground).toFixed(3),
    neck: {across: +neck.across.toFixed(3), deep: +neck.deep.toFixed(3)},
    skull: {across: +skull.across.toFixed(3), deep: +skull.deep.toFixed(3)},
    neckToHead: {front: +(neck.across / skull.across).toFixed(2), side: +(neck.deep / skull.deep).toFixed(2)}};
}

// How far each person's lowest point stands above the ground the game draws under it.
function groundGap(id) {
  const q = window.wimStand, group = q.api.scene.getObjectByName('Wasteland story people');
  const root = group.getObjectByName('story-person-' + id), land = q.api.scene.getObjectByName('The Scablands').userData;
  const {mesh} = window.wimSkinned(root);
  const v = root.position.clone(), low = v.clone();
  let lowest = Infinity;
  for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
    mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld);
    if (v.y < lowest) { lowest = v.y; low.copy(v); }
  }
  return +(lowest - land.drawnGroundHeightAt(low.x, low.z)).toFixed(3);   // 0: standing on what is drawn
}

// The nearest any hand point comes to the trunk or thighs.
function handClearance(id) {
  const group = window.wimStand.api.scene.getObjectByName('Wasteland story people');
  const {points} = window.wimSkinned(group.getObjectByName('story-person-' + id));
  const body = points.filter(p => ['pelvis', 'chest', 'thighL', 'thighR'].some(j => (p.weights[j] ?? 0) > .5));
  const result = {};
  for (const side of ['L', 'R']) {
    let least = Infinity;
    for (const h of points.filter(p => (p.weights['hand' + side] ?? 0) > .5))
      for (const b of body) least = Math.min(least, Math.hypot(h.x - b.x, h.y - b.y, h.z - b.z));
    result[side] = +least.toFixed(3);
  }
  return result;
}

// At this moment of the walk: each foot's lowest point and its ankle, in her own frame; and the farthest any leg
// point lies outside the jacket's skirt, seen from the side and front.
function feet(id) {
  const group = window.wimStand.api.scene.getObjectByName('Wasteland story people');
  const root = group.getObjectByName('story-person-' + id);
  const {points, bones} = window.wimSkinned(root);
  const ground = Math.min(...points.map(p => p.y));
  const out = {};
  for (const side of ['L', 'R']) {
    const foot = points.filter(p => (p.weights['foot' + side] ?? 0) > .5);
    const low = foot.reduce((a, b) => (b.y < a.y ? b : a));
    out[side] = {y: low.y - ground, z: bones['foot' + side].z};
  }
  return out;
}

async function loadModel() {
  const q = window.wimStand, {GLTFLoader, AnimationMixer} = window.P4KitsQa;
  const asset = await new GLTFLoader().loadAsync('/assets/models/wasteland/trial/wim.glb');
  const model = asset.scene, mixer = new AnimationMixer(model);
  const clips = new Map(asset.animations.map(c => [c.name, c]));
  for (const name of ['led-by-hand', 'point']) if (!clips.has(name)) throw Error('Wim has no ' + name + ' movement');
  const levels = {};
  model.traverse(n => {
    if (n.isMesh) { n.castShadow = n.receiveShadow = true; n.frustumCulled = false; }
    if (n.isSkinnedMesh) levels[n.name.includes('-far') ? 'far' : 'near'] = n;
  });
  // Drawn as the game draws a photographed body.
  const game = q.api.scene.getObjectByName('story-person-wim');
  let shader = null;
  game?.traverse(n => { if (n.isSkinnedMesh && n.material?.onBeforeCompile) shader = n.material.onBeforeCompile; });
  if (shader) for (const level of Object.values(levels)) { level.material.onBeforeCompile = shader; level.material.needsUpdate = true; }
  model.scale.x = .97;   // her profile's width, as the game draws her
  model.visible = false;
  q.api.scene.add(model);
  Object.assign(q, {clipModel: model, mixer, clips, levels});
  const count = mesh => (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
  return {clips: [...clips.keys()], near: count(levels.near), far: count(levels.far), shaded: !!shader};
}

function showLevel(level) {
  const q = window.wimStand;
  q.levels.near.visible = level === 'near';
  q.levels.far.visible = level === 'far';
}

function playClip(name, t) {
  const q = window.wimStand, {clipModel: model, mixer, clips} = q;
  const terrain = q.api.scene.getObjectByName('The Scablands').userData;
  mixer.stopAllAction();
  if (name) {
    const action = mixer.clipAction(clips.get(name));
    action.reset().play(); action.paused = true; action.time = t * clips.get(name).duration;
  }
  mixer.update(0);
  model.position.set(q.at.x, terrain.drawnGroundHeightAt(q.at.x, q.at.z), q.at.z);
  model.rotation.y = 0;
  model.updateMatrixWorld(true);
  // Stand her on the ground the way the game stands a story person: by her lowest point.
  let lowest = Infinity, hand = null;
  const v = model.position.clone();
  model.traverse(n => {
    if (n.isSkinnedMesh && n.visible) for (let i = 0; i < n.geometry.attributes.position.count; i++)
      lowest = Math.min(lowest, n.getVertexPosition(i, v).applyMatrix4(n.matrixWorld).y);
    if (n.isBone && n.name.replace(/\./g, '') === 'handR') hand = n;
  });
  model.position.y += model.position.y - lowest;
  model.updateMatrixWorld(true);
  const h = hand.getWorldPosition(v.clone());
  return {handHeight: +(h.y - model.position.y).toFixed(3), handOut: +(h.x - model.position.x).toFixed(3),
    handAhead: +(h.z - model.position.z).toFixed(3)};
}

// Her jacket, face and boots as the game draws them, against the same places on her front photograph: the mean
// colour of a small square on each, 0 to 255 a channel. The game's colours are read off a picture drawn from the
// camera of her front tile (`spec`), at the full size the game draws.
function colours(samples, photo, spec) {
  const q = window.wimStand, {api} = q, {camera, scene, renderer} = api;
  const group = scene.getObjectByName('Wasteland story people'), root = group.getObjectByName('story-person-wim');
  api.renderFrame();
  const pos = root.getWorldPosition(camera.position.clone());
  camera.position.set(pos.x, pos.y + spec.eye, pos.z + spec.distance);
  camera.lookAt(pos.x, pos.y + spec.look, pos.z);
  camera.fov = spec.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const {points} = window.wimSkinned(root);
  const view = renderer.domElement, shot = document.createElement('canvas');
  shot.width = view.width; shot.height = view.height;
  const gg = shot.getContext('2d', {willReadFrequently: true});
  const target = renderer.getRenderTarget();
  try { renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera); gg.drawImage(view, 0, 0); }
  finally { renderer.setRenderTarget(target); }
  const k = 1;
  const image = q.photos.front, pc = document.createElement('canvas');
  pc.width = image.width; pc.height = image.height;
  const pg = pc.getContext('2d', {willReadFrequently: true});
  pg.drawImage(image, 0, 0);
  const mean = (g, cx, cy, half) => {
    const d = g.getImageData(Math.round(cx - half), Math.round(cy - half), Math.round(2 * half), Math.round(2 * half)).data;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += d[i + k];
    return sum.map(s => Math.round(s / (d.length / 4)));
  };
  const out = {};
  for (const [name, [x, y, side]] of Object.entries(samples)) {
    // The front-most point of her surface near that place.
    const near = points.map(p => [Math.hypot(p.x - x, p.y - y), p]).sort((a, b) => a[0] - b[0])
      .filter(([d], i) => d < .03 || i < 8).map(([, p]) => p);
    const front = near.reduce((a, b) => (b.z > a.z ? b : a));
    const world = root.localToWorld(camera.position.clone().set(front.x, front.y, front.z));
    const edge = world.clone().add({x: side * photo.scale / 2, y: 0, z: 0});
    const s = world.clone().project(camera), e = edge.clone().project(camera);
    const px = (s.x + 1) / 2 * view.width, py = (1 - s.y) / 2 * view.height;
    const half = Math.max(2, Math.abs((e.x - s.x) / 2 * view.width)) * k;
    out[name] = {game: mean(gg, px, py, half), at: [Math.round(px), Math.round(py), +half.toFixed(1)],
      photo: mean(pg, photo.centre.front + x / photo.scale, photo.ground - y / photo.scale, side / 2)};
    out[name].gap = out[name].game.map((v, k) => v - out[name].photo[k]);
  }
  return out;
}

function sheet() {
  const c = window.wimStand.canvas;
  for (const quality of [.86, .78, .68, .58, .48]) {
    const data = c.toDataURL('image/jpeg', quality).split(',')[1];
    if (data.length * .75 < 500000) return data;
  }
  throw Error('Wim sheet exceeds 500 KB');
}

export async function wimStand(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  await context.command('Emulation.setDeviceMetricsOverride', {width: 800, height: 540, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,story-choices,warlord-cards&harness=story-people&p4-kits-native=1');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only game menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  const job = night1Job(29);
  const start = job.steps.find(s => s.id === 'walk-hearth');
  Object.assign(start, {carStart: {x: at.x + 12, z: at.z - 10, heading: 0}, footStart: {...at, heading: 0}});
  job.steps = [start, ...job.steps.filter(s => s !== start)];
  await call(job => { if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job})) throw Error('World job did not start'); }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status==='racing' && window.__qaApp.duel.state.fighter && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'", 'on foot in the Scablands', 120000);
  await call(prepare, at, beginOpenLand({open: {world: newWorld({seed: 29})}}), createNight2({seed: 29}));
  await context.evaluate('window.wimSkinned = ' + skinned.toString() + '; window.wimLabel = ' + label.toString());
  const photos = {};
  for (const name of ['front', 'left', 'rear', 'head-front', 'head-left'])
    photos[name] = (await readFile(new URL('../../blender/references/night-2/wim-' + name + '.jpg', import.meta.url))).toString('base64');
  await call(loadPhotos, photos);
  const spot = await call(clearGround, {x: home.x, z: home.z});
  const open = {x: spot.x, y: spot.y, z: spot.z};
  at = {...open};

  const report = {table: TABLE, spot};
  async function people(yaw, only = null, speaker = null, listener = [40, -40]) {
    const list = cast(yaw, only);
    await call(setPeople, list, speaker, listener);
    const ids = list.map(p => p.figure ?? p.id);
    await context.waitFor(script(loaded, ids), 'story people ' + ids.join(', '), 30000);
    await call(pose, {}, 0);
  }
  async function standAt(place) {
    at = await call(moveStand, place);
  }
  await call(text, ['Wim, six, dressed from her photographs (round 2): her clothes, carved head and surfaces, on the child’s body'], 10, 26, 18, '#fff', true);

  // Row 1: beside her photographs, front, side and back, with a long lens as they were taken.
  let y = 44;
  await call(text, ['Beside her photographs: each photograph, then the game drawing her from the same side'], 8, y + 14, 14);
  y += 22;
  await people(0, ['wim']);
  // Her left photograph shows her own left side, the game's R (x above zero), facing the picture's left.
  const views = [['front', 'Front', 0], ['left', 'Side', Math.PI / 2], ['rear', 'Back', Math.PI]];
  for (const [i, [name, words, angle]] of views.entries()) {
    await call(drawPhoto, {name, centre: PHOTO.centre[name], top: PHOTO.top, rows: PHOTO.rows, x: i * 440, y, w: 220, h: 330,
      label: words + ', photograph'});
    await call(photograph, {x: i * 440 + 220, y, w: 220, h: 330, distance: 3.46, eye: .6, look: .6, fov: 20, angle,
      label: words + ', in the game'});
    if (name === 'front') report.colours = await call(colours, SAMPLES, PHOTO, {distance: 3.46, eye: .6, look: .6, fov: 20});
  }
  report.wim = await call(measure, 'wim');
  report.restHands = await call(handClearance, 'wim');

  // Row 2: her head close, beside the two head photographs it was carved from.
  y += 340;
  await call(text, ['Her head close: each head photograph, then the game drawing her head from the same side'], 8, y + 14, 14);
  y += 22;
  const heads = [['head-front', 'Head, front', 0, 521], ['head-left', 'Head, side', Math.PI / 2, 529]];
  for (const [i, [name, words, angle, centre]] of heads.entries()) {
    await call(drawPhoto, {name, centre, top: 190, rows: 1000, x: i * 528, y, w: 264, h: 260, label: words + ', photograph'});
    await call(photograph, {x: i * 528 + 264, y, w: 264, h: 260, distance: .95, eye: 1.04, look: 1.03, fov: 20, angle,
      label: words + ', in the game'});
  }
  await call(photograph, {x: 1056, y, w: 264, h: 260, distance: .95, eye: 1.04, look: 1.03, fov: 20, angle: Math.PI * .8,
    label: 'Head, from behind'});

  // Row 3: far and near, the lighter level alone, and in mid-stride.
  y += 270;
  await call(text, ['Far (12 m and 25 m, beside the plain woman), her lighter level alone, and in mid-stride (the game’s walk)'], 8, y + 14, 14);
  y += 22;
  await people(Math.PI, ['wim', 'plain-woman']);
  await call(pose, {wim: {action: 'walk', distance: .3}, 'plain-woman': {action: 'walk', distance: .5}}, 0);
  await call(photograph, {x: 0, y, w: 264, h: 300, distance: 12, eye: 1.6, look: .8, angles: [Math.PI + .4, Math.PI - .4, Math.PI, Math.PI + .9], fov: 30, dx: -.4, label: '12 m'});
  await call(photograph, {x: 264, y, w: 264, h: 300, distance: 25, eye: 2.2, look: .8, angles: [Math.PI + .4, Math.PI - .4, Math.PI, Math.PI + .9, Math.PI - .9], fov: 30, dx: -.4, label: '25 m'});
  await people(0, ['wim']);
  report.model = await call(loadModel);
  await call(showLevel, 'far');
  await call(playClip, null, 0);
  await call(photograph, {on: 'clip', x: 528, y, w: 264, h: 300, distance: 2.6, eye: .7, look: .58, angle: .5,
    label: `Lighter level alone (${report.model.far} triangles)`});
  await call(showLevel, 'near');
  // One leg forward, one back. The game starts each person's step at her own place in the cast (Wim is third).
  const strideAt = 1.16 * .86 * ((((Math.PI / 2 - 2 * .93) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI);
  await call(pose, {wim: {action: 'walk', distance: strideAt}}, 0);
  for (const [i, [words, angle]] of [['Mid-stride, side', Math.PI / 2], ['Mid-stride, three-quarter', -.7]].entries())
    await call(photograph, {x: 792 + i * 264, y, w: 264, h: 300, distance: 2.5, eye: .74, look: .52, angle, label: words});

  // Walk checks on her bones: feet on the ground, no sliding, hands clear. The plain woman walks the same way.
  async function walkCheck(id, figure, height, hands) {
    const samples = 48, cycle = height * .86, steps = [];
    let least = {L: Infinity, R: Infinity};
    for (let i = 0; i <= samples; i++) {
      await call(pose, {[id]: {action: 'walk', distance: cycle * i / samples}}, i * .02);
      steps.push(await call(feet, figure));
      if (hands && i % 6 === 0) {
        const clear = await call(handClearance, figure);
        least = {L: Math.min(least.L, clear.L), R: Math.min(least.R, clear.R)};
      }
    }
    let slide = 0, planted = 0;
    for (let i = 1; i < steps.length; i++) for (const side of ['L', 'R']) {
      if (steps[i][side].y < .006 && steps[i - 1][side].y < .006) {
        slide += Math.abs(steps[i][side].z - steps[i - 1][side].z + cycle / samples);
        planted += cycle / samples;
      }
    }
    // How far an ankle sweeps from its most forward to its most backward place in one cycle: the length of step
    // the walk's own leg swing covers, against the ground the figure covers in one step (half a cycle).
    const sweep = Math.max(...['L', 'R'].map(side => Math.max(...steps.map(s => s[side].z)) - Math.min(...steps.map(s => s[side].z))));
    return {slidePerMetre: +(slide / Math.max(planted, 1e-6)).toFixed(3), hands: least,
      lowestFoot: +Math.min(...steps.flatMap(s => [s.L.y, s.R.y])).toFixed(4),
      ankleSweep: +sweep.toFixed(3), groundPerStep: +(cycle / 2).toFixed(3)};
  }
  report.walk = await walkCheck('wim', 'wim', 1.16, true);
  await people(0, ['plain-woman']);
  report.plainWalk = await walkCheck('plain-woman', 'cinder', 1.70, false);
  report.plainWoman = await call(measure, 'cinder');

  // Row 4: the two new movements, and beside the grown women for scale.
  y += 310;
  await call(text, ['Her new movements (clips in her file): led by the hand and points; then beside the plain grown woman and Auntie Solder'], 8, y + 14, 14);
  y += 22;
  await people(0, ['wim']);
  report.ledHand = [];
  for (const [i, t] of [0, .25].entries()) {
    report.ledHand.push(await call(playClip, 'led-by-hand', t));
    await call(photograph, {on: 'clip', x: i * 220, y, w: 220, h: 300, distance: 2.5, eye: .8, look: .58,
      angle: i === 1 ? -.6 : .6, label: 'Led by the hand ' + (i + 1)});
  }
  for (const [i, [t, angle]] of [[.5, Math.PI / 2], [.9, -.8]].entries()) {
    await call(playClip, 'point', t);
    await call(photograph, {on: 'clip', x: 440 + i * 220, y, w: 220, h: 300, distance: 2.5, eye: .8, look: .58,
      angle, label: 'Points ' + (i + 1)});
  }
  await people(0);
  report.groundGap = {wim: await call(groundGap, 'wim'), plainWoman: await call(groundGap, 'cinder'),
    auntieSolder: await call(groundGap, 'auntie-solder')};
  await call(photograph, {x: 880, y, w: 440, h: 300, distance: 4.0, eye: 1.0, look: .85, angle: .25,
    label: 'For scale: plain woman 1.70 m, Wim 1.16 m, Auntie Solder 1.70 m'});

  // Row 5: in Tin Town by day, then at the gate at night by lamp light.
  y += 310;
  await call(text, ['In Tin Town by day (the yard, the gate behind), and at the gate at night by its lamps (Night 2’s light)'], 8, y + 14, 14);
  y += 22;
  await standAt(yardSpot);
  await people(0, ['wim']);
  await call(photograph, {x: 0, y, w: 330, h: 300, distance: 3.4, eye: 1.2, look: .7, angle: 0, label: 'Tin Town, day'});
  await call(photograph, {x: 330, y, w: 330, h: 300, distance: 2.2, eye: 1.0, look: .62, angle: Math.PI * .8, label: 'Tin Town, day, the other way'});
  const gate = NIGHT_2_SITES.gate;
  await standAt({x: gate.x + .9, z: gate.z + 3.2});
  await people(0, ['wim']);
  report.night = await call(nightAt);
  await call(photograph, {x: 660, y, w: 330, h: 300, distance: 4.2, eye: 1.4, look: 1.1, angle: .15, label: 'The gate at night, by its lamps'});
  await call(photograph, {x: 990, y, w: 330, h: 300, distance: 2.0, eye: 1.0, look: .62, angle: -.5, label: 'The gate at night, close'});

  // Row 6: the numbers.
  y += 312;
  const m = report.wim, p = report.plainWoman, walk = report.walk, c = report.colours;
  const mark = ok => ok ? '' : '   (off)';
  const colourLine = (name, words) => `${words}: game ${c[name].game.join(', ')} / photograph ${c[name].photo.join(', ')} (${c[name].gap.map(v => (v > 0 ? '+' : '') + v).join(', ')})${mark(c[name].gap.every(v => Math.abs(v) <= 15))}`;
  await call(text, ['Measured in the running game'], 10, y + 16, 16, '#fff', true);
  await call(text, [
    `Height ${m.height} m (table ${TABLE.height}); ${m.headsTall} heads tall with the hat (table ${TABLE.headsTall})`,
    `Shoulders across the sleeves: ${m.shoulderWidth} m, ${m.shouldersInHeads} heads (the jacket is a grown-up’s)`,
    `Neck against head, front: ${m.neck.across} / ${m.skull.across} m = ${m.neckToHead.front}; side: ${m.neck.deep} / ${m.skull.deep} m = ${m.neckToHead.side}`,
    `Triangles: ${report.model.near} near, ${report.model.far} far (limits 6,500 and 1,740)`,
    colourLine('jacket', 'Jacket, chest'),
    colourLine('middle', 'Jacket, middle'),
    colourLine('skirt', 'Jacket, skirt'),
    colourLine('face', 'Face, below the nose'),
    colourLine('hat', 'Hat'),
    colourLine('legs', 'Leggings'),
    colourLine('boots', 'Boots'),
  ], 10, y + 44, 14);
  await call(text, [
    `Walk: a planted foot slides ${Math.round(walk.slidePerMetre * 100)} cm a metre (plain woman ${Math.round(report.plainWalk.slidePerMetre * 100)} cm)`,
    `An ankle sweeps ${walk.ankleSweep} m in a cycle; she covers ${walk.groundPerStep} m a step`,
    `   (plain woman: ${report.plainWalk.ankleSweep} m against ${report.plainWalk.groundPerStep} m)`,
    `Feet: the lower foot on the ground all through the walk (${walk.lowestFoot} m)`,
    `Hands clear of trunk and thighs: standing ${Math.min(report.restHands.L, report.restHands.R)} m, walking ${Math.min(walk.hands.L, walk.hands.R)} m`,
    `Led by the hand: wrist ${report.ledHand[0].handHeight} m up (a 1.70 m woman’s hanging wrist ${p.handHeight} m)`,
    `Standing into the drawn ground: Wim ${report.groundGap.wim} m, plain woman ${report.groundGap.plainWoman} m, Auntie ${report.groundGap.auntieSolder} m`,
  ], 670, y + 44, 14);
  const jpg = await call(sheet);
  const path = join(context.outputDir, 'wim.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'wim-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('wim: ' + JSON.stringify(report));
}
