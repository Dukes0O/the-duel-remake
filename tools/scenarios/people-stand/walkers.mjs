// The walkers on the camera stand (PEOPLE-REBUILD-NIGHT-2), in two sheets of four people on two bodies each:
// PEOPLE_STAND=walkers PEOPLE_STAND_TRIAL=walkers for bodies 1 and 2 (walkers 1 and 5 wear
// public/assets/models/wasteland/people/walker-1.glb, walkers 2 and 6 people/walker-2.glb), and PEOPLE_STAND_TRIAL=walkers-2
// for bodies 3 and 4 (walkers 3 and 7 wear people/walker-3.glb, Hesp, walker 4, and walker 8 people/walker-4.glb);
// PEOPLE_STAND_TRIAL=walkers-2-body-4 draws a short sheet of body 4 alone, after a mend (see `short` below). The game
// itself chooses each one's face and coat shade (WALKER_LOOKS in src/world/story-people-view.js) and scales each body to
// that walker's height on the cast list.
// The sheet has the same rows as Moss's:
// - the head photographs the faces were painted from;
// - the talk distance: the camera where `talkCameraPose` (src/story/talk-view.js, read from that file) puts it while
//   each walker speaks to a player on foot a metre away, with the on-foot camera's 72 degree view in a 1920 by 1200
//   window, cut out at full size; by day (front and three-quarter), then by lamp light (front), outside the Night 2
//   gate where the Walkers stand;
// - the Night 2 gate at 8 m: the four together where `walkerGroupAt` puts them, the carters at their handcarts;
// - the far level only: eight walkers, all four mixes of each body, 13 m off, in the game's own 72 degree view;
// - the movements the game gives these walkers: pushing the handcart (walkers 1, 6, 3 and 8 are carters), asleep
//   (walker 2's body is Magpie's in the wall town, who sleeps by her shed), and walking (Hesp's long smock);
// - full length by day beside each body's photographs;
// - when a sheet names walkers in `necks`, those walkers again at talk distance, to show their necks in their own
//   faces' skin (the second sheet's round 1 showed walkers 5 and 6).
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {NIGHT_2_SITES, night2Point} from '../../../src/world/jobs/night-2-sites.js';
import {createStoryPeople, walkerGroupAt, STORY_FIGURES} from '../../../src/world/jobs/story-people.js';
import {newWorld} from '../../../src/world/open/open-record.js';
import {beginOpenLand} from '../../../src/world/open/open-land.js';
import {pageFunctions as yard} from '../everburn-job2.mjs';

// The body each walker wears, as WALKER_LOOKS in src/world/story-people-view.js gives it.
const BODY = {'walker-1': 'walker-1', 'walker-5': 'walker-1', 'walker-2': 'walker-2', 'walker-6': 'walker-2',
  'walker-3': 'walker-3', 'walker-7': 'walker-3', 'walker-4': 'walker-4', 'walker-8': 'walker-4'};
