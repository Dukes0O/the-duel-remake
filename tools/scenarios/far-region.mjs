// FAR-REGION: the first look at the Far Side. A memory-only browser walk for Claude's look review, and NOT a frame check
// (AGENTS.md rule 8). It opens the yard with the switches far-side-open and far-rain on, starts THE FAR SIDE from the yard's
// bar, and takes pictures from the real game:
//
// - the join, from the driver's seat and from the chase camera: a car driven south through the Scablands tube is stopped the
//   moment before the join and the moment after it (the director's answer of 8 December: if the far mouth's light pops in,
//   the next slice fades it in);
// - coming out of the tunnel into the valley; the Long Bottom's mud; the river at the ford with the mill's yard beyond; the
//   mill's water wheel seen from the track across the river; Maud and Wick from the driver's seat; the Top Pond and its bank.
//
// The valley pictures are in the Far Side's rain, played to full through the rain's QA handle. The report is `far-region.json`
// in the scenario's output folder; with FAR_REGION_SHEET=1 it also makes the sheet at docs/board/looks/far-region/round-N.jpg
// (JPEG, 500 KB at most).
//
// Round 2 (slice 2) adds the far mouth's fade after the join, from the driver's seat: at the join, part way through and
// once it has cleared, each with the veil's darkness as the picture was taken. With FAR_REGION_BEFORE set to a folder of an
// earlier round's pictures (the same names), the sheet sets each picture beside the earlier one, before and after.
//
// Round 3 (slice 3) is the water's: FAR_REGION_ONLY=river-ford,mill-wheel,top-pond with FAR_REGION_BEFORE set to round 2's
// pictures shows the ford, the mill race and the Top Pond from the chase camera, before and after; `big-map` adds the big map
// (M) drawn in the Far Side, with the HUD shown for that one picture.
//
// Round 4 (slice 4) is the Top Pond's bank: FAR_REGION_ONLY=top-pond,pond-from-track,pond-shore with FAR_REGION_BEFORE set to
// a folder of the earlier pictures of those three views.
//
// Round 5 (slice 5) is the ground's cost: FAR_REGION_ONLY=out-of-the-tunnel,long-bottom,river-ford,top-pond, with
// FAR_REGION_BEFORE set to the same views taken on slice 4's code, sets the 4 m meadow beside the 2 m one; pond-from-track and
// pond-shore add the open meadow near at hand.
//
// Round 6 (slice 6) is the reeds' sway: FAR_REGION_ONLY=reeds,top-pond with FAR_REGION_BEFORE set to the same views taken on
// slice 5's code sets the reeds bending in the rain beside the still ones. A still picture shows the lean, not the motion.
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {Script} from 'node:vm';
import {RAIN_LOOK} from '../../src/render/rain-look.js';
import {FAR_JOIN} from '../../src/world/far-side/far-side-join.js';
import {FAR_SIDE_REGION} from '../../src/world/far-side/far-side-region.js';

const A = RAIN_LOOK.arrival;
const RAIN_FULL = Math.max(A.dropsFullAt, A.fallFullAt, A.greyFullAt, A.wetFullAt, A.puddlesFullAt, A.soundFullAt) + 5;
const SHEET_ROUND = 6;

// The valley's views: where the car stands in the Far Side's own frame, which way it faces (0 is south, +z) and the camera.
export const VIEWS = Object.freeze([
  {name: 'out-of-the-tunnel', label: 'Out of the tunnel', x: 0, z: -432, heading: 0, camera: 'chase'},
  {name: 'long-bottom', label: 'The Long Bottom’s mud', x: 92, z: -58, heading: Math.PI / 2, camera: 'chase'},
  {name: 'river-ford', label: 'The river at the ford', x: 6, z: -104, heading: Math.PI / 2, camera: 'chase'},
  {name: 'mill-wheel', label: 'The mill race and its wheel from the track', x: -6, z: -121, heading: Math.PI / 2, camera: 'chase'},
  {name: 'maud-and-wick', label: 'Maud and Wick, driver’s seat', x: 43.2, z: -104.8, heading: 2.31, camera: 'hood'},
  {name: 'top-pond', label: 'The Top Pond and its bank', x: -207, z: 173.8, heading: 2.29, camera: 'chase'},
  // Round 4: from the track's nearest point to the pond, 300 m off and 43 m below it, facing it; and close at its east shore.
  {name: 'pond-from-track', label: 'The Top Pond from the track’s nearest point', x: 78, z: -6, heading: -1.027, camera: 'chase'},
  {name: 'pond-shore', label: 'The Top Pond’s east shore, close', x: -142, z: 158, heading: -1.75, camera: 'chase'},
  // Round 6: the biggest patch of reeds, 9 m off at the pond's south-west shore, from the driver's seat, in the rain.
  {name: 'reeds', label: 'The reeds at the Top Pond’s south-west shore, driver’s seat', x: -202.2, z: 177.2, heading: 2.458, camera: 'hood'},
]);

