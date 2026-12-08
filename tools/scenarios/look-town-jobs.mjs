// TOWN-JOBS-2-LOOK: the pictures by which Claude judges the things the town's jobs are about. Look pictures only, never a frame
// check; the browser uses memory-only storage. Run:
//   node tools/run-browser-scenarios.mjs --scenarios look-town-jobs --output-dir .evidence/town-jobs
// It starts each job from the town's own mission card, as a player does, and photographs it from the game's chase camera at
// the job's moment, and from a camera stood close:
// - the Road Clear: the wrecks across the East Road ahead of the lent tow rig, one pushed to the road's edge and one flattened;
// - a tow (no town job tows yet, so a tow is written into the Road Clear for these pictures only): the dead van standing, then
//   hooked on and pulled along by the game's own tow rule;
// - Dot's fence: the four bundles on the supply truck, and the first one lifted off at its stop by the game's own fence rule;
// - the Fuel Escort's fuel bowser and the Truck Raid's Rats' flatbed on the road.
// The game holds a job's start until its trucks' models are loaded, which in a browser without a graphics card can take a minute
// or two, so the waits here are long.
// TOWN_JOBS_LOOK_ONLY=clear,tow,fence,escort,raid takes only those parts.
// TOWN_JOBS_LOOK_BEFORE=<folder of an earlier run's pictures> pairs each picture with the older one of the same name, and
// TOWN_JOBS_LOOK_ROUND=<n> writes the sheet to docs/board/looks/town-jobs-2-look/round-<n>.jpg.
import {existsSync} from 'node:fs';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {publishReviewSheet} from './review-sheet.mjs';

const entry = '/tools/menu-check.html?flags=wasteland-town';
const BEFORE = process.env.TOWN_JOBS_LOOK_BEFORE || '';
const ROUND = Number(process.env.TOWN_JOBS_LOOK_ROUND || 0);
const ONLY = (process.env.TOWN_JOBS_LOOK_ONLY || '').split(',').filter(Boolean);
const job = 'window.__qaApp.duel.state.arena?.worldJob';
const YEAR_TICKS = 24 * 30 * 12;
const shots = [];
// The pictures that go on the comparison sheet; the rest stay in the evidence folder for the review.
const ON_SHEET = new Set(['clear-ahead', 'clear-kinds-close', 'clear-pushed', 'clear-pushed-close', 'clear-flat-close', 'tow-standing', 'tow-hooked', 'tow-hooked-close',
  'fence-loaded', 'fence-loaded-close', 'fence-dropped', 'fence-dropped-close', 'escort-bowser', 'escort-bowser-close', 'raid-flatbed', 'raid-flatbed-close']);

const screens = hidden => `(() => {
  let style = document.querySelector('#town-jobs-look-style');
  if (!style) { style = document.createElement('style'); style.id = 'town-jobs-look-style'; document.head.appendChild(style); }
  style.textContent = ${hidden} ? 'body *{visibility:hidden !important} canvas{visibility:visible !important} .world-hud-minimap canvas,canvas.world-hud-minimap{visibility:hidden !important} .rear-view-frame{display:none !important}' : '';
  window.dispatchEvent(new Event('resize'));
  return true;
})()`;
const drawOnce = '(() => { window.__render.renderFrame(); return true; })()';
// The game is held still while a picture is drawn: at this machine's slow drawing a moving rig would leave a placed camera behind.
const hold = still => `(() => { const state = window.__qaApp.duel.state; state.paused = ${still}; return true; })()`;
async function picture(context, name, label) {
  await context.evaluate(hold(true));
  for (let i = 0; i < 10; i++) await context.evaluate(drawOnce);
  await context.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  const path = await context.screenshot(name);
  await context.evaluate(hold(false));
  if (label) shots.push({name, label, path});
}
// Put the player's vehicle at a world point, stopped, facing along `heading` (radians, as the World Job's poses are).
const place = (x, z, heading = 0) => `(() => {const duel=window.__qaApp.duel,state=duel.state,pose=duel.course.nearest(${x},${z});
  state.s=state.prevS=pose.s;state.lateral=state.prevLateral=pose.lateral;state.speedMph=0;state.pushVelocity=0;state.yawVelocity=0;
  state.headingError=${heading}-duel.course.at(pose.s).heading;return true;})()`;
