// NIGHTS-THINGS: the men on the girders (docs/board/cards/NIGHTS-THINGS.md, the design settled on 6 December 2026). Fixed
// samples in the harness's memory-only player, each drawn by the game's own scene (src/world/girder-men-look.js and the
// crust in src/world/gas-load-view.js):
//   Night 1: the Girder Bridge as the man above the next stretch winds up, then in a warning second with the man above
//            that stretch throwing, and the same frame without the men;
//   Day 3:   the bridge fought (the toll refused): a sack leaving a man's hand over the planks, the sack over Bess with its
//            shadow on her tank (with and without the men), the sack halfway through its flight as seen from the car
//            behind her, the burst on her tank, and the first hole in her tank open, under the ash crust, and the crust
//            crumbling;
//   the frame time on Performance on the bridge with the men drawn and with them hidden, on both days.
// GIRDER-SACK-READABLE (8 December 2026) adds, from the chase camera behind the car: on Night 1, 19 m and 36 m short of
// the man throwing, the sack and its trail in flight and the puff, counted where they can be seen (the rear-view mirror is
// drawn over the picture), with the burst's place on screen against the mirror's frame (and where the old burst, 0.9 m
// above the chord tops, would be); on Day 3, from the car 16 m behind Bess at a quarter, a half and three quarters of the
// flight, the sack and its trail, and the sack alone at its old size without the trail, for the before and after.
// Nothing here changes a job's rules: each sample sets the job's state and draws it.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, createNight1, enterNight1, NIGHT_1_SITES} from '../../src/world/jobs/night-1.js';
import {createJob} from '../../src/world/jobs/job-engine.js';
import {GIRDER_MEN} from '../../src/world/girder-men-look.js';
import {drawnPixels} from './night-1-look.mjs';
import {advanceNight2Dialogue as advanceDialogue, pageSource as story} from './story-night-2.mjs';

const js = (fn, ...args) => {
  const source = `(${fn.toString()})(...${JSON.stringify(args)})`;
  new Function(source);
  return source;
};
const call = (context, fn, ...args) => context.evaluate(js(fn, ...args));

// ---- Page functions (run in the browser) ----

// Hide or show the men on the girders in every drawing of the scene until shown again (the same frame without them).
function hideMen(hidden) {
  const {renderer, scene} = window.__render;
  if (hidden && !renderer.__girderMenRender) {
    const original = renderer.render;
    renderer.__girderMenRender = original;
    renderer.render = function (current, camera) {
      const men = current === scene ? scene.getObjectByName('Men on the girders') : null;
      const was = men?.visible;
      if (men) men.visible = false;
      try { return original.call(this, current, camera); } finally { if (men) men.visible = was; }
    };
  } else if (!hidden && renderer.__girderMenRender) {
    renderer.render = renderer.__girderMenRender;
    delete renderer.__girderMenRender;
  }
  window.__render.renderFrame();
  return hidden;
}

// How many pixels of the picture the named things change together (drawn with them and without them), how many change
// strongly (by more than 90 in the sum of red, green and blue), and the box they lie in, in drawing pixels from the top
// left. Only the chase camera's own pass hides them, so whatever the rear-view mirror covers is not counted. Only pixels
// within `margin` of where the given world points fall on screen are looked at, and only those the same in two drawings
// with the things shown: moving flames, dust and figures elsewhere in the picture do not count.
function seenPixels(names, points, margin = 40) {
  const {renderer, scene, camera: chaseCamera} = window.__render;
  const nodes = names.map(name => scene.getObjectByName(name));
  if (nodes.some(node => !node)) throw Error('Not all of ' + names.join(', ') + ' are in the scene');
  const gl = renderer.getContext(), width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
  const grab = () => {
    window.__render.renderFrame({presentationSeconds: 12.7});
    const data = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return data;
  };
  const shown = grab(), again = grab(), original = renderer.render;
  renderer.render = function (current, camera) {
    if (current !== scene || camera !== chaseCamera) return original.call(this, current, camera);
    const was = nodes.map(node => node.visible);
    nodes.forEach(node => { node.visible = false; });
    try { return original.call(this, current, camera); } finally { nodes.forEach((node, i) => { node.visible = was[i]; }); }
  };
  let hidden;
  try { hidden = grab(); } finally { renderer.render = original; }
  const apart = (a, b, i) => Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  const look = points.map(point => new chaseCamera.position.constructor(point.x, point.y, point.z).project(chaseCamera))
    .filter(at => at.z < 1).map(at => ({x: (at.x + 1) / 2 * width, y: (1 - at.y) / 2 * height}));
  if (!look.length) throw Error('None of ' + names.join(', ') + ' is in front of the camera');
  const area = {left: Math.max(0, Math.min(...look.map(at => at.x)) - margin), right: Math.min(width - 1, Math.max(...look.map(at => at.x)) + margin),
    top: Math.max(0, Math.min(...look.map(at => at.y)) - margin), bottom: Math.min(height - 1, Math.max(...look.map(at => at.y)) + margin)};
  let count = 0, strong = 0, noise = 0, box = null;
  for (let i = 0, p = 0; i < shown.length; i += 4, p++) {
    const px = p % width, py = height - 1 - Math.floor(p / width);
    if (px < area.left || px > area.right || py < area.top || py > area.bottom) continue;
    if (apart(shown, again, i) > 12) { noise++; continue; }
    const d = apart(shown, hidden, i);
    if (d <= 30) continue;
    count++;
    if (d > 90) strong++;
    box = box ? {left: Math.min(box.left, px), right: Math.max(box.right, px), top: Math.min(box.top, py), bottom: Math.max(box.bottom, py)}
      : {left: px, right: px, top: py, bottom: py};
  }
  // `noise` is the moving pixels left out; `least` below asks for the count alone.
  return {visible: nodes.every(node => node.visible), count, strong, noise: 0, moving: noise, box, area, pixels: width * height};
}

