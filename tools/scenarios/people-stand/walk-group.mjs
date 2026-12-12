// A group walking, stopping and setting off, on the camera stand (PEOPLE-WALK-NATURAL): PEOPLE_STAND=walk-group
// PEOPLE_STAND_TRIAL=walk-group. Three Walkers stand side by side, as Day 4's town raid brings three in (the
// `lastWalkersArrive` request), are told to walk on one frame, walk 7 m, stop, stand, and are told to walk 4 m more.
// They are moved by the game itself (the world job's own frame, `__qaApp.advance`, a twentieth of a second at a time)
// and drawn by the game's view a frame for each, so the walk, the stop and the start are the game's own.
// The sheet shows them setting off, walking and stopping (a frame every 0.1 s from the first stop to 0.6 s),
// three-quarter from ahead. PEOPLE_WALK_SHEET=rest (PEOPLE-REST-ARMS-AND-SKIRT) shows instead the arms: walking, the
// stop and the arms settling, the three at rest near and from ahead, and the Walker in the long skirt in mid-stride,
// near. The report has, for every frame, each person's place, the height of each foot and of the
// hips, so the steps, their length and the hips' drop can be measured.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {night1Job, NIGHT_1_SITES} from '../../../src/world/jobs/night-1.js';
import {createNight2} from '../../../src/world/jobs/night-2.js';
import {createStoryPeople} from '../../../src/world/jobs/story-people.js';
import {FAR_LEVEL_METRES} from '../../../src/world/story-people-view.js';
import {scablandsSurfaceHeightAt} from '../../../src/world/scablands-ground.js';
import {pageFunctions as yard} from '../../yard-page.mjs';
import {familyPage as page} from './families.mjs';

const W = 528, H = 520;
const script = (fn, ...args) => '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
// The three, across the way they walk (metres to their left and right) and along it, as a group stands.
const GROUP = [['walker-2', -1.25, .2], ['walker-4', 0, -.35], ['walker-5', 1.3, .1]];

