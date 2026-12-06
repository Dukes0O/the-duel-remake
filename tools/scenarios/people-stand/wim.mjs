// Wim, dressed, on the camera stand (PEOPLE-REBUILD-NIGHT-2): PEOPLE_STAND=wim PEOPLE_STAND_TRIAL=wim.
// The game itself draws her from public/assets/models/wasteland/trial/wim.glb: her head close beside her head
// photographs by day and by a gate lamp at night, at the 8 m from which the player sees her when someone speaks to
// her in Night 2, full length beside her body photographs, and at 12 m beside a plain grown woman on the same base
// (trial/base-woman.glb). The sheet prints her head's side outline against the side head photograph and her jaw's
// outline from the front against the edge traced on the front head photograph (both measured when her file is
// built), the band under her chin against the photograph, her measures against the child's table, and her face, hat,
// collar, jacket, leggings and boots as the game draws them against her photograph.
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
const SAMPLES = {jacket: [-.06, .70, 36], skirt: [.07, .45, 36], face: [0, .99, 18], hat: [0, 1.12, 24],
  collar: [.022, .925, 8], legs: [-.09, .22, 14], boots: [-.096, .09, 22]};
// Her front head photograph: its centre column, the row of her soles below it, and metres for each pixel; and the
// band between her chin and the knit measured on it and on the game's front view of her head (across and height
// above her soles, metres, and how far forward the points stand).
const HEAD_PHOTO = {centre: 521, ground: 4709, scale: (1.16 - (1464 - 685) * 1.16 / 950) / (1075 - 277)};
const BAND = {x: [-.015, .015], y: [.930, .948], z: .035};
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
  canvas.width = 2112; canvas.height = 3380;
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