// The part of each head photograph drawn in the first row: its file, centre column, top row and rows drawn.
const HEAD_PHOTOS = {
  'walker-1': ['walker-1-head-front', 512, 380, 760], 'walker-5': ['walker-1-alt-head-front', 520, 420, 700],
  'walker-2': ['walker-2-head-front', 520, 270, 700], 'walker-6': ['walker-2-alt-head-front', 543, 400, 640],
  'walker-3': ['walker-3-head-front', 505, 200, 760], 'walker-7': ['walker-3-alt-head-front', 525, 560, 640],
  'walker-4': ['walker-4-head-front', 500, 60, 760], 'walker-8': ['walker-4-alt-head-front', 505, 100, 700],
};
// Each body's photographs: the rows drawn from the top, and each view's centre column.
const BODY_PHOTOS = {
  'walker-1': {top: 40, rows: 1440, centre: {front: 507, left: 458, rear: 512}},
  'walker-2': {top: 40, rows: 1440, centre: {front: 505, left: 495, rear: 507}},
  'walker-3': {top: 40, rows: 1440, centre: {front: 507, left: 495, rear: 510}},
  'walker-4': {top: 40, rows: 1440, centre: {front: 506, left: 470, rear: 505}},
};
// The two sheets: their title, people, bodies, the movements shown, and the walkers shown again for their necks.
const SETS = {
  walkers: {
    title: 'The walkers, round 3: two bodies, each worn by two people with their own face and coat shade (walkers 1 and 5 on body 1, walkers 2 and 6 on body 2)',
    people: [
      {id: 'walker-1', words: 'Walker 1: body 1, first face, first coat'},
      {id: 'walker-5', words: 'Walker 5: body 1, second face, second coat'},
      {id: 'walker-2', words: 'Walker 2: body 2, first face, first tabard'},
      {id: 'walker-6', words: 'Walker 6: body 2, second face, second tabard'},
    ],
    bodies: ['walker-1', 'walker-2'],
    moves: [
      {id: 'walker-1', action: 'push-cart', words: 'Walker 1 pushing the handcart', angles: [.7, -.7, 1.2], distance: .9},
      {id: 'walker-1', action: 'push-cart', words: 'Walker 1 pushing, side', angles: [Math.PI / 2, -Math.PI / 2], distance: 1.5},
      {id: 'walker-6', action: 'push-cart', words: 'Walker 6 pushing the handcart', angles: [.7, -.7, 1.2], distance: .5},
      {id: 'walker-2', action: 'sleep', words: 'Walker 2 asleep', angles: [.9, -.9, 1.6], distance: undefined},
    ],
    necks: [],
  },
  'walkers-2': {
    title: 'The walkers, bodies 3 and 4, round 2: each worn by two people with their own face and garment shade (walkers 3 and 7 on body 3, Hesp, walker 4, and walker 8 on body 4)',
    people: [
      {id: 'walker-3', words: 'Walker 3: body 3, first face, first vest'},
      {id: 'walker-7', words: 'Walker 7: body 3, second face, second vest'},
      {id: 'walker-4', words: 'Hesp, walker 4: body 4, first face, first smock'},
      {id: 'walker-8', words: 'Walker 8: body 4, second face, second smock'},
    ],
    bodies: ['walker-3', 'walker-4'],
    moves: [
      {id: 'walker-3', action: 'push-cart', words: 'Walker 3 pushing the handcart', angles: [.7, -.7, 1.2], distance: .9},
      {id: 'walker-3', action: 'push-cart', words: 'Walker 3 pushing, side', angles: [Math.PI / 2, -Math.PI / 2], distance: 1.5},
      {id: 'walker-8', action: 'push-cart', words: 'Walker 8 pushing the handcart', angles: [.7, -.7, 1.2], distance: .5},
      {id: 'walker-4', action: 'walk', words: 'Hesp walking, side', angles: [Math.PI / 2, -Math.PI / 2], distance: 1.2},
    ],
    necks: [],
  },
  // One body mended on its own: its two people at talk distance, front and three-quarter, by day and by lamp light,
  // and full length beside its photographs; no head photographs, gate, crowd or movements.
  'walkers-2-body-4': {
    title: 'The walkers, body 4, round 3: the black slit at the right hip closed (Hesp, walker 4, and walker 8)',
    people: [
      {id: 'walker-4', words: 'Hesp, walker 4: body 4, first face, first smock'},
      {id: 'walker-8', words: 'Walker 8: body 4, second face, second smock'},
    ],
    bodies: ['walker-4'],
    moves: [],
    necks: [],
    short: true,
  },
};
const WINDOW = [1920, 1200];
const NEAR = 1;
const home = NIGHT_1_SITES.home.position;
let at = {x: home.x, y: home.y, z: home.z - 6};
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';

// People for the stand. Each wears the walker body its figure names, the file the game draws; `level` and `look` choose
// the far level and a mix of face and shade other than the walker's own (the crowd row, whose people are not walkers).
function cast(rows) {
  const people = createStoryPeople(rows.map(({id, figure = id, position, yaw = 0, action = 'stand', path, cart}) =>
    ({id, figure, position: {x: position.x, y: position.y, z: position.z}, yaw, action, path, cart})));
  rows.forEach((row, i) => {
    people[i].trialBody = BODY[row.figure ?? row.id];
    if (row.level) people[i].trialLevel = row.level;
    if (row.look) people[i].trialLook = row.look;
    if (row.distance !== undefined) people[i].distance = row.distance;
  });
  return people;
}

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
  canvas.width = 2112; canvas.height = height;
  const g = canvas.getContext('2d');
  g.fillStyle = '#171b20'; g.fillRect(0, 0, canvas.width, canvas.height);
  window.walkerTalkPose = new Function('return ' + talkPose)();
  window.walkerStand = {at, w, s, app, api: window.__render, canvas, night2, photos: {}};
}

