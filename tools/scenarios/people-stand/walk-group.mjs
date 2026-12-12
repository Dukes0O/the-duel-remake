// A group walking, stopping and setting off, on the camera stand (PEOPLE-WALK-NATURAL): PEOPLE_STAND=walk-group
// PEOPLE_STAND_TRIAL=walk-group. Three Walkers stand side by side, as Day 4's town raid brings three in (the
// `lastWalkersArrive` request), are told to walk on one frame, walk 7 m, stop, stand, and are told to walk 4 m more.
// They are moved by the game itself (the world job's own frame, `__qaApp.advance`, a twentieth of a second at a time)
// and drawn by the game's view a frame for each, so the walk, the stop and the start are the game's own.
// The sheet shows them setting off, walking and stopping (a frame every 0.1 s from the first stop to 0.6 s),
// three-quarter from ahead. The report has, for every frame, each person's place, the height of each foot and of the
// hips, so the steps, their length and the hips' drop can be measured.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {scablandsSurfaceHeightAt} from '../../../src/world/scablands-ground.js';
import {pageFunctions as yard} from '../../yard-page.mjs';
import {familyPage as page} from './families.mjs';

const W = 528, H = 520;
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
// The three, across the way they walk (metres to their left and right) and along it, as a group stands.
const GROUP = [['walker-2', -1.25, .2], ['walker-4', 0, -.35], ['walker-5', 1.3, .1]];

// Runs the group for `seconds`, a twentieth of a second of game a frame, each frame drawn at least 52 ms of real time
// after the last (the view counts at most a twentieth of a second a frame). `shots` are taken on the frames they ask
// for: `at` seconds after the run began, `after` seconds after the first of the group stopped (`event: 'stop'`), or
// when the first of them is `left` metres from where the walk ends (`event: 'near'`).
// Returns, for every frame, each person's place, action and foot heights above the ground under them.
async function run(seconds, shots) {
  const q = window.familyStand, app = q.app, api = q.api, scene = api.scene, people = q.w.storyPeople;
  const group = scene.getObjectByName('Wasteland story people'), feet = {};
  for (const person of people) {
    const root = group.getObjectByName('story-person-' + person.id), found = {};
    root.traverse(n => { if (n.isBone) { const name = n.name.replace(/_\d+$/, '').replace(/\./g, ''); if (/^(foot[LR]|pelvis)$/.test(name) && !found[name]) found[name] = n; } });
    feet[person.id] = found;
  }
  const p = new (api.camera.position.constructor)();
  const frames = [], taken = [];
  let last = 0, stopped = null;
  for (let t = 0; t < seconds - 1e-6; t += .05) {
    app.advance(.05, .05);
    while (performance.now() - last < 52) await new Promise(resolve => setTimeout(resolve, 8));
    last = performance.now();
    api.renderFrame();
    const now = +(t + .05).toFixed(2);
    if (stopped === null && people.some(person => person.action === 'stand')) stopped = now;
    const row = {t: now};
    for (const person of people) {
      const f = feet[person.id];
      const l = f.footL.getWorldPosition(p.clone()), r = f.footR.getWorldPosition(p.clone()), y = person.position.y;
      const hips = f.pelvis?.getWorldPosition(p.clone());
      row[person.id] = {x: +person.position.x.toFixed(3), z: +person.position.z.toFixed(3), action: person.action,
        L: +(l.y - y).toFixed(3), R: +(r.y - y).toFixed(3), Lx: +l.x.toFixed(3), Rx: +r.x.toFixed(3),
        H: hips ? +(hips.y - y).toFixed(3) : null};
    }
    frames.push(row);
    for (const shot of shots) {
      if (shot.done) continue;
      const left = Math.min(...people.map(person => person.path?.length ? Math.hypot(person.path.at(-1).x - person.position.x, person.path.at(-1).z - person.position.z) : 0));
      const due = shot.event === 'stop' ? stopped !== null && now >= stopped + shot.after - 1e-6
        : shot.event === 'near' ? stopped === null && left <= shot.left : now >= shot.at - 1e-6;
      if (due) { shot.done = true; taken.push({label: shot.label, t: now, metres: window.walkShot(shot)}); }
    }
  }
  return {frames, taken, stopped};
}