// Night 2 at the gate, or day again: the game brings its night light on (and off) over four seconds of drawn frames,
// and counts at most a twentieth of a second for each frame, however slowly this page draws. So it is given enough
// frames, each at least that far apart, for the light to change fully and the sky and light to settle.
async function lightAt(night) {
  const q = window.wimStand;
  q.w.night2 = night ? q.night2 : null;
  if (night) { q.night2.night = true; q.night2.camera = null; }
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
  const u = levels.near.userData;
  return {clips: [...clips.keys()], near: count(levels.near), far: count(levels.far), shaded: !!shader,
    profile: {largestMm: u.profileGapMm, meanMm: u.profileGapMeanMm, at: u.profileGapAt},
    jaw: {largestMm: u.jawGapMm, meanMm: u.jawGapMeanMm, at: u.jawGapAt}};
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

// The band between her chin and the knit, seen from the front of her head, against the front head photograph: the
// brightness (0 to 255) on a grid of points 1 mm apart across and 2 mm apart up, then the mean of each column of
// points. Stripes show as large steps between neighbouring columns.
function band(grid, photo, spec) {
  const q = window.wimStand, {api} = q, {camera, scene, renderer} = api;
  const root = scene.getObjectByName('Wasteland story people').getObjectByName('story-person-wim');
  api.renderFrame();
  const pos = root.getWorldPosition(camera.position.clone());
  camera.position.set(pos.x, pos.y + spec.eye, pos.z + spec.distance);
  camera.lookAt(pos.x, pos.y + spec.look, pos.z);
  camera.fov = spec.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const view = renderer.domElement, shot = document.createElement('canvas');
  shot.width = view.width; shot.height = view.height;
  const gg = shot.getContext('2d', {willReadFrequently: true});
  const target = renderer.getRenderTarget();
  try { renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, camera); gg.drawImage(view, 0, 0); }
  finally { renderer.setRenderTarget(target); }
  const image = q.photos['head-front'], pc = document.createElement('canvas');
  pc.width = image.width; pc.height = image.height;
  const pg = pc.getContext('2d', {willReadFrequently: true});
  pg.drawImage(image, 0, 0);
  const lum = (g, x, y) => {
    const d = g.getImageData(Math.round(x) - 1, Math.round(y) - 1, 3, 3).data;
    let s = 0;
    for (let i = 0; i < d.length; i += 4) s += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
    return s / 9;
  };
  const columns = {game: [], photo: []};
  for (let x = grid.x[0]; x <= grid.x[1] + 1e-9; x += .001) {
    let game = 0, seen = 0, n = 0;
    for (let y = grid.y[0]; y <= grid.y[1] + 1e-9; y += .002) {
      const s = root.localToWorld(camera.position.clone().set(x, y, grid.z)).project(camera);
      game += lum(gg, (s.x + 1) / 2 * view.width, (1 - s.y) / 2 * view.height);
      seen += lum(pg, photo.centre + x / photo.scale, photo.ground - y / photo.scale);
      n++;
    }
    columns.game.push(game / n); columns.photo.push(seen / n);
  }
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const step = a => Math.max(...a.slice(1).map((v, i) => Math.abs(v - a[i])));
  return {game: Math.round(mean(columns.game)), photo: Math.round(mean(columns.photo)),
    gap: Math.round(mean(columns.game) - mean(columns.photo)),
    stripes: {game: +step(columns.game).toFixed(1), photo: +step(columns.photo).toFixed(1)}};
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
  const at0 = {...open};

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
  await call(text, ['Wim, six, round 6: her throat under her jaw and the knit collar\'s colour, on her accepted face, body and collars'], 10, 28, 22, '#fff', true);
  const gate = NIGHT_2_SITES.gate;
  // Her head close, twice the size of round 2's: each view beside its photograph. There is no three-quarter
  // photograph, so the front head photograph stands beside the three-quarter view. Her back is the body photograph's.
  const headViews = [
    ['head-front', 'Head, front', 0, 521, 190, 1000], ['head-left', 'Head, side', Math.PI / 2, 529, 190, 1000],
    ['head-front', 'Head, three-quarter (front photograph)', .75, 521, 190, 1000],
    ['rear', 'Head, back (body photograph)', Math.PI, 512, 470, 270]];
  const HEAD = {w: 528, h: 520, distance: .95, eye: 1.04, look: 1.03, fov: 20};
  const TALK = {w: 528, h: 520, distance: 8, eye: 2.2, look: .85, fov: 55};
  let y = 50;
  await call(text, ['Her head by day: each photograph, then the game drawing her head from the same side'], 8, y + 16, 16);
  y += 26;
  await people(0, ['wim']);
  for (const [i, [name, words, angle, centre, top, rows]] of headViews.entries()) {
    const x = (i % 2) * 2 * HEAD.w, row = y + Math.floor(i / 2) * (HEAD.h + 8);
    await call(drawPhoto, {name, centre, top, rows, x, y: row, w: HEAD.w, h: HEAD.h, label: words + ', photograph'});
    await call(photograph, {...HEAD, x: x + HEAD.w, y: row, angle, label: words.split(' (')[0] + ', in the game'});
  }
  report.wim = await call(measure, 'wim');
  report.band = await call(band, BAND, HEAD_PHOTO, HEAD);
  y += 2 * (HEAD.h + 8);

  // Her head by lamp light: inside the gate, under its right-hand lamp, facing it.
  await call(text, ['Her head by lamp light: Night 2 at the gate, under its lamp'], 8, y + 16, 16);
  y += 26;
  await standAt({x: gate.x + 3.0, z: gate.z - 2.6});
  await people(0, ['wim']);
  report.night = await call(lightAt, true);
  for (const [i, [words, angle]] of [['front', 0], ['side', Math.PI / 2], ['three-quarter', .75], ['back', Math.PI]].entries())
    await call(photograph, {...HEAD, x: i * HEAD.w, y, angle, label: 'By lamp light, ' + words});
  y += HEAD.h + 8;

  // As the player sees her when someone speaks to her in Night 2: the gate's camera (NIGHT_2_SITES.gateView) stands
  // about 8 m from where she sits on the cart, 2.2 m above the ground, with the game's 55 degree view. By lamp light
  // here at the gate, then by day on the same spot.
  await call(text, ['At the distance the player sees her when someone speaks to her in Night 2 (8 m, the gate camera\'s height and view)'], 8, y + 16, 16);
  y += 26;
  for (const [i, [words, angles]] of [['front', [0, -.3, .3]], ['three-quarter', [.75, -.75, 1.1]]].entries())
    await call(photograph, {...TALK, x: (2 + i) * HEAD.w, y, angles, label: 'By lamp light, ' + words + ', 8 m'});
  await call(lightAt, false);
  for (const [i, [words, angles]] of [['front', [0, -.3, .3]], ['three-quarter', [.75, -.75, 1.1]]].entries())
    await call(photograph, {...TALK, x: i * HEAD.w, y, angles, label: 'By day, ' + words + ', 8 m'});
  y += HEAD.h + 8;

  // Full length by day, beside her photographs, with a long lens as they were taken.
  await call(text, ['Full length by day: each photograph, then the game drawing her from the same side'], 8, y + 16, 16);
  y += 26;
  await standAt(at0);
  await people(0, ['wim']);
  // Her left photograph shows her own left side, the game's R (x above zero), facing the picture's left.
  const views = [['front', 'Front', 0], ['left', 'Side', Math.PI / 2], ['rear', 'Back', Math.PI]];
  for (const [i, [name, words, angle]] of views.entries()) {
    await call(drawPhoto, {name, centre: PHOTO.centre[name], top: PHOTO.top, rows: PHOTO.rows, x: i * 704, y, w: 352, h: 528,
      label: words + ', photograph'});
    await call(photograph, {x: i * 704 + 352, y, w: 352, h: 528, distance: 3.46, eye: .6, look: .6, fov: 20, angle,
      label: words + ', in the game'});
    if (name === 'front') report.colours = await call(colours, SAMPLES, PHOTO, {distance: 3.46, eye: .6, look: .6, fov: 20});
  }
  y += 536;

  // At 12 m beside the plain grown woman, and the numbers.
  await call(text, ['At 12 m, beside the plain grown woman (1.70 m)'], 8, y + 16, 16);
  y += 26;
  await people(Math.PI, ['wim', 'plain-woman']);
  await call(photograph, {x: 0, y, w: 792, h: 535, distance: 12, eye: 1.6, look: .8, angles: [Math.PI + .4, Math.PI - .4, Math.PI, Math.PI + .9], fov: 24, dx: -.4, label: '12 m'});
  await people(0, ['wim']);
  report.model = await call(loadModel);

  const m = report.wim, c = report.colours, g = report.model.profile, j = report.model.jaw, b = report.band;
  const mark = ok => ok ? '' : '   (off)';
  const colourLine = (name, words) => `${words}: game ${c[name].game.join(', ')} / photograph ${c[name].photo.join(', ')} (${c[name].gap.map(v => (v > 0 ? '+' : '') + v).join(', ')})${mark(c[name].gap.every(v => Math.abs(v) <= 15))}`;
  await call(text, ['Measured'], 812, y + 18, 18, '#fff', true);
  await call(text, [
    `Side outline of her head against the side head photograph (brow to chin, and under the chin):`,
    `   largest gap ${g.largestMm} mm (${g.at}), mean ${g.meanMm} mm${mark(g.largestMm <= 3)}`,
    `Her jaw seen from the front against the edge traced on the front head photograph:`,
    `   largest gap ${j.largestMm} mm (${j.at}), mean ${j.meanMm} mm${mark(j.largestMm <= 3)}`,
    `Under her chin to the knit, from the front: brightness game ${b.game} / photograph ${b.photo} (${b.gap > 0 ? '+' : ''}${b.gap})${mark(Math.abs(b.gap) <= 15)};`,
    `   largest step between neighbouring columns 1 mm apart: game ${b.stripes.game}, photograph ${b.stripes.photo}`,
    `Height ${m.height} m (table ${TABLE.height}); ${m.headsTall} heads tall with the hat (table ${TABLE.headsTall})`,
    `Neck against head, front ${m.neckToHead.front}, side ${m.neckToHead.side}`,
    `Triangles: ${report.model.near} near, ${report.model.far} far (limits 6,500 and 1,740)`,
    colourLine('face', 'Face, below the nose'),
    colourLine('hat', 'Hat'),
    colourLine('collar', 'Knit collar'),
    colourLine('jacket', 'Jacket, chest'),
    colourLine('skirt', 'Jacket, skirt'),
    colourLine('legs', 'Leggings'),
    colourLine('boots', 'Boots'),
  ], 812, y + 50, 16);
  const jpg = await call(sheet);
  const path = join(context.outputDir, 'wim.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'wim-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('wim: ' + JSON.stringify(report));
}