const evaluate = (context, expression) => { new Script(expression); return context.evaluate(expression); };
const click = (context, selector) => evaluate(context, `(() => {
  const button = document.querySelector(${JSON.stringify(selector)});
  if (!button || button.hidden || button.disabled) throw Error('Missing ' + ${JSON.stringify(selector)});
  button.click(); return true;
})()`);
const pause = ms => new Promise(done => setTimeout(done, ms));

// Puts the car on the ground (or a tube's floor) at a world point, facing `heading`, with `speed` mph.
const PLACE = `window.__farPlace = ({x, z, heading, speed = 0, floor = null}) => {
  const duel = window.__qaApp.duel, s = duel.state, course = duel.course, at = course.nearest(x, z, s.s);
  const y = Number.isFinite(floor) ? floor : course.groundAt(at.s, at.lateral, 1e4).y;
  Object.assign(s, {s: at.s, prevS: at.s, lateral: at.lateral, prevLateral: at.lateral, headingError: heading - course.at(at.s).heading,
    speedMph: speed, yawVelocity: 0, pushVelocity: 0, groundHeight: y, prevGroundHeight: y, _jumpY: y, _verticalSpeed: 0,
    airborne: false, airHeight: 0});
  return {x, z, y};
};`;

async function hold(context) {
  await evaluate(context, `(() => { const s = window.__qaApp.duel.state; s.speedMph = 0; s.yawVelocity = 0; s.pushVelocity = 0;
    window.__qaApp.duel.setInput({throttle: 0, brake: 1, steer: 0}); return true; })()`);
}

// How dark the veil over the mouth ahead is (1 at the join, 0 once cleared).
const VEIL = `(() => { let v = 0; window.__render.scene.traverse(n => { if (/mouth veil$/.test(n.name) && n.visible) v = Math.max(v, n.material.opacity); }); return v; })()`;

// Catches a moment as it passes. The fade after the join runs on the frame clock (at most .05 s a frame), so it takes
// 1.5 s at the laptop's 60 frames a second and many seconds in a slow software renderer. Waiting for a stage from the
// harness (a look every 250 ms, and the pictures before it) missed it on the laptop. This looks after every frame in
// the page itself and pauses the race on the frame the stage is reached, so the veil holds still for its picture
// whatever the frame rate: a paused race steps the fade by nothing. `window.__farCaught` is the moment's record.
const CATCH = `window.__farCatch = (test) => {
  const look = new Function('v', 's', 'return (' + test + ');');
  window.__farCaught = null; window.__qaApp.duel.state.paused = false;
  const frame = () => {
    const s = window.__qaApp.duel.state, v = ${VEIL};
    if (look(v, s)) { s.paused = true; window.__farCaught = {veil: v, join: s.farSideJoin?.count ?? 0}; return; }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return true;
};`;
async function catchMoment(context, test, label) {
  await evaluate(context, `window.__farCatch(${JSON.stringify(test)})`);
  await context.waitFor('window.__farCaught !== null', label, 60000);
  return evaluate(context, 'window.__farCaught');
}

