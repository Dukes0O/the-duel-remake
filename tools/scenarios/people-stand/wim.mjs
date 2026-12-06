// Wim's plain body on the camera stand (PEOPLE-REBUILD-NIGHT-2): PEOPLE_STAND=wim PEOPLE_STAND_TRIAL=wim.
// The game itself draws and moves her (rest, turn, walk, talk) from public/assets/models/wasteland/trial/wim.glb,
// beside a plain grown woman on the same base (trial/base-woman.glb) and the rebuilt Auntie Solder. Her two new
// movements are clips in her file, played here on a copy of it. The sheet prints her measures against the table's.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {newWorld} from '../../../src/world/open/open-record.js';
import {beginOpenLand} from '../../../src/world/open/open-land.js';
import {pageFunctions as yard} from '../everburn-job2.mjs';

const TABLE = {height: 1.16, headsTall: 5.5, legs: .45, shouldersInHeads: 1.5};
const home = NIGHT_1_SITES.home.position;
// Moved to open ground near the home site at the start: see clearGround.
let at = {x: home.x, y: home.y, z: home.z - 6};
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

function prepare(at, open) {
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
  canvas.width = 1320; canvas.height = 1610;
  const g = canvas.getContext('2d');
  g.fillStyle = '#171b20'; g.fillRect(0, 0, canvas.width, canvas.height);
  window.wimStand = {at, w, s, app, api: window.__render, canvas};
}

// The camera stand's usual spot in the home yard draws its ground a few centimetres above where people stand, so
// bare feet vanish into it (boots only lose their soles). Find the nearest open ground where the surface the game
// draws, found by a ray, lies where the game puts a person's soles.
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
  g.font = '13px sans-serif'; g.fillStyle = '#15191d';
  const width = g.measureText(spec.label).width + 8;
  g.fillRect(spec.x, spec.y, width, 18); g.fillStyle = '#fff'; g.fillText(spec.label, spec.x + 4, spec.y + 14);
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
  root.traverse(n => { if (n.isSkinnedMesh && !mesh) mesh = n; });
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
  return {points: out, bones, scaleX: root.children[0]?.scale.x};
}

function measure(id) {
  const q = window.wimStand, group = q.api.scene.getObjectByName('Wasteland story people');
  const {points, bones} = window.wimSkinned(group.getObjectByName('story-person-' + id));
  const ys = points.map(p => p.y), top = Math.max(...ys), ground = Math.min(...ys), height = top - ground;
  const chin = Math.min(...points.filter(p => (p.weights.head ?? 0) > .5 && p.z > bones.head.z).map(p => p.y));
  // The top of the gap between the legs: the lowest point on the middle line that belongs to the trunk.
  const crotch = Math.min(...points.filter(p => Math.abs(p.x) < .012 * height && p.y > ground + .3 * height &&
    p.y < ground + .65 * height && (p.weights.pelvis ?? 0) + (p.weights.chest ?? 0) > .5).map(p => p.y));
  const shoulderY = (bones.upper_armL.y + bones.upper_armR.y) / 2;
  const band = points.filter(p => Math.abs(p.y - shoulderY) < .012 * height).map(p => p.x);
  const head = top - chin, across = Math.max(...band) - Math.min(...band);
  return {height: +height.toFixed(3), head: +head.toFixed(3), headsTall: +(height / head).toFixed(2),
    legs: +((crotch - ground) / height).toFixed(3), shouldersInHeads: +(across / head).toFixed(2),
    shoulderWidth: +across.toFixed(3), handHeight: +((bones.handL.y + bones.handR.y) / 2 - ground).toFixed(3)};
}