const chase = `(() => { const app = window.__qaApp; app.inspectionCamera = null; app.setCamera('chase'); return true; })()`;
// A camera stood at `from` looking at `at`, both in the named object's own metres (+Z forward).
// The game is held from the moment the camera is placed, so the thing does not drive out of the picture.
const closeTo = (name, from, at) => `(() => {
  const app = window.__qaApp, thing = window.__render.scene.getObjectByName(${JSON.stringify(name)});
  if (!thing) throw Error(${JSON.stringify(name)} + ' is not drawn.');
  app.duel.state.paused = true;
  thing.updateMatrixWorld(true);
  const V = thing.position.constructor, local = ([x, y, z]) => thing.localToWorld(new V(x, y, z)).toArray();
  app.inspectionCamera = {position: local(${JSON.stringify(from)}), target: local(${JSON.stringify(at)})};
  return true;
})()`;
// A camera at a world point looking at another, heights over the drawn ground.
const worldCamera = (from, at) => `(() => {
  const app = window.__qaApp, scene = window.__render.scene;
  app.duel.state.paused = true;
  const land = scene.children.find(child => typeof child.userData?.drawnGroundHeightAt === 'function');
  const y = (x, z) => land?.userData.drawnGroundHeightAt(x, z) ?? 0, from = ${JSON.stringify(from)}, at = ${JSON.stringify(at)};
  app.inspectionCamera = {position: [from.x, y(from.x, from.z) + from.up, from.z], target: [at.x, y(at.x, at.z) + at.up, at.z]};
  return true;
})()`;
// Drive on at `mph` for `seconds`, the speed held, steering left alone.
const roll = (mph, seconds) => `(() => {const app=window.__qaApp;for(let t=0;t<${seconds};t+=.1){app.duel.state.speedMph=${mph};app.advance(.1);}return true;})()`;
const pose = name => `(() => {const thing=window.__render.scene.getObjectByName(${JSON.stringify(name)});if(!thing)return null;
  const V=thing.position.constructor,f=new V(0,0,1).applyQuaternion(thing.quaternion);
  return {x:thing.position.x,z:thing.position.z,heading:Math.atan2(f.x,f.z)};})()`;

async function openJob(context, name, jobId, story, {year = 0, vehicle = null, actor = null} = {}) {
  await context.navigate(entry);
  await context.waitFor(`document.readyState==='complete'&&!!window.__qaApp`, 'the QA game', 90_000);
  await context.waitFor(`window.__qaApp.visualReady===true`, 'the yard renderer', 60_000);
  await context.evaluate(`(() => {const app=window.__qaApp;app.audio.setMuted?.(true);app.addPlayer(${JSON.stringify(name)});app.profile={...app.profile,wasteland:{...app.profile.wasteland,discoveredGate:true}};app._saveProfile();if(!app.visitWasteland())throw Error('Could not enter the Wasteland.');app.advance(8);})()`);
  await context.waitFor(`!!document.querySelector('[data-action="yard-the-town"]')`, 'the yard', 30_000);
  await context.evaluate(`document.querySelector('[data-action="yard-the-town"]').click()`);
  await context.waitFor(`!!document.querySelector('.town-onboard form')`, 'Hollis note', 30_000);
  await context.evaluate(`document.querySelector('#town-name').value=${JSON.stringify(name)};document.querySelector('.town-onboard form button').click()`);
  await context.waitFor(`!!document.querySelector('.town-screen')`, 'the town view', 30_000);
  await context.evaluate(`(() => {const host=document.querySelector('.town-entry'),town=host.__town;town.story=${JSON.stringify(story)};
    ${year ? `town.tick=BigInt(${YEAR_TICKS * (year - 1)});` : ''}host.__townCommand({type:'setSpeed',speed:1});})()`);
  if (year) await context.waitFor(`document.querySelector('.town-entry').__town.calendar?.year>=${year}`, `year ${year}`, 30_000);
  await context.waitFor(`!!document.querySelector('.town-mission-card [data-town-mission-go]')`, 'the mission card', 15_000);
  // The card offers the most urgent job first; the same button starts the one wanted, which the town has open.
  await context.evaluate(`(() => {const go=document.querySelector('[data-town-mission-go]');go.dataset.townMissionGo=${JSON.stringify(jobId)};go.click();})()`);
  await context.waitFor(`${job}?.definition?.id===${JSON.stringify(jobId)}&&window.__qaApp.duel.state.status==='racing'`, `${jobId} to start`, 240_000);
  if (vehicle) await context.waitFor(`!!window.__render.scene.getObjectByName('work-vehicle:${vehicle}')`, `the ${vehicle} drawn`, 240_000);
  if (actor) await context.waitFor(`!!window.__render.scene.getObjectByName('World job actor: ${actor}')`, `the ${actor} drawn`, 240_000);
  await context.evaluate(screens(true));
  await context.evaluate(chase);
  await context.evaluate(`window.__qaApp.advance(.3)`);
}