// Draws the scene from a camera beside the group (or close to one person), without moving anyone on, and cuts the
// picture at full size (or `scale`d) about the group's middle into one place on the sheet.
function walkShot(spec) {
  const q = window.familyStand, {api} = q, {camera, scene, renderer} = api;
  const group = scene.getObjectByName('Wasteland story people');
  const roots = (spec.only ? [spec.only] : q.ids).map(id => group.getObjectByName('story-person-' + id));
  const centre = new camera.position.constructor();
  for (const root of roots) centre.add(root.getWorldPosition(camera.position.clone()));
  centre.multiplyScalar(1 / roots.length); centre.y += spec.height;
  // Beside the way they walk (+x), turned `angle` from straight side on.
  camera.position.set(centre.x + Math.sin(spec.angle) * spec.distance, centre.y + spec.rise, centre.z + Math.cos(spec.angle) * spec.distance);
  camera.lookAt(centre.x, centre.y, centre.z);
  const view = renderer.domElement, ratio = renderer.getPixelRatio(), wide = view.width / ratio, tall = view.height / ratio;
  const aspect = camera.aspect, fov = camera.fov, target = renderer.getRenderTarget();
  let metres = null;
  try {
    renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(spec.window[0], spec.window[1], false);
    camera.aspect = spec.window[0] / spec.window[1]; camera.fov = spec.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    renderer.clear(); renderer.render(scene, camera);
    const s = centre.clone().project(camera), cx = (s.x + 1) / 2 * spec.window[0], cy = (1 - s.y) / 2 * spec.window[1];
    const k = spec.scale ?? 1, cw = spec.w / k, ch = spec.h / k, g = q.canvas.getContext('2d');
    const left = Math.min(Math.max(0, cx - cw / 2), spec.window[0] - cw), top = Math.min(Math.max(0, cy - ch / 2), spec.window[1] - ch);
    g.drawImage(view, Math.round(left), Math.round(top), cw, ch, spec.x, spec.y, spec.w, spec.h);
    metres = roots.map(root => +camera.position.distanceTo(root.getWorldPosition(centre.clone())).toFixed(1));
  } finally {
    renderer.setSize(wide, tall, false); renderer.setPixelRatio(ratio);
    camera.aspect = aspect; camera.fov = fov; camera.updateProjectionMatrix(); renderer.setRenderTarget(target);
  }
  window.familyLabel(spec.label + ' (' + Math.min(...metres) + ' to ' + Math.max(...metres) + ' m)', spec.x, spec.y);
  return metres;
}

// Tells each of the group to walk `metres` along +x from where they stand, all on one frame (as the game does).
function walkOn(metres) {
  const people = window.familyStand.w.storyPeople;
  for (const person of people) {
    person.action = 'walk';
    person.path = [{x: person.position.x + metres, y: person.position.y, z: person.position.z}];
    person.nextPoint = 0;
    delete person.loop;
  }
}