async function picture(context, name, extra = {}) {
  const veil = await evaluate(context, VEIL);
  const file = await context.screenshot(name);
  const frame = await evaluate(context, `(() => { const info = window.__render.renderer.info, s = window.__qaApp.duel.state,
    p = window.__qaApp.duel.course.worldAt(s.s, s.lateral), c = window.__render.camera.position;
    const tunnels = window.__qaApp.duel.course.groundTunnels, bore = tunnels?.tubeAt(c, c.y, .6);
    const host = document.querySelector('[data-frame-ms-p50]')?.dataset ?? {};
    return {draws: info.render.calls, triangles: info.render.triangles, at: {x: p.x, z: p.z, feet: s.groundHeight},
      frame: {fps: Number(host.fps), msP50: Number(host.frameMsP50), cpuMsP50: Number(host.cpuRenderMsP50)},
      camera: {x: c.x, y: c.y, z: c.z, inBore: !!bore, floor: bore?.floor ?? null},
      join: s.farSideJoin ?? null, region: s.weatherRegion ?? null, ground: s.groundRegion ?? null}; })()`);
  return {name, file, ...extra, ...frame, veil: Math.round(veil * 100) / 100};
}

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  const report = {card: 'FAR-REGION', recipe: 'far-region', guideOnly: true, headed: context.headed === true, pictures: []};
  const persist = () => writeFile(join(context.outputDir, 'far-region.json'), JSON.stringify(report, null, 2) + '\n');
  try {
    await context.navigate('/tools/menu-check.html?flags=far-side-open,far-rain&harness=far-region');
    await context.waitFor('window.__qaApp?.duel.state.status==="menu" && !!window.__render', 'memory-only menu', 180000);
    await evaluate(context, `(() => {
      const a = window.__qaApp;
      if (!window.name.startsWith('__duel_qa_tab_v2:') || !Object.getOwnPropertyDescriptor(window, 'localStorage')?.value) throw Error('Memory-only fixture required');
      a.audio.setMuted(true);
      a.profile = {...a.profile, wasteland: {...a.profile.wasteland, version: 1, discoveredGate: true}}; a._saveProfile();
      return true;
    })()`);
    const savedBefore = await evaluate(context, 'JSON.stringify(window.__qaApp.profile)');
    await click(context, '#wasteland-visit');
    await context.waitFor('window.__qaApp?.isYardHomeActive?.()', 'Scablands yard', 300000);
    await click(context, '[data-action="yard-far-side"]');
    await context.waitFor('window.__qaApp?.duel.state.arena?.mode==="world-job" && window.__qaApp.duel.state.status==="racing" && window.__qaApp.visualReady', 'the Far Side drive', 300000);
    await context.waitFor(`(() => { const found = {}; window.__render.scene.traverse(n => { if (n.name === 'The Scablands' || n.name === 'The Far Side') found[n.name] = n.userData.assetStatus; });
      return found['The Scablands'] === 'ready' && found['The Far Side'] === 'ready'; })()`, 'the Scablands and the Far Side art', 300000);
    report.job = await evaluate(context, 'window.__qaApp.duel.state.arena.worldJob.definition.id');
    await evaluate(context, PLACE);
    await evaluate(context, CATCH);
    // Only the 3D view is in the pictures: the HUD and captions are hidden.
    await evaluate(context, `(() => { const style = document.createElement('style'); style.id = 'far-region-only-3d'; style.textContent = 'body *{visibility:hidden !important} canvas{visibility:visible !important}'; document.head.appendChild(style); return true; })()`);
    await evaluate(context, 'window.__rain?.stop()');

    // The join: drive south through the Scablands tube at 40 mph and stop just before the join, then just after it.
    const join = FAR_JOIN;
    const tubeFloor = z => join.scablands.mouth.y - (z - join.scablands.mouth.z) * .1;
    // FAR_REGION_ONLY=join (or a view's name, comma separated) takes only those pictures, for a quicker look while fixing.
    const only = (process.env.FAR_REGION_ONLY || '').split(',').filter(Boolean), wanted = name => !only.length || only.includes(name);
    for (const camera of wanted('join') ? ['hood', 'chase'] : []) {
      await evaluate(context, `window.__qaApp.setCamera(${JSON.stringify(camera)})`);
      for (const moment of ['before', 'after']) {
        const startZ = join.scablands.join.z - (moment === 'before' ? 26 : 14);
        await evaluate(context, `window.__farPlace({x: ${join.scablands.mouth.x}, z: ${startZ}, heading: 0, speed: 40, floor: ${tubeFloor(startZ)}})`);
        const target = moment === 'before' ? 'window.__qaApp.duel.course.worldAt(s.s, s.lateral).z > ' + (join.scablands.join.z - 4)
          : '(s.farSideJoin?.count ?? 0) > ' + await evaluate(context, 'window.__qaApp.duel.state.farSideJoin?.count ?? 0');
        await evaluate(context, `window.__qaApp.duel.setInput({throttle: .4, brake: 0, steer: 0})`);
        // The race pauses on the frame the car reaches the moment, so the veil is still dark in the picture just after.
        await catchMoment(context, target, `the car ${moment} the join`);
        await hold(context);
        await pause(900);
        report.pictures.push(await picture(context, `far-region-join-${moment}-${camera}`, {view: `join-${moment}`, camera,
          label: `${moment === 'before' ? 'Before' : 'Just after'} the join, ${camera === 'hood' ? 'driver’s seat' : 'chase camera'}`}));
        await persist();
        // The far mouth's fade, from the driver's seat: part way through, and cleared.
        if (moment === 'after' && camera === 'hood') for (const [stage, until] of [['part way', 'v < .7 && v > .15'], ['cleared', 'v === 0']]) {
          const caught = await catchMoment(context, until, `the veil ${stage}`);
          const shot = await picture(context, `far-region-fade-${stage.replace(' ', '-')}`, {view: `fade-${stage}`, camera,
            label: `The far mouth after the join, ${stage}`, caught: Math.round(caught.veil * 1000) / 1000});
          // The paused race holds the veil: the picture shows the stage that was caught, not a later one.
          if (Math.abs(shot.veil - caught.veil) > .006) throw Error(`The veil moved on after it was caught (${caught.veil} to ${shot.veil})`);
          report.pictures.push(shot);
          await persist();
        }
        await evaluate(context, 'window.__qaApp.duel.state.paused = false');
      }
    }

    // The valley, in its rain.
    const origin = FAR_SIDE_REGION.origin;
    for (const view of VIEWS.filter(row => wanted(row.name))) {
      await evaluate(context, `window.__qaApp.setCamera(${JSON.stringify(view.camera)})`);
      const floor = view.name === 'out-of-the-tunnel' ? join.farSide.mouth.y - (view.z + 420) * .1 : null;
      await evaluate(context, `window.__farPlace({x: ${origin.x + view.x}, z: ${origin.z + view.z}, heading: ${view.heading}${floor === null ? '' : `, floor: ${floor}`}})`);
      await hold(context);
      await pause(400);
      if (await evaluate(context, '!!window.__rain')) {
        await evaluate(context, `window.__rain.start('far-side')`);
        await evaluate(context, `window.__rain.advance(${RAIN_FULL})`);
        // The software browser draws the valley slowly, and the rain lays its wet ground a little each frame.
        await context.waitFor('(() => { const r = window.__rain.status(); return r.tiles === 0 || r.tilesReady === r.tiles; })()', 'the wet ground laid', 600000);
      }
      await pause(1500);
      report.pictures.push(await picture(context, `far-region-${view.name}`, {view: view.name, camera: view.camera, label: view.label}));
      await persist();
    }
    // The big map (M) in the Far Side (slice 3): the whole valley, with the car at the mill and the way home beside it. The
    // page is shown whole for this one picture, and the map is closed again after it.
    if (wanted('big-map')) {
      await evaluate(context, `window.__farPlace({x: ${origin.x + 40}, z: ${origin.z - 104}, heading: ${Math.PI / 2}})`);
      await hold(context);
      // The harness's own panels (test saves, frame samples) are not the game's, and are hidden for the picture.
      await evaluate(context, `(() => { document.getElementById('far-region-only-3d').disabled = true;
        const style = document.createElement('style'); style.id = 'far-region-no-qa'; style.textContent = '.qa-temporary-saves, body > details {display: none !important}';
        document.head.appendChild(style);
        document.dispatchEvent(new KeyboardEvent('keydown', {code: 'KeyM', key: 'm', bubbles: true})); return true; })()`);
      await context.waitFor(`(() => { const map = document.querySelector('.world-hud-map'); return !!map && !map.hidden && map.querySelector('header b')?.textContent === 'THE FAR SIDE'; })()`, 'the big map of the Far Side', 60000);
      await pause(1500);
      report.pictures.push({...await picture(context, 'far-region-big-map', {view: 'big-map', camera: 'map', label: 'The big map (M) in the Far Side'}),
        mapWords: await evaluate(context, `(() => { const map = document.querySelector('.world-hud-map'); return {title: map.querySelector('header b').textContent,
          ways: map.querySelector('.world-hud-ways').textContent, label: map.querySelector('canvas').getAttribute('aria-label')}; })()`)});
      await persist();
      await evaluate(context, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', {code: 'Escape', key: 'Escape', bubbles: true}));
        document.getElementById('far-region-no-qa').remove(); document.getElementById('far-region-only-3d').disabled = false; return true; })()`);
    }
    await evaluate(context, 'window.__rain?.stop()');
    report.savedUnchanged = savedBefore === await evaluate(context, 'JSON.stringify(window.__qaApp.profile)');
    if (process.env.FAR_REGION_SHEET === '1') report.sheet = await makeSheet(context, report.pictures);
    await persist();
  } catch (error) {
    report.failure = error.message; await persist(); throw error;
  }
}

// The sheet: every picture named, as a JPEG of 500 KB or less. With an earlier round's pictures (FAR_REGION_BEFORE), each
// picture that has one stands beside it, before then after, two pairs to a row; the pictures with none follow.
async function makeSheet(context, rows) {
  const before = process.env.FAR_REGION_BEFORE || null, cells = [];
  const veiled = row => row.view?.startsWith('fade') || row.view === 'join-after' && row.camera === 'hood' ? ` (veil ${row.veil.toFixed(2)})` : '';
  const singles = [];
  for (const row of rows) {
    const earlier = before ? join(before, `${row.name}.png`) : null;
    const has = earlier ? await readFile(earlier).then(() => true, () => false) : false;
    if (has) cells.push({file: earlier, label: `Round ${SHEET_ROUND - 1}: ${row.label}`},
      {file: row.file, label: `Round ${SHEET_ROUND}: ${row.label}${veiled(row)}`});
    else singles.push({file: row.file, label: `${before ? `Round ${SHEET_ROUND}: ` : ''}${row.label}${veiled(row)}`});
  }
  cells.push(...singles);
  const columns = before ? 4 : 3, cell = before ? {width: 480, height: 270} : {width: 640, height: 360}, lines = Math.ceil(cells.length / columns);
  await evaluate(context, 'window.__sheet = {images: []}');
  for (const row of cells) {
    const base64 = (await readFile(row.file)).toString('base64');
    await context.evaluate(`(async () => { const image = new Image(); image.src = 'data:image/png;base64,${base64}'; await image.decode(); window.__sheet.images.push(image); return true; })()`);
  }
  const names = cells.map(row => row.label);
  const data = await evaluate(context, `(() => {
    const names = ${JSON.stringify(names)}, cell = ${JSON.stringify(cell)}, canvas = document.createElement('canvas');
    canvas.width = cell.width * ${columns}; canvas.height = cell.height * ${lines};
    const g = canvas.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, canvas.width, canvas.height);
    window.__sheet.images.forEach((image, index) => {
      const x = (index % ${columns}) * cell.width, y = Math.floor(index / ${columns}) * cell.height;
      g.drawImage(image, x, y, cell.width, cell.height);
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, y + cell.height - 22, cell.width, 22);
      g.fillStyle = '#fff'; g.font = '13px sans-serif'; g.fillText(names[index], x + 8, y + cell.height - 7);
      g.strokeStyle = '#111'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, cell.width - 2, cell.height - 2);
    });
    for (let quality = .86; quality >= .4; quality -= .06) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.length * .75 <= 480000) return url;
    }
    return canvas.toDataURL('image/jpeg', .4);
  })()`);
  const buffer = Buffer.from(data.split(',')[1], 'base64');
  if (buffer.length > 500 * 1024) throw Error('The sheet is over 500 KB: ' + buffer.length);
  const folder = new URL('../../docs/board/looks/far-region/', import.meta.url);
  await mkdir(folder, {recursive: true});
  await writeFile(new URL(`round-${SHEET_ROUND}.jpg`, folder), buffer);
  return {file: `docs/board/looks/far-region/round-${SHEET_ROUND}.jpg`, bytes: buffer.length, before};
}