async function loadPhotos(photos) {
  const q = window.walkerStand;
  for (const [name, data] of Object.entries(photos)) {
    const image = new Image();
    image.src = 'data:image/jpeg;base64,' + data;
    await image.decode();
    q.photos[name] = image;
  }
  return Object.keys(q.photos);
}

function groundAt(spot) {
  const course = window.walkerStand.app.duel.course, n = course.nearest(spot.x, spot.z);
  return {x: spot.x, y: course.groundAt(n.s, n.lateral).y, z: spot.z};
}

function moveStand(spot) {
  const q = window.walkerStand, course = q.app.duel.course, n = course.nearest(spot.x, spot.z);
  const place = {x: spot.x, y: course.groundAt(n.s, n.lateral).y, z: spot.z};
  Object.assign(q.at, place);
  Object.assign(q.s.fighter, place, {groundY: place.y});
  return place;
}

// Open ground near the home site, as on Moss's stand: the surface the game draws lies where it puts a person's soles,
// over a square wide enough for the crowd.
function clearGround(home, reach) {
  const q = window.walkerStand, {Raycaster, Vector3} = window.P4KitsQa, scene = q.api.scene;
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
  for (const r of [6, 9, 12, 16, 20, 26, 34]) for (let k = 0; k < 16; k++) {
    const x = home.x + r * Math.sin(k * Math.PI / 8), z = home.z + r * Math.cos(k * Math.PI / 8);
    const ok = [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach], [0, -2 * reach]].every(([dx, dz]) => {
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
  const q = window.walkerStand, f = q.s.fighter;
  q.w.storyPeople = people;
  q.w.storySpeaker = null;
  Object.assign(f, {x: q.at.x + 40, z: q.at.z - 40, speed: 0, locomotion: 'idle'});
}

function loaded(count) {
  const q = window.walkerStand, api = q.api;
  api.renderFrame();
  const group = api.scene.getObjectByName('Wasteland story people');
  if (group?.userData.loadError) throw Error(group.userData.loadError);
  return (group?.children.filter(n => n.name.startsWith('story-person-') && n.visible).length ?? 0) >= count;
}

function settle(frames = 3) {
  const q = window.walkerStand;
  q.s.stageTimeSec = 12;
  for (let i = 0; i < frames; i++) q.api.renderFrame();
}

async function lightAt(night) {
  const q = window.walkerStand;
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
  const g = window.walkerStand.canvas.getContext('2d');
  g.font = '13px sans-serif'; g.fillStyle = '#15191d';
  const width = g.measureText(words).width + 8;
  g.fillRect(x, y, width, 18); g.fillStyle = '#fff'; g.fillText(words, x + 4, y + 14);
}

function text(lines, x, y, size = 14, colour = '#fff', bold = false) {
  const g = window.walkerStand.canvas.getContext('2d');
  g.font = (bold ? 'bold ' : '') + size + 'px sans-serif'; g.fillStyle = colour;
  lines.forEach((line, i) => g.fillText(line, x, y + i * (size + 6)));
}

function drawPhoto(spec) {
  const q = window.walkerStand, image = q.photos[spec.name], g = q.canvas.getContext('2d');
  const sh = spec.rows, sw = sh * spec.w / spec.h;
  g.fillStyle = '#000'; g.fillRect(spec.x, spec.y, spec.w, spec.h);
  g.drawImage(image, spec.centre - sw / 2, spec.top, sw, sh, spec.x, spec.y, spec.w, spec.h);
  window.walkerLabel(spec.label, spec.x, spec.y);
}

// One person's crown and chin above the soles, the triangles drawn, and which picture positions and shade it wears.
function headRows(who) {
  const q = window.walkerStand, root = q.api.scene.getObjectByName('Wasteland story people').getObjectByName('story-person-' + who);
  let mesh = null;
  root.traverse(n => { if (n.isSkinnedMesh && !mesh && n.visible) mesh = n; });
  root.updateMatrixWorld(true);
  const pos = mesh.geometry.attributes.position, idx = mesh.geometry.attributes.skinIndex, wt = mesh.geometry.attributes.skinWeight;
  const names = mesh.skeleton.bones.map(b => b.name.replace(/_\d+$/, '').replace(/\./g, ''));
  const inverse = root.matrixWorld.clone().invert(), v = root.position.clone();
  const head = names.indexOf('head'), headBone = mesh.skeleton.bones[head].getWorldPosition(v.clone()).applyMatrix4(inverse);
  // The chin as the stand has always read it (head weight over a half), and the jaw's foot on the model itself: the
  // lowest such point carrying three quarters of the head's weight, where the face ends and the neck begins (the half
  // weight can reach the neck's front).
  let top = -1e9, ground = 1e9, chin = 1e9, jaw = 1e9;
  for (let i = 0; i < pos.count; i++) {
    mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
    top = Math.max(top, v.y); ground = Math.min(ground, v.y);
    let w = 0;
    for (let k = 0; k < 4; k++) if (idx.getComponent(i, k) === head) w += wt.getComponent(i, k);
    if (w > .5 && v.z > headBone.z + .045 && Math.abs(v.x) < .03) chin = Math.min(chin, v.y);
    if (w >= .75 && v.z > headBone.z + .045 && Math.abs(v.x) < .03) jaw = Math.min(jaw, v.y);
  }
  const uv = mesh.geometry.attributes.uv, uv1 = mesh.geometry.attributes.uv1, colour = mesh.geometry.attributes.color;
  let secondFace = !!uv1 && uv.count === uv1.count;
  if (secondFace) for (let i = 0; i < uv.count && secondFace; i++) secondFace = uv.getX(i) === uv1.getX(i) && uv.getY(i) === uv1.getY(i);
  let shaded = 0;
  if (colour) for (let i = 0; i < colour.count; i++) if (colour.getX(i) !== 1) shaded++;
  const triangles = (mesh.geometry.index?.count ?? pos.count) / 3;
  return {top: top - ground, chin: chin - ground, jaw: jaw - ground, triangles, secondFace, shadedPoints: shaded, mesh: mesh.name};
}

// The camera as the game places it while the walker speaks to a player on foot `near` metres off, on the side `angle`
// names, cut out of a 1920 by 1200 window at full size about the head; parked cars are put out of the picture.
function talkShot(spec) {
  const q = window.walkerStand, {api} = q, {camera, scene, renderer} = api;
  const group = scene.getObjectByName('Wasteland story people'), root = group.getObjectByName('story-person-' + spec.who);
  api.renderFrame();
  const feet = root.getWorldPosition(camera.position.clone());
  const head = scene.getObjectByName('story-bubble-' + spec.who).getWorldPosition(camera.position.clone());
  const facing = root.rotation.y + spec.angle;
  const player = {x: feet.x + Math.sin(facing) * spec.near, z: feet.z + Math.cos(facing) * spec.near};
  const pose = window.walkerTalkPose(player, head, true);
  camera.position.set(pose.position.x, pose.position.y, pose.position.z);
  camera.lookAt(head.x, head.y + .25, head.z);
  const view = renderer.domElement, ratio = renderer.getPixelRatio(), wide = view.width / ratio, tall = view.height / ratio;
  const aspect = camera.aspect, fov = camera.fov, target = renderer.getRenderTarget();
  const rows = spec.rows;
  const crown = feet.clone().setY(feet.y + rows.top);
  const chin = crown.clone().setY(crown.y - (rows.top - rows.chin));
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
    const left = Math.round(cx - spec.w / 2), top = Math.round(cy - 50);
    g.fillStyle = '#000'; g.fillRect(spec.x, spec.y, spec.w, spec.h);
    g.drawImage(view, left, top, spec.w, spec.h, spec.x, spec.y, spec.w, spec.h);
    out = {headPixels: Math.round(chinY - cy), fromHead: +camera.position.distanceTo(crown.clone().setY((crown.y + chin.y) / 2)).toFixed(2)};
  } finally {
    for (const car of cars) car.visible = true;
    renderer.setSize(wide, tall, false); renderer.setPixelRatio(ratio);
    camera.aspect = aspect; camera.fov = fov; camera.updateProjectionMatrix();
    renderer.setRenderTarget(target);
  }
  window.walkerLabel(spec.label + ` (head ${out.headPixels} px)`, spec.x, spec.y);
  return out;
}

// Draw the scene from one camera into one place on the sheet, aimed at `centre` from the side `angle` names about
// `facing`: of the angles offered, the first from which the people are not hidden behind a wall or fence. With
// `window`, the picture is drawn in a window of that size with the game's 72 degree view and cut out at full size.
function photograph(spec) {
  const q = window.walkerStand, {api} = q, {camera, scene, renderer} = api;
  const group = scene.getObjectByName('Wasteland story people');
  api.renderFrame();
  let pos = spec.centre, turn = spec.facing ?? 0;
  if (spec.who) {
    const actor = group.getObjectByName('story-person-' + spec.who);
    pos = actor.getWorldPosition(camera.position.clone()); turn = actor.rotation.y;
  }
  const aim = angle => {
    camera.position.set(pos.x + Math.sin(turn + angle) * spec.distance, pos.y + spec.eye, pos.z + Math.cos(turn + angle) * spec.distance);
    camera.lookAt(pos.x, pos.y + spec.look, pos.z);
    camera.fov = spec.window ? 72 : spec.fov ?? 40; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  };
  const view = renderer.domElement, ratio = renderer.getPixelRatio(), wide = view.width / ratio, tall = view.height / ratio;
  const aspect = camera.aspect, target = renderer.getRenderTarget(), g = q.canvas.getContext('2d');
  const cars = [];
  scene.traverse(n => { if (n.userData?.vehicleKey && n.visible) cars.push(n); });
  try {
    for (const car of cars) car.visible = false;
    renderer.setRenderTarget(null);
    if (spec.window) {
      renderer.setPixelRatio(1); renderer.setSize(spec.window[0], spec.window[1], false);
      camera.aspect = spec.window[0] / spec.window[1];
    }
    const box = spec.window ? [(spec.window[0] - spec.w) / 2, (spec.window[1] - spec.h) / 2, spec.w, spec.h]
      : (() => { const crop = Math.min(view.width, view.height * spec.w / spec.h); return [(view.width - crop) / 2, 0, crop, view.height]; })();
    const sample = document.createElement('canvas'); sample.width = sample.height = 96;
    const sg = sample.getContext('2d', {willReadFrequently: true});
    const draw = () => { renderer.clear(); renderer.render(scene, camera);
      sg.drawImage(view, ...box, 0, 0, 96, 96); return sg.getImageData(0, 0, 96, 96).data; };
    for (const angle of spec.angles ?? [spec.angle ?? 0]) {
      aim(angle);
      const seen = draw(); group.visible = false;
      const empty = draw(); group.visible = true;
      let changed = 0;
      for (let i = 0; i < seen.length; i += 4) if (Math.abs(seen[i] - empty[i]) + Math.abs(seen[i + 1] - empty[i + 1]) > 14) changed++;
      if (changed >= 6) break;
    }
    renderer.clear(); renderer.render(scene, camera);
    g.drawImage(view, ...box, spec.x, spec.y, spec.w, spec.h);
  } finally {
    for (const car of cars) car.visible = true;
    if (spec.window) { renderer.setSize(wide, tall, false); renderer.setPixelRatio(ratio); camera.aspect = aspect; camera.updateProjectionMatrix(); }
    renderer.setRenderTarget(target); group.visible = true;
  }
  window.walkerLabel(spec.label, spec.x, spec.y);
}

function sheet() {
  const source = window.walkerStand.canvas;
  for (const scale of [1, .86, .74]) {
    let canvas = source;
    if (scale < 1) {
      canvas = document.createElement('canvas');
      canvas.width = Math.round(source.width * scale); canvas.height = Math.round(source.height * scale);
      const g = canvas.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(source, 0, 0, canvas.width, canvas.height);
    }
    for (const quality of [.86, .78, .68, .58, .48]) {
      const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (data.length * .75 < 500000) return {data, scale, quality};
    }
  }
  throw Error('The walkers sheet exceeds 500 KB');
}

export async function walkersStand(context, set = 'walkers') {
  const {title, people: PEOPLE, bodies, moves, necks, short} = SETS[set];
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  const talkSource = await readFile(new URL('../../../src/story/talk-view.js', import.meta.url), 'utf8');
  const talkPose = talkSource.match(/export function talkCameraPose\([\s\S]*?\n}\n/)?.[0].replace(/^export /, '');
  if (!talkPose) throw Error('talkCameraPose not found in src/story/talk-view.js');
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
  const T = {w: 528, h: 400};
  const ROW = T.h + 8, HEAD = 26;
  const height = short ? 46 + 2 * (HEAD + ROW) + bodies.length * (HEAD + 536) + 110
    : 46 + (HEAD + ROW) * (necks.length ? 8 : 7) + 2 * (HEAD + 536) + 150;
  await call(prepare, at, beginOpenLand({open: {world: newWorld({seed: 29})}}), createNight2({seed: 29}), talkPose, height);
  await context.evaluate('window.walkerLabel = ' + label.toString());
  const photos = {};
  for (const [file] of PEOPLE.map(({id}) => HEAD_PHOTOS[id]))
    photos[file] = (await readFile(new URL('../../blender/references/night-2/' + file + '.jpg', import.meta.url))).toString('base64');
  for (const body of bodies) for (const view of ['front', 'left'])
    photos[body + '-' + view] = (await readFile(new URL('../../blender/references/night-2/' + body + '-' + view + '.jpg', import.meta.url))).toString('base64');
  await call(loadPhotos, photos);
  const open = await call(clearGround, {x: home.x, z: home.z}, 4);

  async function people(rows, frames = 3) {
    await call(setPeople, cast(rows));
    await context.waitFor(script(loaded, rows.length), rows.map(r => r.id).join(', '), 30000);
    await call(settle, frames);
  }
  const report = {spot: open, people: {}};
  await call(text, [title], 10, 28, 20, '#fff', true);
  let y = 46;

  // The head photographs each face was painted from.
  if (!short) {
    await call(text, ['The head photographs: each body is carved from its first, and carries the second face painted from its own photographs'], 8, y + 16, 15);
    y += HEAD;
    for (const [i, {id, words}] of PEOPLE.entries()) {
      const [name, centre, top, rows] = HEAD_PHOTOS[id];
      await call(drawPhoto, {name, centre, top, rows, x: i * T.w, y, w: T.w, h: T.h, label: words});
    }
    y += ROW;
  }

  // Talk distance, outside the Night 2 gate where the Walkers stand: each walker alone at her or his own place.
  const gate = NIGHT_2_SITES.gate;
  const group = walkerGroupAt(night2Point(gate.x, gate.z + 5.2), Math.PI);
  const places = Object.fromEntries(PEOPLE.map(({id}, i) => [id, group.find(g => g.id === id) ?? group[i]]));
  const first = places[PEOPLE[0].id];
  at = await call(moveStand, {x: first.position.x, z: first.position.z});
  report.gateSpot = at;
  if (short) {
    // One row for each view: the two people by day, then the same two by lamp light.
    const views = [['front', 0], ['three-quarter', .75]];
    for (const [r, [words]] of views.entries())
      await call(text, [`${words[0].toUpperCase() + words.slice(1)}, at talk distance, by day and by lamp light: the camera where the game puts it while each speaks to a player on foot a metre off, its 72 degree view, cut out at full size`], 8, y + r * (HEAD + ROW) + 16, 15);
    for (const night of [false, true]) {
      if (night) report.night = await call(lightAt, true);
      for (const [i, {id}] of PEOPLE.entries()) {
        await people([{id, position: at, yaw: Math.PI + .13}]);
        if (!night) report.people[id] = {head: await call(headRows, id), talk: {}};
        for (const [r, [words, angle]] of views.entries()) {
          const when = night ? 'By lamp light' : 'By day';
          report.people[id].talk[when + ' ' + words] = await call(talkShot, {...T, who: id, rows: report.people[id].head,
            x: (night * PEOPLE.length + i) * T.w, y: y + r * (HEAD + ROW) + HEAD, angle, near: NEAR, window: WINDOW,
            label: `${id.replace('-', ' ')}, ${when.toLowerCase()}, ${words}`});
        }
      }
    }
    y += views.length * (HEAD + ROW);
    await call(lightAt, false);
  }
  if (!short) {
    const talkRows = [['By day', 'front', 0], ['By day', 'three-quarter', .75], ['By lamp light', 'front', 0]];
    const talkY = talkRows.map((_, i) => y + i * (HEAD + ROW));
    for (const [r, [when, words]] of talkRows.entries())
      await call(text, [`${when}, ${words}, at talk distance: the camera where the game puts it while each speaks to a player on foot a metre off, its 72 degree view, cut out at full size`], 8, talkY[r] + 16, 15);
    for (const night of [false, true]) {
      if (night) report.night = await call(lightAt, true);
      for (const [i, {id}] of PEOPLE.entries()) {
        await people([{id, position: at, yaw: Math.PI + .13}]);
        if (!night) report.people[id] = {head: await call(headRows, id), talk: {}};
        for (const [r, [when, words, angle]] of talkRows.entries()) {
          if ((when === 'By lamp light') !== night) continue;
          report.people[id].talk[when + ' ' + words] = await call(talkShot, {...T, who: id, rows: report.people[id].head,
            x: i * T.w, y: talkY[r] + HEAD, angle, near: NEAR, window: WINDOW, label: `${id.replace('-', ' ')}, ${when.toLowerCase()}, ${words}`});
        }
      }
    }
    y += talkRows.length * (HEAD + ROW);

    // Walkers shown again at talk distance, front, by day and by lamp light: their necks in their own faces' skin.
    if (necks.length) {
      await call(text, [`${necks.map(id => id.replace('-', ' ')).join(' and ')} again, front, at talk distance, by day and by lamp light: the second face's neck painted from the second face's own photographs`], 8, y + 16, 15);
      y += HEAD;
      for (const night of [false, true]) {
        await call(lightAt, night);
        for (const [i, id] of necks.entries()) {
          await people([{id, position: at, yaw: Math.PI + .13}]);
          const rows = await call(headRows, id);
          await call(talkShot, {...T, who: id, rows, x: (night * necks.length + i) * T.w, y, angle: 0, near: NEAR, window: WINDOW,
            label: `${id.replace('-', ' ')}, ${night ? 'by lamp light' : 'by day'}, front`});
        }
      }
      y += ROW;
    }

    // The Night 2 gate at 8 m: the four together where the game puts them, walker 1 and walker 6 at their handcarts.
    const carters = PEOPLE.filter(({id}) => places[id].cart).map(({id}) => id.replace('-', ' ')).join(' and ');
    await call(text, [`At the Night 2 gate, 8 m, the gate camera's height and 55 degree view: the four where the game places the Walkers, ${carters} at their handcarts`], 8, y + 16, 15);
    y += HEAD;
    const gatePeople = [];
    for (const {id} of PEOPLE) gatePeople.push({id, position: await call(groundAt, places[id].position), yaw: places[id].yaw, cart: places[id].cart});
    const centre = gatePeople.reduce((sum, p) => ({x: sum.x + p.position.x / 4, y: sum.y + p.position.y / 4, z: sum.z + p.position.z / 4}), {x: 0, y: 0, z: 0});
    await people(gatePeople, 40);
    const GATE = {...T, distance: 8, eye: 2.2, look: .95, fov: 55, centre, facing: Math.PI};
    for (const [i, [words, angles]] of [['front', [0, -.3, .3]], ['three-quarter', [.75, -.75, 1.1]]].entries())
      await call(photograph, {...GATE, x: (2 + i) * T.w, y, angles, label: 'By lamp light, ' + words + ', 8 m'});
    await call(lightAt, false);
    for (const [i, [words, angles]] of [['front', [0, -.3, .3]], ['three-quarter', [.75, -.75, 1.1]]].entries())
      await call(photograph, {...GATE, x: i * T.w, y, angles, label: 'By day, ' + words + ', 8 m'});
    y += ROW;

    // The far level only: eight walkers, all four mixes of face and shade on each body, as the town's crowd will be seen.
    await call(text, ['The far level only (at most 1,740 triangles), 13 m off in the game\'s 72 degree view, cut out at full size: each body in all four mixes of face and shade'], 8, y + 16, 15);
    y += HEAD;
    // Open land beyond the Walkers' own place outside the gate, all facing the gate; the camera stands between them and
    // the gate, looking out.
    const field = night2Point(gate.x, gate.z + 22);
    at = await call(moveStand, {x: field.x, z: field.z});
    const mixes = [[0, 0], [1, 1], [1, 0], [0, 1]];
    const crowd = [];
    for (const [b, body] of bodies.entries()) for (const [m, [head, shade]] of mixes.entries()) {
      const k = b * 4 + m, x = at.x - (k - 3.5) * 1.05, z = at.z + (k % 2 ? .9 : -.3);
      crowd.push({id: 'crowd-' + k, figure: body, position: await call(groundAt, {x, z}), yaw: Math.PI + (k % 3 - 1) * .5,
        level: 'far', look: {head, shade}});
    }
    await people(crowd, 40);
    report.crowd = crowd.map(p => ({id: p.id, body: p.figure, head: p.look.head, shade: p.look.shade}));
    const CROWD = {w: 2 * T.w, h: T.h, distance: 13, eye: 1.6, look: .9, window: WINDOW, centre: {...at}, facing: Math.PI, angles: [0, .2, -.2]};
    const [one, two] = bodies.map(body => PEOPLE.filter(p => BODY[p.id] === body).map(p => p.id.slice(-1)));
    await call(photograph, {...CROWD, x: 0, y, label: `By day: body ${bodies[0].slice(-1)}, then body ${bodies[1].slice(-1)}, each as walker ${one[0]} or ${two[0]}, walker ${one[1]} or ${two[1]}, and the two other mixes`});
    await call(lightAt, true);
    await call(photograph, {...CROWD, x: 2 * T.w, y, label: 'By lamp light'});
    y += ROW;
    at = await call(moveStand, open);

    // The movements the game gives these walkers.
    await call(text, ['The movements the game gives them: ' + moves.map(m => m.words.replace(/^Walker/, 'walker')).join(', ')], 8, y + 16, 15);
    y += HEAD;
    const ahead = (yaw, d) => ({x: open.x + Math.sin(yaw) * d, z: open.z + Math.cos(yaw) * d});
    for (const [i, move] of moves.entries()) {
      const path = move.action === 'push-cart' || move.action === 'walk' ? [ahead(0, 1), ahead(0, 30)] : undefined;
      await people([{id: move.id, position: open, yaw: 0, action: move.action, path, distance: move.distance}], 40);
      const asleep = move.action === 'sleep';
      await call(photograph, {...T, who: move.id, x: i * T.w, y, distance: asleep ? 3.6 : 4.6, eye: asleep ? 1.6 : 1.5,
        look: asleep ? .3 : .85, fov: 40, angles: move.angles, label: move.words + ', by lamp light'});
    }
    await call(lightAt, false);
    y += ROW;
  } else at = await call(moveStand, open);

  // Full length by day beside each body's photographs, with a long lens as they were taken.
  for (const body of bodies) {
    const [mine, other] = PEOPLE.filter(p => BODY[p.id] === body);
    await call(text, [`Full length by day, body ${body.slice(-1)}: the photographs, then ${mine.id.replace('-', ' ')} and ${other.id.replace('-', ' ')} from the same sides`], 8, y + 16, 15);
    y += HEAD;
    const shots = [['front', 'Front', 0], ['left', 'Side', Math.PI / 2]];
    for (const [v, [view, words, angle]] of shots.entries()) {
      const photo = BODY_PHOTOS[body];
      await call(drawPhoto, {name: body + '-' + view, centre: photo.centre[view], top: photo.top, rows: photo.rows,
        x: v * 1056, y, w: 352, h: 528, label: words + ', photograph'});
      for (const [k, person] of [mine, other].entries()) {
        await people([{id: person.id, position: open, yaw: 0}]);
        await call(photograph, {x: v * 1056 + (k + 1) * 352, y, w: 352, h: 528, who: person.id, distance: 6.2, eye: .95,
          look: .95, fov: 20, angle, label: words + ', ' + person.id.replace('-', ' ')});
      }
    }
    y += 536;
  }

  await call(text, ['Measured'], 8, y + 22, 18, '#fff', true);
  const lines = PEOPLE.map(({id}) => {
    const p = report.people[id], h = p.head, talk = Object.values(p.talk).map(t => t.headPixels);
    return `${id.replace('-', ' ')}: ${h.top.toFixed(3)} m tall (the cast list: ${STORY_FIGURES[id].height} m), head ${(h.top - h.chin).toFixed(3)} m, ` +
      `${(h.top / (h.top - h.chin)).toFixed(2)} heads (to the jaw's foot on the model, ${(h.top - h.jaw).toFixed(3)} m, ` +
      `${(h.top / (h.top - h.jaw)).toFixed(2)} heads); at talk distance the head is ${Math.min(...talk)} to ${Math.max(...talk)} px, ` +
      `${h.triangles} triangles; ${h.secondFace ? 'second face' : 'first face'}, ${h.shadedPoints ? h.shadedPoints + ' points in the second shade' : 'first shade'}`;
  });
  await call(text, lines, 8, y + 50, 16);
  const out = await call(sheet);
  report.sheet = {scale: out.scale, quality: out.quality};
  const path = join(context.outputDir, 'walkers.jpg');
  await writeFile(path, Buffer.from(out.data, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'walkers-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('walkers: ' + JSON.stringify(report));
}