// Where a point in the world lies on the screen (in page pixels), and the rear-view mirror's frame there.
function onScreen(point) {
  const {renderer, camera} = window.__render;
  const at = new camera.position.constructor(point.x, point.y, point.z).project(camera);
  const canvas = renderer.domElement.getBoundingClientRect(), frame = document.querySelector('.rear-view-frame');
  const mirror = frame && frame.offsetParent !== null ? frame.getBoundingClientRect() : null;
  return {x: canvas.left + (at.x + 1) / 2 * canvas.width, y: canvas.top + (1 - at.y) / 2 * canvas.height, ahead: at.z < 1,
    mirror: mirror?.width > 0 ? {left: mirror.left, right: mirror.right, top: mirror.top, bottom: mirror.bottom} : null};
}
const behindMirror = point => !!point.mirror && point.x >= point.mirror.left && point.x <= point.mirror.right &&
  point.y >= point.mirror.top && point.y <= point.mirror.bottom;

// Day 3's before: the sack at its old size (1.35) and in its old pale cloth (0x9b9383), without its trail, against the
// same picture; then as it is drawn now.
function oldSack(scale, cloth) {
  const scene = window.__render.scene, sack = scene.getObjectByName('Girder ash sack');
  const trail = scene.getObjectByName('Girder ash sack trail'), meshes = [];
  sack.traverse(node => { if (node.isMesh) meshes.push(node); });
  const now = {scale: sack.scale.x, cloth: meshes[0].material.color.getHex()};
  sack.scale.setScalar(scale); trail.visible = false;
  meshes.forEach(mesh => mesh.material.color.setHex(cloth));
  window.__render.renderFrame();
  return now;
}
function newSack(now) {
  const scene = window.__render.scene, sack = scene.getObjectByName('Girder ash sack');
  sack.scale.setScalar(now.scale);
  sack.traverse(node => { if (node.isMesh) node.material.color.setHex(now.cloth); });
  scene.getObjectByName('Girder ash sack trail').visible = true;
  window.__render.renderFrame();
  return true;
}
// The posed bridge of Day 3 still shows the caption the road from the well opened with, which in play has long gone by
// the bridge: it is hidden for the driver's-seat pictures so that they show what lies behind it.
function staleCaption(hidden) {
  let style = document.getElementById('girder-stale-caption');
  if (hidden && !style) {
    style = document.createElement('style'); style.id = 'girder-stale-caption';
    style.textContent = '#race-callout { visibility: hidden !important }';
    document.head.append(style);
  } else if (!hidden) style?.remove();
  return hidden;
}

// The bodies of the men are loaded and drawn (never the fallback boxes).
function menReady(least) {
  window.__render.renderFrame();
  const bodies = window.__render.scene.getObjectByName('Men on the girders, bodies');
  if (bodies?.userData.loadError) throw Error(bodies.userData.loadError);
  return !!bodies && bodies.children.filter(node => node.visible &&
    String(node.userData.fightActor ?? '').startsWith('girder-man-')).length >= least;
}

// What the scene drew for the men this frame, without the functions it carries.
function menFrame() {
  const frame = window.__render.scene.getObjectByName('Men on the girders')?.userData.frame;
  if (!frame) return null;
  const {kind, thrower, held, sack, burst, ashLands, men} = frame;
  return {kind, thrower, held, sack, burst, ashLands, trail: frame.trail?.map(({x, y, z, age}) => ({x, y, z, age})) ?? null,
    shadow: frame.shadow && {x: frame.shadow.x, z: frame.shadow.z, height: frame.shadow.height, on: frame.shadow.on},
    men: men.map(({id, x, y, z, side, local, along, clip, yaw}) => ({id, x, y, z, side, local, along, clip, yaw}))};
}

// Draw frames until the view and its art have settled.
async function settle(frames) {
  for (let i = 0; i < frames; i++) {
    window.__render.renderFrame({presentationSeconds: 12 + i / 60});
    await new Promise(requestAnimationFrame);
  }
  window.__qaApp.onFrame?.(window.__qaApp.duel.state);
  window.__render.renderFrame();
  return true;
}