const ACT1 = {'town.act1.twelve': true, 'town.act1.water': true, 'town.act1.salvage': true};
const FACTS = {pitsDug: true, wellBuilt: true, salvageDelivered: true};

async function roadClear(context) {
  await openJob(context, 'Road look', 'town-road-clear', {facts: FACTS, completed: {...ACT1, 'town.act2.dot-flour': true}}, {vehicle: 'tow-rig'});
  // One wreck of each kind first along the road, so no kind goes unseen whatever the seed dealt; the rest as the seed laid them.
  const first = await context.evaluate(`(() => {
    const w = ${job}, step = w.job.steps[w.job.stepIndex], wrecks = w.job.stepState.wrecks;
    if (step.kind !== 'clear' || !wrecks?.length) throw Error('The Road Clear has no wrecks.');
    const kinds = [['shell', 'stripped car body', 350, 2.2], ['car', 'scrap car', 1200, 2.4], ['van', 'van body', 1600, 2.8]];
    w.job.stepState = {...w.job.stepState, wrecks: wrecks.map((wreck, i) => i < 3 ? {...wreck, id: 'look-' + wreck.id, kind: kinds[i][0], name: kinds[i][1], kg: kinds[i][2], radius: kinds[i][3]} : wreck)};
    const line = step.line.map(p => p.position ?? p), at = w.job.stepState.wrecks[0];
    let best = Infinity, heading = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], dx = b.x - a.x, dz = b.z - a.z, sq = dx * dx + dz * dz;
      const t = sq ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / sq)) : 0, gap = Math.hypot(at.x - a.x - dx * t, at.z - a.z - dz * t);
      if (gap < best) { best = gap; heading = Math.atan2(dx, dz); }
    }
    // Along the road, away from the town: the line runs from the town end.
    return JSON.stringify({wrecks: w.job.stepState.wrecks, heading, line});
  })()`).then(JSON.parse);
  const [a, b, c] = first.wrecks, fx = Math.sin(first.heading), fz = Math.cos(first.heading);
  console.log(`clear: ${first.wrecks.map(w => `${w.kind}@${w.x.toFixed(0)},${w.z.toFixed(0)}`).join(' ')}`);
  // Middle of the road 24 m short of the first wreck.
  const lineAt = (x, z) => { let best = null, gap = Infinity; for (const p of first.line) { const d = Math.hypot(p.x - x, p.z - z); if (d < gap) { gap = d; best = p; } } return best; };
  const near = lineAt(a.x, a.z);
  await context.evaluate(place(near.x - fx * 16, near.z - fz * 16, first.heading));
  await context.evaluate(`window.__qaApp.advance(.5)`);
  await picture(context, 'clear-ahead', 'Road Clear: the wrecks across the East Road ahead of the tow rig (chase camera)');
  await context.evaluate(screens(false));
  await picture(context, 'clear-ahead-screens', 'Road Clear: the same, with the game\'s screens up');
  await context.evaluate(screens(true));
  // A camera off the road's side, level with the middle of the first three and far enough out to hold all three.
  const mid = {x: (a.x + b.x + c.x) / 3, z: (a.z + b.z + c.z) / 3};
  const span = Math.max(Math.hypot(a.x - b.x, a.z - b.z), Math.hypot(a.x - c.x, a.z - c.z), Math.hypot(b.x - c.x, b.z - c.z));
  const side = Math.max(16, span * .8 + 6);
  console.log(`clear: the first three wrecks lie within ${span.toFixed(0)} m; the roadside camera stands ${side.toFixed(0)} m out`);
  await context.evaluate(worldCamera({x: mid.x + fz * side, z: mid.z - fx * side, up: 3 + side * .12}, {x: mid.x, z: mid.z, up: .6}));
  await picture(context, 'clear-kinds-close', 'Road Clear: a stripped car body, a scrap car and a van body, from the roadside');
  for (const [wreck, tag] of [[a, 'shell'], [b, 'car'], [c, 'van']]) {
    await context.evaluate(worldCamera({x: wreck.x - fx * 6 + fz * 4, z: wreck.z - fz * 6 - fx * 4, up: 2.2}, {x: wreck.x, z: wreck.z, up: .5}));
    await picture(context, `clear-${tag}-close`, `Road Clear: the ${wreck.name} from 7 m`);
  }
  await context.evaluate(chase);
  // The first wreck pushed to the road's edge on the rig's nose, the second flattened where it lay.
  await context.evaluate(`(() => {
    const w = ${job}, rows = w.job.stepState.wrecks.map(wreck => ({...wreck}));
    rows[0].x += ${fz} * 15 + ${fx} * 3; rows[0].z += -${fx} * 15 + ${fz} * 3; rows[0].cleared = 'off';
    rows[1].cleared = 'crushed';
    w.job.stepState = {...w.job.stepState, wrecks: rows};
    return true;
  })()`);
  // Moved in steps, as a push carries it, so the drawing turns it as it goes.
  // The rig has backed off and faces along the road again, 13 m short of it and 9 m in from it, so the chase camera sees it
  // off the rig's nose and is not looking at it through the rig.
  const pushedTo = {x: a.x + fz * 15 + fx * 3, z: a.z - fx * 15 + fz * 3};
  await context.evaluate(place(a.x - fx * 10 + fz * 6, a.z - fz * 10 - fx * 6, first.heading));
  await context.evaluate(`window.__qaApp.advance(.4)`);
  await picture(context, 'clear-pushed', 'Road Clear: the stripped body pushed to the road\'s edge, the rig backed off (chase camera)');
  await context.evaluate(worldCamera({x: pushedTo.x - fx * 6 - fz * 5, z: pushedTo.z - fz * 6 + fx * 5, up: 2.4}, {x: pushedTo.x, z: pushedTo.z, up: .4}));
  await picture(context, 'clear-pushed-close', 'Road Clear: the stripped body where the push left it, turned, from 8 m');
  await context.evaluate(worldCamera({x: b.x - fx * 5 + fz * 5, z: b.z - fz * 5 - fx * 5, up: 2.4}, {x: b.x, z: b.z, up: .3}));
  await picture(context, 'clear-flat-close', 'Road Clear: the scrap car flattened where it lay, from 7 m');
  await context.evaluate(chase);
  return first;
}