// How far each person's lowest point stands above the ground the game draws under it.
function groundGap(id) {
  const q = window.wimStand, group = q.api.scene.getObjectByName('Wasteland story people');
  const root = group.getObjectByName('story-person-' + id), land = q.api.scene.getObjectByName('The Scablands').userData;
  let mesh = null;
  root.traverse(n => { if (n.isSkinnedMesh && !mesh) mesh = n; });
  root.updateMatrixWorld(true);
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

// Lowest point of each foot, in her own frame, at this moment of the walk.
function feet(id) {
  const group = window.wimStand.api.scene.getObjectByName('Wasteland story people');
  const root = group.getObjectByName('story-person-' + id);
  const {points, bones} = window.wimSkinned(root);
  const ground = Math.min(...points.map(p => p.y));
  const out = {};
  for (const side of ['L', 'R']) {
    const foot = points.filter(p => (p.weights['foot' + side] ?? 0) > .5);
    const low = foot.reduce((a, b) => (b.y < a.y ? b : a));
    // The ankle, which does not jump as the sole rolls from heel to toe.
    out[side] = {y: low.y - ground, z: bones['foot' + side].z};
  }
  return out;
}

async function loadClips() {
  const q = window.wimStand, {GLTFLoader, AnimationMixer} = window.P4KitsQa;
  const asset = await new GLTFLoader().loadAsync('/assets/models/wasteland/trial/wim.glb');
  const model = asset.scene, mixer = new AnimationMixer(model);
  const clips = new Map(asset.animations.map(c => [c.name, c]));
  for (const name of ['led-by-hand', 'point']) if (!clips.has(name)) throw Error('Wim has no ' + name + ' movement');
  model.traverse(n => { if (n.isMesh) { n.castShadow = n.receiveShadow = true; n.frustumCulled = false; } });
  model.scale.x = .97;   // her profile's width, as the game draws her
  model.visible = false;
  q.api.scene.add(model);
  Object.assign(q, {clipModel: model, mixer, clips});
  return [...clips.keys()];
}

function playClip(name, t) {
  const q = window.wimStand, {clipModel: model, mixer, clips} = q;
  const terrain = q.api.scene.getObjectByName('The Scablands').userData;
  mixer.stopAllAction();
  const action = mixer.clipAction(clips.get(name));
  action.reset().play(); action.paused = true; action.time = t * clips.get(name).duration; mixer.update(0);
  model.position.set(q.at.x, terrain.drawnGroundHeightAt(q.at.x, q.at.z), q.at.z);
  model.rotation.y = 0;
  model.updateMatrixWorld(true);
  // Stand her on the ground the way the game stands a story person: by her lowest point.
  let lowest = Infinity, hand = null;
  const v = model.position.clone();
  model.traverse(n => {
    if (n.isSkinnedMesh) for (let i = 0; i < n.geometry.attributes.position.count; i++)
      lowest = Math.min(lowest, n.getVertexPosition(i, v).applyMatrix4(n.matrixWorld).y);
    if (n.isBone && n.name.replace(/\./g, '') === 'handR') hand = n;
  });
  model.position.y += model.position.y - lowest;
  model.updateMatrixWorld(true);
  const h = hand.getWorldPosition(v.clone());
  return {handHeight: +(h.y - model.position.y).toFixed(3), handOut: +(h.x - model.position.x).toFixed(3),
    handAhead: +(h.z - model.position.z).toFixed(3)};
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
  await call(prepare, at, beginOpenLand({open: {world: newWorld({seed: 29})}}));
  await context.evaluate('window.wimSkinned = ' + skinned.toString());
  const spot = await call(clearGround, {x: home.x, z: home.z});
  at = {x: spot.x, y: spot.y, z: spot.z};

  const everyone = ['wim', 'cinder', 'auntie-solder'];
  const report = {table: TABLE, spot};
  async function people(yaw, only = null, speaker = null, listener = [40, -40]) {
    const list = cast(yaw, only);
    await call(setPeople, list, speaker, listener);
    const ids = list.map(p => p.figure ?? p.id);
    await context.waitFor(script(loaded, ids), 'story people ' + ids.join(', '), 30000);
    await call(pose, {}, 0);
  }
  const W = 1320;
  await call(text, ['Wim, six: the plain body on the six-year-old’s row of the child’s table (round 1, no clothes, head or surface yet)'], 10, 26, 18, '#fff', true);

  // Row 1: for scale, beside a plain grown woman and the rebuilt Auntie Solder.
  let y = 44;
  await call(text, ['For scale: the plain grown woman on the same base (1.70 m), Wim (1.16 m), Auntie Solder rebuilt (1.70 m)'], 8, y + 14, 14);
  y += 22;
  for (const [i, [label, yaw]] of [['Front', 0], ['Side', Math.PI / 2], ['Back', Math.PI]].entries()) {
    await people(yaw);
    await call(photograph, {x: i * 440, y, w: 440, h: 330, distance: 4.2, eye: 1.0, look: .88, label});
  }
  report.wim = await call(measure, 'wim');
  report.plainWoman = await call(measure, 'cinder');
  report.restHands = await call(handClearance, 'wim');
  report.groundGap = {wim: await call(groundGap, 'wim'), plainWoman: await call(groundGap, 'cinder'),
    auntieSolder: await call(groundGap, 'auntie-solder')};

  // Row 2: Wim alone, near: standing from three sides, and in mid-stride.
  y += 340;
  await call(text, ['Wim alone, near: standing, then in mid-stride (the game’s walk, on her own bones)'], 8, y + 14, 14);
  y += 22;
  await people(0, ['wim']);
  for (const [i, [label, angle]] of [['Front', 0], ['Side', Math.PI / 2], ['Back', Math.PI]].entries())
    await call(photograph, {x: i * 220, y, w: 220, h: 330, distance: 2.5, eye: .74, look: .52, angle, label});
  // One leg forward, one back. The game starts each person's step at her own place in the cast (Wim is third).
  const strideAt = 1.16 * .86 * ((((Math.PI / 2 - 2 * .93) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI);
  await call(pose, {wim: {action: 'walk', distance: strideAt}}, 0);
  for (const [i, [label, angle]] of [['Stride, side', Math.PI / 2], ['Stride, front', 0], ['Stride, three-quarter', -.7]].entries())
    await call(photograph, {x: 660 + i * 220, y, w: 220, h: 330, distance: 2.5, eye: .74, look: .52, angle, label});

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
    return {slidePerMetre: +(slide / Math.max(planted, 1e-6)).toFixed(3), hands: least,
      lowestFoot: +Math.min(...steps.flatMap(s => [s.L.y, s.R.y])).toFixed(4)};
  }
  report.walk = await walkCheck('wim', 'wim', 1.16, true);
  await people(0, ['plain-woman']);
  report.plainWalk = await walkCheck('plain-woman', 'cinder', 1.70, false);

  // Row 3: far, then the game's turn and talk.
  y += 340;
  await call(text, ['Far, walking beside the plain woman (12 m and 25 m), then the game’s turn and talk on her'], 8, y + 14, 14);
  y += 22;
  // Turned round to face open ground: a fence stands a few metres behind the stand.
  await people(Math.PI, ['wim', 'plain-woman']);
  await call(pose, {wim: {action: 'walk', distance: .3}, 'plain-woman': {action: 'walk', distance: .5}}, 0);
  await call(photograph, {x: 0, y, w: 330, h: 300, distance: 12, eye: 1.6, look: .8, angle: Math.PI + .4, fov: 30, dx: -.4, label: '12 m'});
  await call(photograph, {x: 330, y, w: 330, h: 300, distance: 25, eye: 2.2, look: .8, angles: [Math.PI + .4, Math.PI - .4, Math.PI, Math.PI + .9, Math.PI - .9], fov: 30, dx: -.4, label: '25 m'});
  await people(0, ['wim']);
  for (const [i, t] of [0, .5, 1].entries()) {
    await call(pose, {wim: {action: 'stand', yaw: Math.PI * (t - .5)}}, 0);
    for (let k = 0; k < 40; k++) await call(pose, {}, k * .02 + i);
    await call(photograph, {x: 660 + i * 165, y, w: 165, h: 300, distance: 2.3, eye: .8, look: .6, label: 'Turn ' + (i + 1)});
  }
  await people(0, ['wim'], 'wim', [.6, 2.6]);
  for (let k = 0; k < 30; k++) await call(pose, {}, k * .05);
  await call(photograph, {x: 1155, y, w: 165, h: 300, distance: 2.3, eye: .8, look: .6, angle: .2, label: 'Talk'});

  // Row 4: the two new movements, clips in her file.
  y += 310;
  await call(text, ['Her new movements, kept in her file as clips: led by the hand (her hand in an adult’s at her right), and points'], 8, y + 14, 14);
  y += 22;
  report.clips = await call(loadClips);
  report.ledHand = [];
  for (const [i, t] of [0, .25, .5].entries()) {
    report.ledHand.push(await call(playClip, 'led-by-hand', t));
    await call(photograph, {on: 'clip', x: i * 220, y, w: 220, h: 300, distance: 2.5, eye: .8, look: .58,
      angle: i === 1 ? -.6 : .6, label: 'Led by the hand ' + (i + 1)});
  }
  for (const [i, [t, angle]] of [[.3, .8], [.5, Math.PI / 2], [.9, -.9]].entries()) {
    await call(playClip, 'point', t);
    await call(photograph, {on: 'clip', x: 660 + i * 220, y, w: 220, h: 300, distance: 2.5, eye: .8, look: .58,
      angle, label: 'Points ' + (i + 1)});
  }

  // Row 5: the numbers.
  y += 312;
  const m = report.wim, p = report.plainWoman, walk = report.walk;
  const mark = ok => ok ? '' : '   (off the table)';
  await call(text, ['Measured in the running game, against the six-year-old’s row of the table'], 10, y + 16, 16, '#fff', true);
  await call(text, [
    `Height: ${m.height} m (table ${TABLE.height} m)${mark(Math.abs(m.height - TABLE.height) < .02)}`,
    `Heads tall: ${m.headsTall} (table ${TABLE.headsTall}); her head ${m.head} m from crown to chin, the plain woman’s ${p.head} m${mark(Math.abs(m.headsTall - TABLE.headsTall) < .15)}`,
    `Legs, ground to crotch, as a share of her height: ${m.legs} (table ${TABLE.legs})${mark(Math.abs(m.legs - TABLE.legs) < .012)}`,
    `Shoulders, across the upper arms: ${m.shoulderWidth} m, ${m.shouldersInHeads} heads (table: no more than ${TABLE.shouldersInHeads})${mark(m.shouldersInHeads <= TABLE.shouldersInHeads)}`,
    `The plain woman: ${p.height} m, ${p.headsTall} heads tall, legs ${p.legs}, shoulders ${p.shouldersInHeads} heads`,
  ], 10, y + 44, 15);
  await call(text, [
    `Walk: a planted foot slides ${Math.round(walk.slidePerMetre * 100)} cm for each metre walked`,
    `   (the plain woman, same walk: ${Math.round(report.plainWalk.slidePerMetre * 100)} cm)`,
    `Feet: the lower foot is on the ground all through the walk (${walk.lowestFoot} m)`,
    `Hands clear of trunk and thighs: standing ${Math.min(report.restHands.L, report.restHands.R)} m, walking ${Math.min(walk.hands.L, walk.hands.R)} m`,
    `Led by the hand: her wrist ${report.ledHand[0].handHeight} m up, ${report.ledHand[0].handOut} m out`,
    `   (a 1.70 m woman\u2019s hanging wrist: ${p.handHeight} m)`,
  ], 670, y + 44, 15);
  const jpg = await call(sheet);
  const path = join(context.outputDir, 'wim.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'wim-measures.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('wim: ' + JSON.stringify(report));
}