// Night 1: put the bridge's specimen world in place, the car at the specimen's place and the camera where asked.
function poseNight1(world, inspection) {
  const app = window.__qaApp, s = app.duel.state;
  Object.assign(s.arena.worldJob, world);
  Object.assign(s, {onFoot: false, paused: false, status: 'racing', stageTimeSec: 12, opponents: [], opponentCount: 0});
  s.arena.participants = s.arena.participants.filter(p => p.id === 'player');
  delete s.arena.worldJob.riderFight;
  const car = world.specimenCar, near = app.duel.course.nearest(car.x, car.z);
  Object.assign(s, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral, speedMph: 0});
  app.inspectionCamera = inspection;
  // The chase camera follows the car, which faces the way it is given (`specimenCar.heading`), not the road's own way.
  if (!inspection) {
    app.cameraMode = 'chase';
    s.headingError = Number.isFinite(car.heading) ? car.heading - app.duel.course.at(near.s).heading : 0;
  }
  app.onFrame?.(s);
  document.querySelector('[data-world-map-close]')?.click();
  window.__render.renderFrame();
  return true;
}

// Day 3: Bess at `metres` along her road on the bridge, the car 16 m behind her, and the rules' state of a sack counted at
// `sackMetres`, `since` seconds ago. `falling` says whether ash is still falling on her; `later` adds seconds to the clock
// (for the crust after the ash stops). The camera is `inspection`, or the chase camera behind the car when null.
function poseDay3({metres, sackMetres, since, holes = 1, falling = true, later = 0, inspection = null}) {
  const app = window.__qaApp, duel = app.duel, state = duel.state, world = state.arena.worldJob;
  const job = world.job, step = job.steps[job.stepIndex];
  if (step.id !== 'road-bridge' || !step.ashOnBridge) throw Error('Expected the fought bridge of Day 3, found ' + step.id);
  const points = step.path.map(place => place.position);
  const along = wanted => {
    let left = Math.max(0, wanted);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], length = Math.hypot(b.x - a.x, b.z - a.z);
      if (left <= length || i === points.length - 1) {
        const t = length ? Math.min(1, left / length) : 0;
        return {x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, heading: Math.atan2(b.x - a.x, b.z - a.z), index: i};
      }
      left -= length;
    }
    return {...points.at(-1), heading: 0, index: points.length - 1};
  };
  // The planks' height along her road on the bridge, from the men's own places on the chords (5.675 m above the planks):
  // a straight line through the four, in case the deck is not level.
  const men = window.__render.scene.getObjectByName('Men on the girders')?.userData.frame?.men;
  if (!men?.length) throw Error('The men on the girders are not drawn on the bridge of Day 3');
  const meanAlong = men.reduce((sum, man) => sum + man.along, 0) / men.length;
  const meanY = men.reduce((sum, man) => sum + man.y, 0) / men.length;
  const spread = men.reduce((sum, man) => sum + (man.along - meanAlong) ** 2, 0);
  const slope = spread ? men.reduce((sum, man) => sum + (man.along - meanAlong) * (man.y - meanY), 0) / spread : 0;
  const deckAt = metresOn => meanY + slope * (metresOn - meanAlong) - 5.675;
  const truck = world.actors.find(actor => actor.id === step.actorId);
  if (!truck) throw Error('Bess is missing from the bridge');
  const here = along(metres), deck = deckAt(metres);
  Object.assign(truck, {position: {x: here.x, y: deck, z: here.z}, heading: here.heading, hasFloorHeight: true,
    pathIndex: here.index, pathProgress: here.index / (points.length - 1), speed: step.speed});
  const started = 40;
  job.stepState = {...job.stepState, gas: 90, holes, gasLoaded: true, roadMetres: metres,
    roadSeconds: started + since + later, ashFalling: falling, sack: {seconds: started, metres: sackMetres}};
  const back = along(metres - 16), car = duel.course.nearest(back.x, back.z), floor = deckAt(metres - 16);
  Object.assign(state, {onFoot: false, paused: false, status: 'racing', s: car.s, prevS: car.s, lateral: car.lateral,
    prevLateral: car.lateral, speedMph: 0, headingError: back.heading - duel.course.at(car.s).heading,
    groundHeight: floor, prevGroundHeight: floor, airHeight: 0});
  app.inspectionCamera = inspection;
  if (!inspection) app.cameraMode = 'chase';
  app.onFrame?.(state);
  document.querySelector('[data-world-map-close]')?.click();
  window.__render.renderFrame();
  return {deck, heading: here.heading};
}

// A point in Big Bess's drawn rig's own metres (x across, y up, z forward), in the world.
function bessPoint(x, y, z) {
  const rig = window.__render.scene.getObjectByName('Big Bess moving rig');
  if (!rig?.visible) throw Error('Big Bess is not drawn');
  const h = rig.rotation.y, c = Math.cos(h), s = Math.sin(h);
  return [rig.position.x + x * c + z * s, rig.position.y + y, rig.position.z - x * s + z * c];
}