async function tow(context, road) {
  // Written into the Road Clear for these pictures only: a tow step with the dead van on the road's shoulder ahead.
  const fx = Math.sin(road.heading), fz = Math.cos(road.heading);
  const truck = await context.evaluate(pose('work-vehicle:tow-rig'));
  const van = {x: truck.x + fx * 30 + fz * 10, z: truck.z + fz * 30 - fx * 10};
  await context.evaluate(`(() => {
    const w = ${job};
    w.job.steps[w.job.stepIndex] = {kind: 'tow', id: 'tow', load: 'look-dead-van', loadName: 'the dead van', loadTonnes: 2,
      origin: {id: 'look-dead-van', position: ${JSON.stringify(van)}}, destination: {id: 'look-home', position: {x: ${truck.x - fx * 400}, z: ${truck.z - fz * 400}}, radius: 12}};
    w.job.stepState = {};
    return true;
  })()`);
  await context.evaluate(place(van.x - fx * 26 - fz * 6, van.z - fz * 26 + fx * 6, road.heading));
  await context.evaluate(`window.__qaApp.advance(1)`);
  await context.waitFor(`!!window.__render.scene.getObjectByName('town-job-towed:look-dead-van')`, 'the dead van drawn', 30_000);
  await picture(context, 'tow-standing', 'Tow: the dead van on the road\'s shoulder, as the rig comes up (chase camera)');
  await context.evaluate(worldCamera({x: van.x - fx * 6 - fz * 4, z: van.z - fz * 6 + fx * 4, up: 2.2}, {x: van.x, z: van.z, up: .9}));
  await picture(context, 'tow-standing-close', 'Tow: the dead van from 7 m');
  await context.evaluate(chase);
  // Backed up to it, still, until the hook is on; then away along the road at a towing speed.
  await context.evaluate(place(van.x + fx * 5.5, van.z + fz * 5.5, road.heading));
  await context.evaluate(`(() => {for (let i = 0; i < 40; i++) { window.__qaApp.duel.state.speedMph = 0; window.__qaApp.advance(.1); } return true;})()`);
  const phase = await context.evaluate(`${job}.job.stepState.phase`);
  if (phase !== 'towing') throw Error(`The hook did not go on (the tow is ${phase}).`);
  await context.evaluate(roll(12, 6));
  await picture(context, 'tow-hooked', 'Tow: the van on the rig\'s hook, rolling at 19 km/h (chase camera)');
  // The van faces the rig: its own +Z points at the hook.
  await context.evaluate(closeTo('town-job-towed:look-dead-van', [-5.6, 1.9, 4.2], [0, .7, 3.1]));
  await picture(context, 'tow-hooked-close', 'Tow: the van\'s front lifted on the rig\'s hook and chain, from the side');
  await context.evaluate(closeTo('work-vehicle:tow-rig', [2.5, 3, -14], [0, .9, -5]));
  await picture(context, 'tow-hooked-behind', 'Tow: the rig and the van from behind');
  await context.evaluate(chase);
}