export async function walkGroupStand(context) {
  const call = (fn, ...args) => context.evaluate(script(fn, ...args));
  const round = process.env.PEOPLE_WALK_ROUND ?? 'before';
  await context.command('Emulation.setDeviceMetricsOverride', {width: 800, height: 540, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,scablands-runs,story-choices,warlord-cards&harness=story-people&p4-kits-native=1');
  await context.waitFor("window.__qaApp?.visualReady && window.__render && document.querySelector('#graphics-quality') && document.querySelector('#wasteland-visit')", 'memory-only game menu', 90000);
  await call(yard.prepare);
  await context.waitFor(script(yard.yard), 'yard', 60000);
  // Open ground south of Night 1's home, where the other stands stand people; they face +x and walk that way.
  const home = NIGHT_1_SITES.home.position, at = {x: home.x - 9, z: home.z - 14};
  at.y = scablandsSurfaceHeightAt(at.x, at.z);
  const job = night1Job(29);
  const start = job.steps.find(s => s.id === 'walk-hearth');
  Object.assign(start, {carStart: {x: at.x + 30, z: at.z - 30, heading: 0}, footStart: {x: at.x + 3, y: at.y, z: at.z - 7, heading: 0}});
  job.steps = [start, ...job.steps.filter(s => s !== start)];
  await call(job => { if (!window.__qaApp._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job})) throw Error('World job did not start'); }, job);
  await context.waitFor("window.__qaApp.visualReady && window.__qaApp.duel.state.status==='racing' && window.__qaApp.duel.state.fighter && window.__render.scene.getObjectByName('The Scablands')?.userData.assetStatus==='ready'", 'Scablands world job', 120000);
  const height = 50 + 4 * (26 + H + 8) + 10;
  await call(page.prepare, at, null, createNight2({seed: 29}), '() => null', height);
  await context.evaluate('window.familyLabel = ' + page.label.toString() + '; window.walkShot = ' + walkShot.toString());
  const placed = GROUP.map(([id, across, along]) => {
    const x = at.x + along, z = at.z - across;
    return {id, position: {x, y: scablandsSurfaceHeightAt(x, z), z}, yaw: Math.PI / 2, cart: false};
  });
  await call(page.setPeople, createStoryPeople(placed), GROUP.map(([id]) => id));
  await context.waitFor(script(page.loaded), 'the three Walkers', 30000);
  await call(page.settle, 30);
  await call(page.text, ['A group walking, stopping and setting off (' + round + '): three Walkers told to walk on one frame, by the game\'s own walk'], 10, 28, 22, '#fff', true);
  const side = {angle: .75, distance: 7.5, rise: .5, height: .85, fov: 40, window: [1920, 1200], scale: .62};
    let y = 50;
  const row = words => call(page.text, [words], 8, y + 16, 15).then(() => { y += 26; });
  const report = {round, at, group: GROUP, runs: {}};
  await row('Setting off: told to walk on one frame; three-quarter from ahead, 7.5 m from the group\'s middle, from a 1920 x 1200 window cut at 0.62');
  const shots1 = [.3, .6, .9, 1.4].map((t, i) => ({...side, x: i * W, y, w: W, h: H, at: t, label: (t * 1000) + ' ms after being told to walk'}));
  await call(walkOn, 7);
  y += H + 8;
  await row('Walking side by side, a quarter of a second apart');
  const shots2 = [2.6, 2.85, 3.1, 3.35].map((t, i) => ({...side, x: i * W, y, w: W, h: H, at: t, label: 'Walking, ' + t + ' s'}));
  y += H + 8;
  await row('Stopping: from the moment the first of them stops');
  const near = (spec, x, label) => ({...spec, x, y, w: W, h: H, event: 'near', left: .3, label});
  const stop = (spec, x, after, label) => ({...spec, x, y, w: W, h: H, event: 'stop', after, label: label + after * 1000 + ' ms after the first stops'});
  // Round 2 (the look judge): the stop a frame every 0.1 s from the first stop to 0.6 s, all three, in two rows.
  const shots3 = [near(side, 0, '30 cm before the first stops'), ...[0, .1, .2].map((after, i) => stop(side, (i + 1) * W, after, ''))];
  y += H + 8;
  await row('Stopping, continued: a frame every 0.1 s');
  const shots4 = [.3, .4, .5, .6].map((after, i) => stop(side, i * W, after, ''));
  // The first walk and the stop, then standing, then setting off again for 4 m.
  report.runs.walk = await call(run, 8, [...shots1, ...shots2, ...shots3, ...shots4]);
  await call(walkOn, 4);
  report.runs.again = await call(run, 5, []);
  const jpg = await call(page.sheet);
  const path = join(context.outputDir, 'walk-group.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'walk-group.json'), JSON.stringify(report) + '\n');
  console.log('walk-group: ' + JSON.stringify({round, stopped: report.runs.walk.stopped, taken: report.runs.walk.taken.map(s => s.label + ' @' + s.t)}));
}