// What the tank's first hole shows: the crust and the hole's spray.
function holeSeen() {
  const scene = window.__render.scene, crust = scene.getObjectByName('Ash crust on a tank hole');
  const leaks = scene.getObjectByName('Tank holes and spray'), rig = scene.getObjectByName('Big Bess moving rig');
  const spray = crust?.parent?.userData.spray;
  return {crust: !!crust?.visible, spray: !!spray?.visible, holeShown: !!crust?.parent?.visible, leaksShown: !!leaks?.visible,
    withBess: !!leaks && !!rig && Math.abs(leaks.position.y - rig.position.y) < .01 &&
      Math.hypot(leaks.position.x - rig.position.x, leaks.position.z - rig.position.z) < .01};
}

// The whole cost of drawing one frame: 120 frames each drawn and finished one at a time.
async function frameCost() {
  const render = window.__render, renderer = render.renderer, gl = renderer.getContext();
  const whole = [];
  for (let i = 0; i < 120; i++) {
    const t0 = performance.now(); render.renderFrame(); gl.finish(); whole.push(performance.now() - t0);
    await new Promise(done => setTimeout(done, 5));
  }
  const sorted = [...whole].sort((a, b) => a - b), at = k => +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * k))].toFixed(2);
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return {mean: +(whole.reduce((sum, value) => sum + value, 0) / whole.length).toFixed(2), p50: at(.5), p95: at(.95), max: at(1),
    calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    chip: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null, size: [renderer.domElement.width, renderer.domElement.height]};
}

// The memory-only Day 3 player of tools/scenarios/story-day-3.mjs.
function prepareDay3() {
  if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only storage is required.');
  const app = window.__qaApp;
  if (!app.addPlayer('Girder men QA ' + app.players.players.length).ok) throw Error('Could not create the test player.');
  const ledger = {version: 1, night: 3, seed: 37, stocks: {embers: 2, gas: 0}, words: {walkers: 'Friendly'},
    feud: 'Watching', roadWord: 1, marks: [], made: [], obligations: [], encounters: {}, extraHeatFrom: null, history: []};
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}, story: {version: 1, ledger}};
  if (!app._saveProfile() || !app.visitWasteland()) throw Error('The test player could not enter the yard.');
}
function roadReady(id) {
  const world = window.__qaApp?.duel.state.arena?.worldJob;
  const step = world?.job.steps[world.job.stepIndex];
  return step?.id === id && world.actors.find(row => row.id === step.actorId)?.position != null;
}
function atLastMarker() {
  const world = window.__qaApp.duel.state.arena.worldJob;
  const step = world.job.steps[world.job.stepIndex];
  const truck = world.actors.find(actor => actor.id === step.actorId);
  if (!truck?.position) throw Error('Bess is missing from the running road.');
  const point = step.path.at(-1).position;
  Object.assign(truck, {position: {...point}, pathIndex: step.path.length - 1, pathProgress: 1, reachedEnd: true, atDestination: true});
}
function showMap() {
  const map = document.querySelector('.world-hud-map:not([hidden])');
  return !!map && map.textContent.includes('The Girder Bridge');
}
function closeMap() {
  const map = document.querySelector('.world-hud-map:not([hidden])');
  const close = map?.querySelector('[data-world-map-close]');
  if (close) close.click();
  else document.dispatchEvent(new KeyboardEvent('keydown', {code: 'Escape', bubbles: true}));
}
function hidePanels() {
  const app = window.__qaApp;
  app.stop();
  const style = document.createElement('style');
  style.textContent = '.qa-temporary-saves, body > details { display: none !important }';
  document.head.append(style);
  return true;
}

// ---- The run ----

// DIAG (temporary): how much two consecutive renders of one frame differ, run before any other measurement.
function diagPairs() {
  const {renderer, camera} = window.__render;
  const gl = renderer.getContext(), width = gl.drawingBufferWidth, height = gl.drawingBufferHeight;
  const grab = () => { window.__render.renderFrame({presentationSeconds: 12.7}); const d = new Uint8Array(width * height * 4); gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, d); return d; };
  const grabs = [], times = [];
  for (let k = 0; k < 5; k++) { const began = performance.now(); grabs.push(grab()); times.push(Math.round(performance.now() - began)); if (times[k] > 20000) break; }
  const out = [];
  for (let k = 1; k < grabs.length; k++) {
    const a = grabs[k - 1], b = grabs[k]; let n = 0, box = null;
    for (let i = 0, p = 0; i < a.length; i += 4, p++) {
      if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) {
        n++; const px = p % width, py = height - 1 - Math.floor(p / width);
        box = box ? [Math.min(box[0], px), Math.min(box[1], py), Math.max(box[2], px), Math.max(box[3], py)] : [px, py, px, py];
      }
    }
    out.push({n, box});
  }
  return {out, times, cam: [camera.position.x, camera.position.y, camera.position.z]};
}