async function fence(context) {
  await openJob(context, 'Fence look', 'town-dot-fence', {facts: {...FACTS, dotFireOut: true}, completed: {...ACT1, 'town.act2.dot-flour': true}},
    {year: 4, vehicle: 'supply-truck'});
  const step = await context.evaluate(`JSON.stringify(${job}.job.steps[${job}.job.stepIndex])`).then(JSON.parse);
  if (step.kind !== 'fence') throw Error(`Expected the fence, not ${step.kind}`);
  const stops = step.stops.map(stop => stop.position ?? stop);
  const middle = {x: stops.reduce((sum, stop) => sum + stop.x, 0) / stops.length, z: stops.reduce((sum, stop) => sum + stop.z, 0) / stops.length};
  const first = stops[0], out = Math.atan2(first.x - middle.x, first.z - middle.z);
  // Coming up to the first stop along that side of the yard, 30 m short.
  const along = out + Math.PI / 2, ax = Math.sin(along), az = Math.cos(along);
  await context.evaluate(place(first.x - ax * 30, first.z - az * 30, along));
  await context.evaluate(`window.__qaApp.advance(.6)`);
  await picture(context, 'fence-loaded', 'Fence: four bundles on the supply truck, coming up to Dot\'s first stop (chase camera)');
  await context.evaluate(closeTo('work-vehicle:supply-truck', [-3.6, 3.2, -6.2], [0, 1.6, -1.6]));
  await picture(context, 'fence-loaded-close', 'Fence: the bundles on the bed, from the rear quarter');
  await context.evaluate(chase);
  // Held still in the first stop until that side's bundle is off, by the game's own fence rule.
  await context.evaluate(place(first.x, first.z, along));
  for (let i = 0; i < 80; i++) {
    if (await context.evaluate(`(${job}.job.stepState.index ?? 0) >= 1`)) break;
    await context.evaluate(`(() => {window.__qaApp.duel.state.speedMph = 0; window.__qaApp.advance(.25); return true;})()`);
  }
  const index = await context.evaluate(`${job}.job.stepState.index ?? 0`);
  if (index < 1) throw Error('The first bundle did not come off.');
  await context.evaluate(`window.__qaApp.advance(.3)`);
  await picture(context, 'fence-dropped', 'Fence: the first bundle lifted off beside the truck, three left on the bed (chase camera)');
  await context.evaluate(closeTo('work-vehicle:supply-truck', [7.5, 2.4, -3.5], [2.6, .4, -.8]));
  await picture(context, 'fence-dropped-close', 'Fence: the bundle on the ground, the wire cut, from 5 m');
  await context.evaluate(closeTo('work-vehicle:supply-truck', [-7.5, 2.4, -3.5], [-2.6, .4, -.8]));
  await picture(context, 'fence-dropped-close-other', 'Fence: the other side of the truck, from 5 m');
  await context.evaluate(chase);
  await context.evaluate(roll(10, 3));
  await picture(context, 'fence-away', 'Fence: pulling away from the first stop (chase camera)');
}