// Runs the group for `seconds`, a twentieth of a second of game a frame, each frame drawn at least 52 ms of real time
// after the last (the view counts at most a twentieth of a second a frame). `shots` are taken on the frames they ask
// for: `at` seconds after the run began, `after` seconds after the first of the group stopped (`event: 'stop'`),
// when the first of them is `left` metres from where the walk ends (`event: 'near'`), or, `from` seconds on, when the
// feet of the one person shot (`only`) are `spread` metres or more apart along the way they walk (`event: 'stride'`).
// Returns, for every frame, each person's place, action and foot heights above the ground under them.
async function run(seconds, shots) {
  const q = window.familyStand, app = q.app, api = q.api, scene = api.scene, people = q.w.storyPeople;
  const group = scene.getObjectByName('Wasteland story people'), feet = {};
  for (const person of people) {
    const root = group.getObjectByName('story-person-' + person.id), found = {};
    root.traverse(n => { if (n.isBone) { const name = n.name.replace(/_\d+$/, '').replace(/\./g, ''); if (/^(foot[LR]|pelvis|upper_arm[LR]|forearm[LR]|hand[LR])$/.test(name) && !found[name]) found[name] = n; } });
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
      // Each arm: the elbow's bend in degrees, and how far the wrist is ahead of the hips along the way they walk (+x).
      for (const side of ['L', 'R']) {
        if (!f['forearm' + side] || !hips) continue;
        const s = f['upper_arm' + side].getWorldPosition(p.clone()), e = f['forearm' + side].getWorldPosition(p.clone()), w = f['hand' + side].getWorldPosition(p.clone());
        const bend = e.clone().sub(s).angleTo(w.clone().sub(e)) * 180 / Math.PI;
        row[person.id]['elbow' + side] = +bend.toFixed(1);
        row[person.id]['hand' + side] = +(w.x - hips.x).toFixed(3);
      }
    }
    frames.push(row);
    for (const shot of shots) {
      if (shot.done) continue;
      const left = Math.min(...people.map(person => person.path?.length ? Math.hypot(person.path.at(-1).x - person.position.x, person.path.at(-1).z - person.position.z) : 0));
      const due = shot.event === 'stop' ? stopped !== null && now >= stopped + shot.after - 1e-6
        : shot.event === 'near' ? stopped === null && left <= shot.left
        : shot.event === 'stride' ? now >= shot.from - 1e-6 && Math.abs(row[shot.only].Lx - row[shot.only].Rx) >= shot.spread
        : now >= shot.at - 1e-6;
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
  // A shot of one person (`only`) draws that person alone, so the others walking beside do not stand in the way.
  const hidden = spec.only ? q.ids.filter(id => id !== spec.only).map(id => group.getObjectByName('story-person-' + id)).filter(root => root.visible) : [];
  for (const root of hidden) root.visible = false;
  const centre = new camera.position.constructor();
  for (const root of roots) centre.add(root.getWorldPosition(camera.position.clone()));
  centre.multiplyScalar(1 / roots.length); centre.y += spec.height;
  // `across` moves the aim along z, square to the way they walk: a walker's right hand is on the -z side.
  centre.z += spec.across ?? 0;
  // Beside the way they walk (+x), turned `angle` from straight side on.
  camera.position.set(centre.x + Math.sin(spec.angle) * spec.distance, centre.y + spec.rise, centre.z + Math.cos(spec.angle) * spec.distance);
  camera.lookAt(centre.x, centre.y, centre.z);
  // The view picks a walker's near or far body by its distance from the viewer it is given, and the stand's viewer is
  // not where the camera is (PEOPLE-WAVE-AND-SHOWN-HANDS: every work sheet up to round 2 showed the far bodies, which
  // carry no open hands, even at 1.3 m). Each shot draws the body the game draws for a player standing at the camera.
  const levels = [];
  for (const root of roots) {
    const far = camera.position.distanceTo(root.getWorldPosition(centre.clone())) > window.farLevelMetres;
    const bodies = [];
    root.traverse(n => { if (n.isSkinnedMesh) bodies.push(n); });
    if (!bodies.some(n => n.name.endsWith('-far'))) continue;
    for (const n of bodies) { levels.push([n, n.visible]); n.visible = n.name.endsWith('-far') === far; }
  }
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
    for (const root of hidden) root.visible = true;
    for (const [n, visible] of levels) n.visible = visible;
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

// PEOPLE-REST-ARMS-AND-SKIRT: the arms walking, settling after the stop and at rest, and the long skirt in mid-stride.
async function restSheet(context, call, row, getY, setY, side, report) {
  const near = {distance: 3.2, rise: .2, height: .9, fov: 45, window: [1920, 1200], scale: .62};
  let y = getY();
  const next = async words => { setY(y); await row(words); y = getY(); };
  await next('Walking: one Walker (walker-2) through a step, a frame every 0.1 s, side on, 3.2 m: the arms swing, not jump');
  const shots1 = [2.6, 2.7, 2.8, 2.9].map((t, i) => ({...near, angle: .12, only: 'walker-2', x: i * W, y, w: W, h: H, at: t, label: 'Walking, ' + t + ' s'}));
  y += H + 8;
  await next('The stop and the arms settling: from the moment the first of them stops');
  const shots2 = [0, .4, .8, 1.2].map((after, i) => ({...side, x: i * W, y, w: W, h: H, event: 'stop', after, label: after * 1000 + ' ms after the first stops'}));
  y += H + 8;
  await next('At rest, near: 2.5 s after the first stops, each from ahead and a little to the side, 3.2 m');
  const shots3 = [...GROUP.map(([id], i) => ({...near, angle: 1.2, only: id, x: i * W, y, w: W, h: H, event: 'stop', after: 2.5, label: id + ' at rest'})),
    {...near, angle: 1.57, distance: 5.5, height: .85, x: 3 * W, y, w: W, h: H, event: 'stop', after: 2.5, label: 'The three at rest, from ahead'}];
  y += H + 8;
  await next('The Walker in the long skirt (walker-4) in mid-stride, near: two strides, each three-quarter from ahead and side on, 3.2 m');
  const stride = (from, angle, x, label) => ({...near, angle, only: 'walker-4', x, y, w: W, h: H, event: 'stride', from, spread: .42, label});
  const shots4 = [stride(2.4, .75, 0, 'Mid-stride, three-quarter'), stride(2.4, .12, W, 'Mid-stride, side on'),
    stride(3.0, .75, 2 * W, 'The next stride, three-quarter'), stride(3.0, .12, 3 * W, 'The next stride, side on')];
  setY(y + H + 8);
  await call(walkOn, 7);
  report.runs.walk = await call(run, 10, [...shots1, ...shots2, ...shots3, ...shots4]);
  report.sheet = 'rest';
  await writeSheet(context, call, report);
}

async function writeSheet(context, call, report) {
  const jpg = await call(page.sheet);
  const path = join(context.outputDir, 'walk-group.jpg');
  await writeFile(path, Buffer.from(jpg, 'base64'));
  context.screenshots.push(path);
  await writeFile(join(context.outputDir, 'walk-group.json'), JSON.stringify(report) + '\n');
  console.log('walk-group: ' + JSON.stringify({round: report.round, sheet: report.sheet, stopped: report.runs.walk?.stopped,
    taken: Object.values(report.runs).flatMap(r => r.taken.map(s => s.label + ' @' + s.t))}));
}

// Round 2 (the look judge, PEOPLE-REST-ARMS-AND-SKIRT): PEOPLE_WALK_SHEET=close. Each Walker's hands at rest at about
// 1 m, and Walker 4 side on through one stride, a frame every 0.1 s.
async function closeSheet(context, call, row, getY, setY, report) {
  const near = {distance: 3.2, rise: .2, height: .9, fov: 45, window: [1920, 1200], scale: .62};
  const hands = {...near, distance: process.env.PEOPLE_WALK_CLOSE === 'hands' ? 1.3 : 1.05, height: .78, rise: 0};
  let y = getY();
  const next = async words => { setY(y); await row(words); y = getY(); };
  await next('Hands at rest, about ' + (process.env.PEOPLE_WALK_CLOSE === 'hands' ? '1.3' : '1') + ' m: 2.5 s after the first stops, each Walker from ahead and a little to the side, then the hat Walker side on');
  const shots1 = [...GROUP.map(([id], i) => ({...hands, angle: 1.2, only: id, x: i * W, y, w: W, h: H, event: 'stop', after: 2.5, label: id + '\'s hands'})),
    {...hands, angle: .1, only: 'walker-5', x: 3 * W, y, w: W, h: H, event: 'stop', after: 2.5, label: 'walker-5\'s hands, side on'}];
  y += H + 8;
  if (process.env.PEOPLE_WALK_CLOSE === 'hands') {
    // Round 3 (the look judge): the hands alone, without the skirt's rows; the second row from the side.
    await next('Hands at rest, about 1.3 m, from the side: each Walker, then walker-2 from a little behind the side');
    const shots2 = [...GROUP.map(([id], i) => ({...hands, angle: .15, only: id, x: i * W, y, w: W, h: H, event: 'stop', after: 2.5, label: id + '\'s hands, side on'})),
      {...hands, angle: -.4, only: 'walker-2', x: 3 * W, y, w: W, h: H, event: 'stop', after: 2.5, label: 'walker-2\'s hands, from behind the side'}];
    await call(walkOn, 7);
    report.runs.walk = await call(run, 10, [...shots1, ...shots2]);
    report.sheet = 'close-hands';
    await writeSheet(context, call, report);
    return;
  }
  const narrow = 4 * W / 5, side4 = (t, i) => ({...near, angle: .12, only: 'walker-4', x: i * narrow, y, w: narrow, h: H, at: t, label: t.toFixed(1) + ' s'});
  await next('Walker 4 side on through one stride, a frame every 0.1 s from 2.6 s, 3.2 m');
  const shots2 = [2.6, 2.7, 2.8, 2.9, 3.0].map(side4);
  y += H + 8;
  await next('Walker 4 side on, continued');
  const shots3 = [3.1, 3.2, 3.3, 3.4, 3.5].map(side4);
  await call(walkOn, 7);
  report.runs.walk = await call(run, 10, [...shots1, ...shots2, ...shots3]);
  report.sheet = 'close';
  await writeSheet(context, call, report);
}

// Round 2: PEOPLE_WALK_SHEET=work. The four walker bodies at about 1.4 m, each wave and carry their hands take in the
// game (a wave, a hauled sack, a bucket, hands shown), and the Day 4 families, who wear three of the bodies, with
// their bedding; the hands are the bodies' own, curled when the body is built.
const WORK = [['walker-1', -3.6, 0], ['walker-2', -1.2, 0], ['walker-3', 1.2, 0], ['walker-4', 3.6, 0],
  ['day-4-family-1', -3.6, 5], ['day-4-family-2', 0, 5], ['day-4-family-3', 3.6, 5]];
async function workSheet(context, call, row, getY, setY, report) {
  const hands = {distance: 2.1, rise: .1, height: 1.15, fov: 45, window: [1920, 1200], scale: .62, angle: 1.15};
  let y = getY();
  const next = async words => { setY(y); await row(words); y = getY(); };
  const actions = [['wave', 'Waving'], ['haul-sack', 'Hauling a sack'], ['carry-bucket', 'Carrying a bucket'], ['show-hands', 'Showing the hands']];
  // Round 5 (the look judge): the wave's row ends in walker-3's waving arm, and the shown hands' row in walker-3's left
  // hand and walker-1's right, each at about 1.3 m (in place of day-4-family-1's bedding and the empty places). A
  // walker's right hand is on the -z side, its left on the +z side.
  const close = {...hands, distance: 1.3, rise: 0};
  const right = {...close, angle: 1.85, across: -.45}, left = {...close, angle: 1.29, across: .45};
  const closeUps = {wave: [{...right, height: 1.4, only: 'walker-3', label: 'walker-3\'s waving arm, 1.3 m'}],
    'show-hands': [{...left, height: 1.3, only: 'walker-3', label: 'walker-3\'s left hand shown, 1.3 m'},
      {...right, height: 1.3, only: 'walker-1', label: 'walker-1\'s right hand shown, 1.3 m'}]};
  const families = [null, 'day-4-family-2', 'day-4-family-3', null];
  for (const [k, [action, words]] of actions.entries()) {
    // A raised hand stands out of a frame aimed at the body's middle, so the wave's frames aim higher and toward it, and
    // the shown hands' frames higher and from 2.5 m.
    const aim = action === 'wave' ? {height: 1.3, across: -.2} : action === 'show-hands' ? {height: 1.25, distance: 2.5} : {};
    const extra = closeUps[action] ?? [];
    await next(words + ': the four walker bodies (walker-1 to walker-4), ' + (aim.distance ?? hands.distance) + ' m' +
      (families[k] ? '; then ' + families[k] + ' with the bedding' : extra.length ? '; then ' + extra.map(c => c.label).join(' and ') : ''));
    const wide = 4 * W / (4 + Math.max(1, extra.length));
    const shots = WORK.slice(0, 4).map(([id], i) => ({...hands, ...aim, only: id, x: i * wide, y, w: wide, h: H, at: 1.4, label: id + ', ' + action}));
    if (families[k]) shots.push({...hands, only: families[k], x: 4 * wide, y, w: wide, h: H, at: 1.4, label: families[k] + ', the bedding'});
    extra.forEach((c, i) => shots.push({...c, x: (4 + i) * wide, y, w: wide, h: H, at: 1.4}));
    await call(setActions, WORK.slice(0, 4).map(([id]) => id), action);
    report.runs[action] = await call(run, 1.5, shots);
    report.runs[action].shapes = await call(handShapes);
    y += H + 8;
  }
  // PEOPLE-WAVE-AND-SHOWN-HANDS round 2 (Juno): PEOPLE-REST-ARMS-AND-SKIRT judged the hands at rest and the long skirt on
  // the far bodies, so the near bodies' hands at rest and the skirt side on, at 1.3 m, standing still for 3 s.
  const rest = {...close, height: .78, angle: 1.2};
  const narrow = 4 * W / 5;
  await next('At rest, 1.3 m: each walker body\'s hands, from ahead and a little to the side; then walker-4\'s long skirt side on');
  const still = [...WORK.slice(0, 4).map(([id], i) => ({...rest, only: id, x: i * narrow, y, w: narrow, h: H, at: 2.9, label: id + '\'s hands at rest'})),
    {...close, height: .45, angle: .1, only: 'walker-4', x: 4 * narrow, y, w: narrow, h: H, at: 2.9, label: 'walker-4\'s skirt, side on'}];
  await call(setActions, WORK.slice(0, 4).map(([id]) => id), 'stand');
  report.runs.stand = await call(run, 3, still);
  report.runs.stand.shapes = await call(handShapes);
  report.sheet = 'work';
  await writeSheet(context, call, report);
}
// The open hand shapes each drawn walker body has turned to (round 3), read from the scene after the run. A body the
// view has hidden (the near body while the far one is drawn, or the other way round) is marked "hidden", since only the
// drawn one is on the sheet.
function handShapes() {
  const out = {};
  window.familyStand.api.scene.traverse(node => {
    if (!node.isSkinnedMesh || !node.name.includes('walker')) return;
    let drawn = true;
    for (let up = node; up; up = up.parent) drawn &&= up.visible;
    const names = node.morphTargetDictionary, shapes = node.morphTargetInfluences;
    const read = names && 'openR' in names ? [shapes[names.openL], shapes[names.openR]]
      : 'no shapes: ' + Object.keys(node.geometry.morphAttributes).join(',');
    (out[node.name] ??= []).push(drawn ? read : {hidden: read});
  });
  return out;
}
function setActions(ids, action) {
  for (const person of window.familyStand.w.storyPeople) if (ids.includes(person.id)) person.action = action;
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
  const mode = process.env.PEOPLE_WALK_SHEET, people = mode === 'work' ? WORK : GROUP;
  const rows = mode === 'close' ? (process.env.PEOPLE_WALK_CLOSE === 'hands' ? 2 : 3) : mode === 'work' ? 5 : 4;
  const height = 50 + rows * (26 + H + 8) + 10;
  await call(page.prepare, at, null, createNight2({seed: 29}), '() => null', height);
  await context.evaluate('window.familyLabel = ' + page.label.toString() + '; window.walkShot = ' + walkShot.toString() +
    '; window.farLevelMetres = ' + FAR_LEVEL_METRES);
  const placed = people.map(([id, across, along]) => {
    const x = at.x + along, z = at.z - across;
    return {id, position: {x, y: scablandsSurfaceHeightAt(x, z), z}, yaw: Math.PI / 2, cart: false};
  });
  await call(page.setPeople, createStoryPeople(placed), people.map(([id]) => id));
  await context.waitFor(script(page.loaded), 'the people on the stand', 30000);
  await call(page.settle, 30);
  const title = mode === 'work' ? 'Hands at work (' + round + '): the four walker bodies\' waves and carries, and the Day 4 families'
    : mode === 'close' ? 'Hands and the long skirt, close (' + round + '): three Walkers told to walk on one frame, by the game\'s own walk'
    : 'A group walking, stopping and setting off (' + round + '): three Walkers told to walk on one frame, by the game\'s own walk';
  await call(page.text, [title], 10, 28, 22, '#fff', true);
  const side = {angle: .75, distance: 7.5, rise: .5, height: .85, fov: 40, window: [1920, 1200], scale: .62};
  let y = 50;
  const row = words => call(page.text, [words], 8, y + 16, 15).then(() => { y += 26; });
  const report = {round, at, group: people, runs: {}};
  const sheets = {rest: () => restSheet(context, call, row, () => y, value => { y = value; }, side, report),
    close: () => closeSheet(context, call, row, () => y, value => { y = value; }, report),
    work: () => workSheet(context, call, row, () => y, value => { y = value; }, report)};
  if (sheets[mode]) {
    await context.evaluate('window.setActions = ' + setActions.toString() + '; window.handShapes = ' + handShapes.toString());
    await sheets[mode]();
    return;
  }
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