const least = (seen, pixels, what) => {
  if (!seen.visible || seen.count - seen.noise < pixels)
    throw Error(`${what} changes ${seen.count} pixels of the picture (${seen.noise} by chance); at least ${pixels} are needed; moving ${seen.moving}, strong ${seen.strong}, box ${JSON.stringify(seen.box)}, area ${JSON.stringify(seen.area)}`);
};

function bridgeSpecimen(elapsed) {
  const definition = night1Job(29), job = createJob(definition);
  const car = {...NIGHT_1_SITES.bridge.position, heading: -.7};
  const world = {definition, job, night1: createNight1(definition), specimenCar: car};
  job.stepIndex = job.steps.findIndex(step => step.id === 'cross-bridge');
  enterNight1(world, car);
  job.stepState = {...job.stepState, bridgeAsh: {started: true, elapsed}};
  return {world, plan: job.steps[job.stepIndex].bridgeAsh, car};
}

async function nightOne(context, snapshots) {
  const oven = NIGHT_1_SITES.oven.position;
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices&harness=story-talk');
  await context.waitFor('!!window.__qaApp?.visualReady && !!window.__render', 'memory-only menu', 90000);
  // The same start as tools/scenarios/night-1-look.mjs: the yard, then Night 1 begun at Dot's oven.
  const definition = night1Job(29);
  const first = definition.steps.find(step => step.id === 'dot-oven');
  definition.steps = [{...first, carStart: {x: oven.x + 12, z: oven.z - 10, heading: 0},
    footStart: {x: oven.x, z: oven.z - 4.7, heading: 0}}, ...definition.steps.filter(step => step !== first)];
  await call(context, () => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
    const app = window.__qaApp;
    app.profile = {...app.profile, wasteland: {...app.profile.wasteland, version: 1, discoveredGate: true}};
    app._saveProfile();
    document.querySelector('#wasteland-visit').click();
  });
  await context.waitFor('window.__qaApp.isYardHomeActive() && window.__qaApp.visualReady', 'the yard arrival', 60000);
  await call(context, definition => {
    if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: definition}))
      throw Error('Night 1 did not start');
  }, definition);
  await context.waitFor('window.__qaApp.visualReady && !!window.__render.scene.getObjectByName("Carry it in")', 'the Night 1 scene', 90000);
  await call(context, hidePanels);
  await context.evaluate("window.__qaApp.setGraphicsQuality('high')");
  await context.waitFor('window.__qaApp.visualReady', 'High drawing ready', 90000);

  // A driver's eye (2.6 m above the deck) on the road 14 m short of the stretch, looking up between the stretch and the man
  // above it; the car stands 12 m behind the eye, out of the picture, as in night-1-look's deck pictures.
  const night1Shot = async (name, elapsed, stretch, check) => {
    const {world, plan, car} = bridgeSpecimen(elapsed);
    const gap = plan.gaps[stretch], back = gap.halfLength + 14, eye = {x: gap.x - plan.tx * back, z: gap.z - plan.tz * back};
    world.specimenCar = {x: eye.x - plan.tx * 12, z: eye.z - plan.tz * 12};
    await call(context, poseNight1, world, {position: [eye.x, car.y + 2.6, eye.z], target: [gap.x, car.y + 3, gap.z]});
    await context.waitFor(js(menReady, 3), 'the bodies of the three men on Night 1', 90000);
    const placed = await call(context, menFrame), man = placed.men[placed.held >= 0 ? placed.held : placed.thrower];
    await call(context, poseNight1, world, {position: [eye.x, car.y + 2.6, eye.z],
      target: [(gap.x + man.x) / 2, (car.y + 1.2 + man.y + 1.1) / 2, (gap.z + man.z) / 2]});
    await call(context, settle, 45);
    await context.waitFor(`window.__qaApp.visualReady && document.querySelector('#view3d')?.dataset.warmupStatus === 'ready'`, name + ' drawn', 90000);
    const frame = await call(context, menFrame);
    if (frame?.kind !== 'night-1' || frame.men.length !== 3) throw Error(name + ': ' + JSON.stringify(frame));
    check(frame);
    // At night the men stand dark against the sky, so fewer pixels are asked of them than by day.
    const men = await call(context, drawnPixels, 'Men on the girders');
    least(men, 150, name + ': the men on the girders');
    const shot = {name, elapsed, frame, men};
    if (frame.sack) { shot.sack = await call(context, drawnPixels, 'Girder ash sack'); least(shot.sack, 12, name + ': the sack'); }
    await context.screenshot(name);
    snapshots.push(shot);
    return {world, plan, gap, car};
  };
  // The man above the second stretch winds up 0.3 s before its warning second starts, holding his sack.
  await night1Shot('night-1-wind-up', 1.7, 1, frame => {
    if (frame.held !== 1 || !(Math.abs(frame.men[1].clip - (GIRDER_MEN.release - .3)) < 1e-6))
      throw Error('night-1-wind-up: the man above the second stretch is not winding up: ' + JSON.stringify(frame));
  });
  // 0.12 s into the second stretch's warning second: the sack has left his hand and flies in over the road.
  await night1Shot('night-1-thrower', 2.12, 1, frame => {
    if (frame.thrower !== 1 || !frame.sack || !(Math.abs(frame.men[1].clip - (GIRDER_MEN.release + .12)) < 1e-6))
      throw Error('night-1-thrower: the man above the second stretch is not throwing: ' + JSON.stringify(frame));
  });
  await call(context, hideMen, true);
  await context.screenshot('night-1-thrower-without-men');
  await call(context, hideMen, false);

  // GIRDER-SACK-READABLE: from the chase camera, the car 19 m and 36 m short of the man above the second stretch, in its
  // warning second: the sack and its trail halfway through the flight, and the puff 0.12 s after the burst.
  for (const short of [19, 36]) for (const [what, into] of [['flight', GIRDER_MEN.night1Flight / 2], ['puff', GIRDER_MEN.night1Flight + .12]]) {
    const name = `night-1-chase-${short}m-${what}`, {world, plan} = bridgeSpecimen(2 + into), gap = plan.gaps[1];
    world.specimenCar = {x: gap.x - plan.tx * short, z: gap.z - plan.tz * short, heading: Math.atan2(plan.tx, plan.tz)};
    await call(context, poseNight1, world, null);
    await call(context, settle, 45);
    await context.waitFor(`window.__qaApp.visualReady && document.querySelector('#view3d')?.dataset.warmupStatus === 'ready'`, name + ' drawn', 90000);
    await call(context, poseNight1, world, null);
    const frame = await call(context, menFrame), shot = {name, short, into, frame};
    if (frame?.thrower !== 1 || (what === 'flight' ? !frame.sack || !frame.trail : !frame.burst))
      throw Error(name + ': ' + JSON.stringify(frame));
    if (what === 'flight') {
      shot.seen = await call(context, seenPixels, ['Girder ash sack', 'Girder ash sack trail'], [frame.sack, ...frame.trail]);
      least(shot.seen, short < 30 ? 400 : 200, name + ': the sack and its trail in the open');
    } else {
      shot.seen = await call(context, seenPixels, ['Girder ash sack puff'], [frame.burst], 150);
      shot.burst = await call(context, onScreen, frame.burst);
      // The old burst stood 0.9 m above the chord tops, 2.1 m above this one, in the same place across and along.
      shot.oldBurst = await call(context, onScreen, {...frame.burst, y: frame.burst.y + .9 - GIRDER_MEN.night1Rise});
      if (!shot.burst.mirror || !shot.burst.ahead) throw Error(name + ': the mirror or the burst is not on screen: ' + JSON.stringify(shot.burst));
      if (behindMirror(shot.burst)) throw Error(name + ': the burst lies behind the rear-view mirror: ' + JSON.stringify(shot.burst));
      least(shot.seen, short < 30 ? 1500 : 600, name + ': the puff in the open');
    }
    await context.screenshot(name);
    snapshots.push(shot);
  }

  assertQuality(await context.evaluate("window.__qaApp.setGraphicsQuality('performance')"));
  await context.waitFor('window.__qaApp.visualReady', 'Performance drawing ready', 90000);
  await call(context, settle, 30);
  const drawn = await call(context, frameCost);
  await call(context, hideMen, true);
  const hidden = await call(context, frameCost);
  await call(context, hideMen, false);
  snapshots.push({name: 'night-1-frame-time', quality: 'performance', withMen: drawn, withoutMen: hidden});
}