async function roadFight(context, tag, jobId, actor, what, completed) {
  await openJob(context, `${tag} look`, jobId, {facts: FACTS, completed: {...ACT1, ...completed}}, {actor});
  await context.evaluate(`window.__qaApp.advance(1)`);
  const truck = await context.evaluate(pose(`World job actor: ${actor}`));
  if (!truck) throw Error(`The ${actor} is not drawn.`);
  const fx = Math.sin(truck.heading), fz = Math.cos(truck.heading);
  await context.evaluate(place(truck.x - fx * 16 - fz * 2.5, truck.z - fz * 16 + fx * 2.5, truck.heading));
  await context.evaluate(`window.__qaApp.advance(.2)`);
  await picture(context, `${tag}-${actor === 'fuel-truck' ? 'bowser' : 'flatbed'}`, `${what} from behind, the player's car following (chase camera)`);
  const name = `World job actor: ${actor}`;
  await context.evaluate(closeTo(name, [-4.8, 2.4, 6.4], [0, 1.3, 0]));
  await picture(context, `${tag}-${actor === 'fuel-truck' ? 'bowser' : 'flatbed'}-close`, `${what} from the front quarter`);
  await context.evaluate(closeTo(name, [4.6, 2.8, -6.6], [0, 1.4, -.5]));
  await picture(context, `${tag}-${actor === 'fuel-truck' ? 'bowser' : 'flatbed'}-rear`, `${what} from the rear quarter`);
  await context.evaluate(chase);
}

async function writeSheet(context, path, title) {
  const cells = [];
  for (const shot of shots.filter(row => ON_SHEET.has(row.name))) {
    const before = BEFORE && existsSync(join(BEFORE, `${shot.name}.png`)) ? join(BEFORE, `${shot.name}.png`) : null;
    if (before) cells.push({label: `BEFORE. ${shot.label}`, path: before});
    cells.push({label: before ? `AFTER. ${shot.label}` : shot.label, path: shot.path});
  }
  const data = await Promise.all(cells.map(async cell => ({label: cell.label, data: 'data:image/png;base64,' + (await readFile(cell.path)).toString('base64')})));
  const png = await context.evaluate(`(async () => {
    const shots = ${JSON.stringify(data)}, c = document.createElement('canvas'), w = 640, h = 400, cols = 4;
    c.width = w * cols; c.height = 44 + Math.ceil(shots.length / cols) * (h + 30);
    const x = c.getContext('2d'); x.fillStyle = '#14191a'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#eadabc'; x.font = '22px sans-serif'; x.fillText(${JSON.stringify(title)}, 16, 30);
    for (let i = 0; i < shots.length; i++) {
      const im = new Image(); im.src = shots[i].data; await im.decode();
      const left = (i % cols) * w, top = 44 + Math.floor(i / cols) * (h + 30);
      x.drawImage(im, left + 4, top, w - 8, h);
      x.fillStyle = '#fff'; x.font = '15px sans-serif'; x.fillText(shots[i].label, left + 10, top + h + 20);
    }
    return c.toDataURL('image/png'); })()`);
  await writeFile(path, Buffer.from(png.split(',')[1], 'base64'));
}

export async function run(context) {
  try { await parts(context); } catch (error) {
    await context.screenshot('failed').catch(() => {});
    const seen = await context.evaluate(`JSON.stringify({status: window.__qaApp?.duel?.state?.status, countdown: window.__qaApp?.duel?.state?.countdown,
      drawn: {...(document.querySelector('[data-vehicle-key]')?.dataset ?? {})}, text: (document.body?.innerText || '').slice(0, 300)})`).catch(() => '');
    throw Error(`${error.message}\nOn screen: ${seen}`);
  }
}

async function parts(context) {
  const want = part => !ONLY.length || ONLY.includes(part);
  if (want('clear') || want('tow')) {
    const road = await roadClear(context);
    if (want('tow')) await tow(context, road);
  }
  if (want('fence')) await fence(context);
  if (want('escort')) await roadFight(context, 'escort', 'town-fuel-escort', 'fuel-truck', 'Fuel Escort: the fuel bowser', {'town.act2.dot-flour': true});
  if (want('raid')) await roadFight(context, 'raid', 'town-truck-raid', 'rat-truck', 'Truck Raid: the Rats\' flatbed', {'town.act2.dot-flour': true, 'town.act2.dot-fire': true});
  const sheet = join(context.outputDir, 'sheet.png');
  await writeSheet(context, sheet, `TOWN-JOBS-2-LOOK${ROUND ? ` round ${ROUND}` : ''}: the town jobs' wrecks, fence, towed van and trucks (browser captures, memory-only saves)`);
  if (ROUND) console.log(`Sheet: ${await publishReviewSheet(context, sheet, 'town-jobs-2-look', ROUND)}`);
}