function assertQuality(quality) {
  if (quality !== 'performance') throw Error('Expected Performance drawing, got ' + quality);
}

async function dayThree(context, snapshots) {
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,story-day-3,crew-gear,warlord-cards&harness=story-day-3');
  await context.waitFor(story('ready'), 'memory-only chapter controls', 90000);
  const waitStep = (id, phase) => context.waitFor(story('step', id, phase), id, 90000);
  const advance = (id, n) => advanceDialogue(context, id, 'lines', n);
  // The road of tools/scenarios/story-day-3.mjs to the bridge, and the toll refused.
  await call(context, prepareDay3);
  await context.waitFor('window.__qaApp?.isYardHomeActive()', 'Scrapdome yard', 90000);
  await context.waitFor(story('control', 'story-day-3'), 'Day 3 next up', 90000);
  await context.evaluate(story('control', 'story-day-3', true));
  await waitStep('forge', 'lines');
  await advance('forge', 4);
  await waitStep('forge', 'options');
  await context.waitFor(js(showMap), 'the ways on the map', 90000);
  await call(context, closeMap);
  await context.evaluate(story('choose', 'The Girder Bridge'));
  await context.waitFor(js(roadReady, 'road-well'), 'Bess on the road from the well', 90000);
  await call(context, atLastMarker);
  await waitStep('meet-bridge', 'lines');
  await advance('meet-bridge', 3);
  await waitStep('meet-bridge', 'options');
  await context.evaluate(story('choose', 'Refuse the toll, and fight to get Bess across the bridge.'));
  await context.waitFor(js(roadReady, 'road-bridge'), 'Bess at the fought bridge', 90000);
  await call(context, hidePanels);
  await context.evaluate("window.__qaApp.setGraphicsQuality('high')");
  await context.waitFor('window.__qaApp.visualReady', 'High drawing ready', 90000);
  await context.waitFor(`(() => { window.__render.renderFrame(); return !!window.__render.scene.getObjectByName('Men on the girders')?.userData.frame; })()`,
    'the men on the bridge of Day 3', 90000);

  // The man nearest 600 m along her road throws; the sack is counted so that it lands beside him, 2 m short of his place.
  const men = (await call(context, menFrame)).men;
  if (men.length !== 4 || men.some(man => !Number.isFinite(man.along))) throw Error('Day 3 needs four men placed along her road: ' + JSON.stringify(men));
  const man = men.reduce((best, item) => Math.abs(item.along - 600) < Math.abs(best.along - 600) ? item : best);
  const speed = 30 / 3.6, guess = 2, sackMetres = man.along - 2 - speed * (GIRDER_MEN.release + guess);
  const pose = values => call(context, poseDay3, {sackMetres, ...values});
  // First, the throw's own length, read from the drawing: the sack is counted and his arm is going back.
  await pose({metres: sackMetres, since: 0});
  const counted = await call(context, menFrame);
  if (counted.thrower !== men.indexOf(man) || !(counted.ashLands > GIRDER_MEN.release))
    throw Error('The man nearest her landing did not take the sack: ' + JSON.stringify({man, counted}));
  const flight = counted.ashLands - GIRDER_MEN.release, lands = counted.ashLands;
  const at = since => ({metres: sackMetres + speed * since, since});
  await context.waitFor(js(menReady, 4), 'the bodies of the four men on Day 3', 90000);

  // A camera above and behind her, on the side away from the thrower, looking between his place and her tank.
  const high = async since => {
    await pose(at(since));
    return call(context, (man, flightSide) => {
      const rig = window.__render.scene.getObjectByName('Big Bess moving rig');
      const h = rig.rotation.y, dx = man.x - rig.position.x, dz = man.z - rig.position.z;
      const side = Math.sign(dx * Math.cos(h) - dz * Math.sin(h)) || flightSide;
      const point = (x, y, z) => [rig.position.x + x * Math.cos(h) + z * Math.sin(h), rig.position.y + y, rig.position.z - x * Math.sin(h) + z * Math.cos(h)];
      const tank = point(0, 3, -1.7);
      return {position: point(-side * 6, 7.5, -17), target: [tank[0] * .65 + man.x * .35, tank[1] * .65 + (man.y + 1) * .35, tank[2] * .65 + man.z * .35]};
    }, man, 1);
  };
  const day3Shot = async (name, values, check) => {
    await pose(values);
    await call(context, settle, 45);
    await context.waitFor(`window.__qaApp.visualReady && document.querySelector('#view3d')?.dataset.warmupStatus === 'ready'`, name + ' drawn', 90000);
    await pose(values);
    const frame = await call(context, menFrame), hole = await call(context, holeSeen);
    const shot = {name, since: values.since, flight, frame, hole};
    await check(frame, hole, shot);
    await context.screenshot(name);
    snapshots.push(shot);
    return shot;
  };

  // The sack has just left his hand, over the planks: its shadow is wide and faint there.
  const thrown = GIRDER_MEN.release + flight * .3;
  await day3Shot('day-3-sack-thrown', {...at(thrown), inspection: await high(thrown)}, async (frame, _hole, shot) => {
    if (!frame.sack || frame.shadow?.on !== 'deck') throw Error('day-3-sack-thrown: ' + JSON.stringify(frame));
    shot.sackPixels = await call(context, drawnPixels, 'Girder ash sack');
    least(shot.sackPixels, 12, 'day-3-sack-thrown: the sack');
  });
  // The sack over Bess: its shadow lies on her tank, smaller and darker than on the planks. The sack comes in from the
  // chord 7.8 m out, so it is over her tank only in the last part of its flight.
  const over = GIRDER_MEN.release + flight * .9;
  const overCamera = await high(over);
  await day3Shot('day-3-sack-over-bess', {...at(over), inspection: overCamera}, async (frame, _hole, shot) => {
    if (!frame.sack || frame.shadow?.on !== 'tank') throw Error('day-3-sack-over-bess: the shadow is not on her tank: ' + JSON.stringify(frame));
    shot.sackPixels = await call(context, drawnPixels, 'Girder ash sack');
    shot.shadowPixels = await call(context, drawnPixels, 'Girder sack shadow');
    shot.menPixels = await call(context, drawnPixels, 'Men on the girders');
    least(shot.sackPixels, 12, 'day-3-sack-over-bess: the sack');
    least(shot.shadowPixels, 30, 'day-3-sack-over-bess: the shadow on her tank');
    least(shot.menPixels, 200, 'day-3-sack-over-bess: the men on the girders');
  });
  await call(context, hideMen, true);
  await context.screenshot('day-3-sack-over-bess-without-men');
  await call(context, hideMen, false);
  // Halfway through its flight, from the car 16 m behind her, as the driver sees it. What it shows is recorded, not judged.
  const seen = GIRDER_MEN.release + flight * .5;
  await day3Shot('day-3-halfway-driver-seat', at(seen), async (frame, _hole, shot) => {
    if (!frame.sack || !frame.shadow) throw Error('day-3-halfway-driver-seat: ' + JSON.stringify(frame));
    shot.sackPixels = await call(context, drawnPixels, 'Girder ash sack', null, true);
    shot.shadowPixels = await call(context, drawnPixels, 'Girder sack shadow', null, true);
  });
  // GIRDER-SACK-READABLE: from the car 16 m behind her, at a quarter, a half and three quarters of the flight, the sack and
  // its trail as drawn now, and the sack alone at its old size and in its old pale cloth without the trail, against the same
  // picture. On 8 December the old sack changed 113, 28 and 191 pixels and the new one with its trail 566, 833 and 1505;
  // the limits below are about half of what was measured then.
  await call(context, staleCaption, true);
  for (const share of [.25, .5, .75]) {
    const name = `day-3-driver-seat-${Math.round(share * 100)}`;
    await day3Shot(name, at(GIRDER_MEN.release + flight * share), async (frame, _hole, shot) => {
      if (!frame.sack || !frame.trail) throw Error(name + ': ' + JSON.stringify(frame));
      if (name === 'day-3-driver-seat-25') throw Error('DIAG ' + name + ' ' + JSON.stringify(await call(context, diagPairs)));
      shot.seen = await call(context, seenPixels, ['Girder ash sack', 'Girder ash sack trail'], [frame.sack, ...frame.trail]);
      const now = await call(context, oldSack, 1.35, 0x9b9383);
      try { shot.before = await call(context, seenPixels, ['Girder ash sack'], [frame.sack]); } finally { await call(context, newSack, now); }
      least(shot.seen, 300, name + ': the sack and its trail from the car');
      if (!(shot.seen.strong > shot.before.strong)) throw Error(name + ': the sack reads no better than before: ' + JSON.stringify(shot));
    });
  }
  await call(context, staleCaption, false);
  // The sack bursts on her tank in the lamp fight's puff.
  const burst = lands + .12;
  await day3Shot('day-3-sack-burst', {...at(burst), inspection: await high(burst)}, async (frame, _hole, shot) => {
    if (!frame.burst || frame.sack) throw Error('day-3-sack-burst: ' + JSON.stringify(frame));
    shot.puffPixels = await call(context, drawnPixels, 'Girder ash sack puff');
    least(shot.puffPixels, 200, 'day-3-sack-burst: the puff of ash on her tank');
  });

  // The first hole in her tank, close: open and spraying before the sack lands, under the crust after, then crumbling once
  // the ash stops (a second after, and a third of the way through).
  const close = async since => {
    await pose(at(since));
    return {position: await call(context, bessPoint, 4.8, 2.6, -2.7), target: await call(context, bessPoint, 1.42, 1.95, -1.1)};
  };
  const open = GIRDER_MEN.release + flight * .3;
  await day3Shot('day-3-hole-open', {...at(open), inspection: await close(open)}, async (_frame, hole) => {
    if (hole.crust || !hole.spray || !hole.holeShown || !hole.withBess) throw Error('day-3-hole-open: ' + JSON.stringify(hole));
  });
  const laid = lands + .6;
  await day3Shot('day-3-hole-crusted', {...at(laid), inspection: await close(laid)}, async (_frame, hole, shot) => {
    if (!hole.crust || hole.spray || !hole.withBess) throw Error('day-3-hole-crusted: ' + JSON.stringify(hole));
    shot.crustPixels = await call(context, drawnPixels, 'Ash crust on a tank hole');
    least(shot.crustPixels, 800, 'day-3-hole-crusted: the crust');
  });
  const stopped = {...at(laid), falling: false, later: 1.3};
  await day3Shot('day-3-hole-crumbling', {...stopped, inspection: await close(laid)}, async (_frame, hole) => {
    if (!hole.crust || hole.spray) throw Error('day-3-hole-crumbling: ' + JSON.stringify(hole));
  });

  // The frame time on Performance from the car behind her, with a sack over the bridge.
  assertQuality(await context.evaluate("window.__qaApp.setGraphicsQuality('performance')"));
  await context.waitFor('window.__qaApp.visualReady', 'Performance drawing ready', 90000);
  await pose(at(seen));
  await call(context, settle, 30);
  const drawn = await call(context, frameCost);
  await call(context, hideMen, true);
  const hidden = await call(context, frameCost);
  await call(context, hideMen, false);
  snapshots.push({name: 'day-3-frame-time', quality: 'performance', withMen: drawn, withoutMen: hidden});
}

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  const snapshots = [];
  try {
    await nightOne(context, snapshots);
    await dayThree(context, snapshots);
  } finally {
    await writeFile(join(context.outputDir, 'girder-men.json'), JSON.stringify(snapshots, null, 2));
  }
}
