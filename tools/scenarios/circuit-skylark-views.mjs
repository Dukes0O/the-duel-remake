// WHEEL-COURSES look sheet: Skylark Downs from the chase camera at the start, over The Brow, at the Dew Pond braking
// point and through Beacon, the fastest corner. An eight-car Grand Prix on Medium, the player's car driven by the
// racing-line test driver; memory-only saves; render never writes race state. The first lap must be clean.
// SKYLARK_LOOK_ROUND=<n> also writes the sheet to docs/board/looks/wheel-courses/round-<n>.jpg.
// The sheet also carries a zoomed crop of the nearest clump of old beeches the chase camera sees whole, with no other
// tree in front of it, on the lap (through Long Acre, 497 m off): the same frame, with the camera drawing only the part round the clump at the
// frame's full size (`setViewOffset`), beside a drawn guide to an open-grown beech's shape, because no photograph
// of a beech is in our art (docs/board/cards/WHEEL-COURSES.md, "Claude answers, 9 December 2026").
// SKYLARK_LOOK_BEFORE=<folder> puts an earlier round's pictures of the compared places (skylark-<place>.png in that
// folder) beside this round's, before on the left, labelled with SKYLARK_LOOK_BEFORE_LABEL. The compared places are
// SKYLARK_LOOK_COMPARE (names from VIEWS, with commas), Beacon and Dew Pond when it is not set.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {nativeBundle} from './p4-panorama.mjs';
import {publishReviewSheet} from './review-sheet.mjs';

const ROUND = Number(process.env.SKYLARK_LOOK_ROUND || 0);
const BEFORE = process.env.SKYLARK_LOOK_BEFORE || '', BEFORE_LABEL = process.env.SKYLARK_LOOK_BEFORE_LABEL || 'before';
const COMPARED = (process.env.SKYLARK_LOOK_COMPARE || 'beacon,dew-pond').split(',');
// `before` is how far short of the place the car is when the picture is taken.
const VIEWS = [
  {name: 'start', label: 'Start: the grid on Paddock Straight'},
  {name: 'brow', label: 'The Brow: over the crest on Downs Straight', piece: 'Downs Straight', share: .5, before: 15},
  {name: 'dew-pond', label: 'Dew Pond: braking into the hairpin, its tyre wall beyond', piece: 'Dew Pond', share: 0, before: 40},
  {name: 'beacon', label: 'Beacon: the fastest corner, from the top of Mast Rise, the mast beyond', piece: 'Beacon', share: 0, before: 60},
];
if (COMPARED.some(name => !VIEWS.some(view => view.name === name))) throw Error(`SKYLARK_LOOK_COMPARE names a place not in VIEWS: ${COMPARED}`);

// The nearest clump of three or more old beeches (mature trees taller than the kit, within 35 m of each other) whose
// every tree stands whole inside the frame, from foot to crown top and a third of its height either side, with no
// other tree in front of it: its box on the screen in pixels, its distance and its trees' heights. Null when none is.
const CLUMP_IN_VIEW = `(() => {
  const course = window.__qaApp.duel.course, camera = window.__render.camera, width = innerWidth, height = innerHeight;
  camera.updateMatrixWorld(true);
  const right = camera.position.clone().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize(), point = camera.position.clone();
  const clumps = [];
  for (const tree of course.features.trees.filter(item => item.mature && item.scale > 1)) {
    const near = clumps.find(clump => clump.some(other => Math.hypot(other.x - tree.x, other.z - tree.z) < 35));
    if (near) near.push(tree); else clumps.push([tree]);
  }
  // Nothing stands in front of it: no other tree's crown (taken at its largest drawn size) crosses the line from the
  // camera to the middle of any of the clump's crowns.
  const eye = camera.position, clear = clump => clump.every(tree => {
    const tall = tree.scale * 7.477, dx = tree.x - eye.x, dz = tree.z - eye.z, d2 = dx * dx + dz * dz, dy = tree.y + .55 * tall - eye.y;
    return course.features.trees.every(other => {
      if (clump.includes(other)) return true;
      const along = ((other.x - eye.x) * dx + (other.z - eye.z) * dz) / d2;
      if (along <= 0 || along >= .97) return true;
      const high = other.scale * 7.477 * 1.15;
      return Math.hypot(eye.x + dx * along - other.x, eye.z + dz * along - other.z) >= .42 * high ||
        Math.abs(eye.y + dy * along - other.y - .55 * high) >= .5 * high;
    });
  });
  let best = null;
  for (const clump of clumps.filter(item => item.length >= 3)) {
    let left = Infinity, top = Infinity, rightmost = -Infinity, bottom = -Infinity, whole = true;
    for (const tree of clump) {
      const tall = tree.scale * 7.477;
      for (const [side, up] of [[0, 0], [0, 1], [-1, .5], [1, .5]]) {
        point.set(tree.x + right.x * side * tall / 3, tree.y + up * tall, tree.z + right.z * side * tall / 3).project(camera);
        if (point.z > 1 || point.z < -1) { whole = false; continue; }
        const px = (point.x + 1) / 2 * width, py = (1 - point.y) / 2 * height;
        if (px < width * .02 || px > width * .98 || py < height * .02 || py > height * .98) whole = false;
        left = Math.min(left, px); rightmost = Math.max(rightmost, px); top = Math.min(top, py); bottom = Math.max(bottom, py);
      }
    }
    if (!whole || !clear(clump)) continue;
    const distance = Math.min(...clump.map(tree => Math.hypot(tree.x - camera.position.x, tree.z - camera.position.z)));
    if (!best || distance < best.distance) best = {box: {x: left, y: top, width: rightmost - left, height: bottom - top},
      distance: Math.round(distance), trees: clump.length,
      tallest: Math.round(Math.max(...clump.map(tree => tree.scale * 7.477))), shortest: Math.round(Math.min(...clump.map(tree => tree.scale * 7.477)))};
  }
  return best;
})()`;

// Through Long Acre the road turns towards a clump on a swell: the one place on the lap where the chase camera sees
// a clump whole with no tree in front of it.
const CLUMP_STOP = {name: 'clump', piece: 'Long Acre 1', share: .3, before: 0};
// Drive on a frame at a time until a clump of old beeches stands whole and clear in the frame within 520 m, then draw
// the same frame again with the camera showing only the part round it, at the frame's full size, and put it back.
async function zoomOnClump(context) {
  for (let step = 0; step < 240; step++) {
    const found = await context.evaluate(`(() => { const s = window.__qaApp.duel.state, before = JSON.stringify(s);
      window.__render.renderFrame(); if (JSON.stringify(s) !== before) throw Error('Render wrote race state');
      return ${CLUMP_IN_VIEW}; })()`);
    if (found && found.distance <= 520) {
      const zoom = await context.evaluate(`(() => {
        const box = ${JSON.stringify(found.box)}, camera = window.__render.camera, width = innerWidth, height = innerHeight;
        const h = Math.max(box.height * 1.8, box.width * 1.8 * height / width), w = h * width / height;
        const x = Math.max(0, Math.min(width - w, box.x + box.width / 2 - w / 2));
        const y = Math.max(0, Math.min(height - h, box.y + box.height / 2 - h / 2)), zoom = height / h;
        // The frame as drawn, then the same camera, scene and passes drawn again showing only the part round the
        // clump: the chase camera's own frame code is not run again, because it turns the camera to keep the car in
        // the picture.
        const s = window.__qaApp.duel.state, before = JSON.stringify(s);
        // Read back in the same task, before the page's own next frame draws over it.
        camera.setViewOffset(width * zoom, height * zoom, x * zoom, y * zoom, width, height);
        let data;
        try { window.__render.composer.render(); data = window.__render.renderer.domElement.toDataURL('image/png'); }
        finally { camera.clearViewOffset(); camera.updateProjectionMatrix(); }
        if (JSON.stringify(s) !== before) throw Error('Render wrote race state');
        return {zoom, data};
      })()`);
      const path = join(context.outputDir, 'skylark-clump.png');
      await writeFile(path, Buffer.from(zoom.data.split(',')[1], 'base64'));
      const kmh = await context.evaluate(`(() => { window.__render.renderFrame();
        return Math.round(window.__qaApp.duel.state.speedMph * 1.609344); })()`);
      return {...found, zoom: zoom.zoom, path, kmh};
    }
    await context.evaluate(`(() => { const a = window.__qaApp; for (let i = 0; i < 6; i++) a.advance(1/60, 1/60); })()`);
  }
  throw Error('No clump of old beeches stood whole and clear in the chase camera through Long Acre');
}

async function writeSheet(context, path, title, shots) {
  const data = await Promise.all(shots.map(async shot => ({label: shot.label, guide: !!shot.guide,
    data: shot.guide ? null : 'data:image/png;base64,' + (await readFile(shot.path)).toString('base64')})));
  const png = await context.evaluate(`(async () => {
    const shots = ${JSON.stringify(data)}, c = document.createElement('canvas'), w = 960, h = 540, cols = 2;
    c.width = w * cols; c.height = 48 + Math.ceil(shots.length / cols) * (h + 34);
    const x = c.getContext('2d'); x.fillStyle = '#14191a'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#eadabc'; x.font = '24px sans-serif'; x.fillText(${JSON.stringify(title)}, 16, 32);
    // A drawn guide to an old beech's shape, not a photograph: a full, rounded dome as broad as two thirds of the
    // tree's height, its crown low on the trunk at a clump's edge (left) and from a third of the height (right).
    const guide = (left, top) => {
      const sky = x.createLinearGradient(0, top, 0, top + h);
      sky.addColorStop(0, '#b9c8d2'); sky.addColorStop(.72, '#e2e6e2'); sky.addColorStop(.72, '#6f8a4e'); sky.addColorStop(1, '#58703c');
      x.fillStyle = sky; x.fillRect(left + 4, top, w - 8, h);
      const ground = top + h * .72;
      const tree = (cx, tall, base) => {
        const half = tall / 3, centre = ground - (tall + base) / 2, reach = (tall - base) / 2;
        x.fillStyle = '#6b6862'; x.fillRect(cx - tall * .018, ground - base - tall * .2, tall * .036, base + tall * .2);
        const outline = [];
        for (let k = 0; k <= 72; k++) {
          const a = k / 72 * Math.PI * 2, t = -Math.cos(a), power = t > 0 ? 2.6 : 2.1;
          const lump = 1 + .06 * Math.sin(a * 9 + 1) + .04 * Math.sin(a * 17 + 2);
          const r = half * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), power)), 1 / power) * lump * Math.sign(Math.sin(a) || 1);
          outline.push([cx + r, centre - t * reach * lump]);
        }
        const shade = x.createRadialGradient(cx - half * .35, centre - reach * .45, half * .1, cx, centre, half * 1.3);
        shade.addColorStop(0, '#5c7a3a'); shade.addColorStop(.55, '#3a5326'); shade.addColorStop(1, '#1f3119');
        x.fillStyle = shade; x.beginPath(); outline.forEach(([px, py], k) => k ? x.lineTo(px, py) : x.moveTo(px, py)); x.fill();
        x.strokeStyle = '#eadabc'; x.lineWidth = 1.5; x.setLineDash([6, 5]);
        x.beginPath(); x.moveTo(cx - half, ground + 14); x.lineTo(cx + half, ground + 14); x.stroke();
        x.beginPath(); x.moveTo(cx + half + 16, ground); x.lineTo(cx + half + 16, ground - tall); x.stroke(); x.setLineDash([]);
        x.fillStyle = '#14191a'; x.font = '16px sans-serif';
        x.fillText('2/3 H across', cx - 46, ground + 34); x.fillText('H', cx + half + 22, ground - tall / 2);
      };
      tree(left + w * .3, h * .62, h * .62 * .125); tree(left + w * .7, h * .62, h * .62 * .33);
      x.fillStyle = '#14191a'; x.font = '18px sans-serif';
      x.fillText('drawn guide, not a photograph (no photograph of a beech is in our art)', left + 16, top + 28);
    };
    for (let i = 0; i < shots.length; i++) {
      const left = (i % cols) * w, top = 48 + Math.floor(i / cols) * (h + 34);
      if (shots[i].guide) guide(left, top);
      else {
        const im = new Image(); im.src = shots[i].data; await im.decode();
        x.drawImage(im, left + 4, top, w - 8, h);
      }
      x.fillStyle = '#fff'; x.font = '18px sans-serif'; x.fillText(shots[i].label, left + 10, top + h + 24);
    }
    return c.toDataURL('image/png'); })()`);
  await writeFile(path, Buffer.from(png.split(',')[1], 'base64'));
}

export async function run(context) {
  const report = {passed: false, captures: []}, shots = [];
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  try {
    await context.navigate('/tools/menu-check.html?flags=grand-prix,skylark-downs');
    await context.waitFor('window.__qaApp?.visualReady && !!window.__render', 'memory-only menu', 60000);
    await context.evaluate(await nativeBundle());
    report.setup = await context.evaluate(`(() => {
      const a = window.__qaApp;
      if (!Object.getOwnPropertyDescriptor(window, 'localStorage')?.value || !window.name.startsWith('__duel_qa_tab_v2:'))
        throw Error('Memory-only QA required');
      window.__panQa.ownTestCourses(a); a.audio.setMuted(true); a.setGraphicsQuality('high');
      const stage = [...document.querySelector('#scene-select').options].map(o => Number(o.value))
        .find(i => a.getMenuCourse(i)?.def.id === 'skylark-downs');
      if (!Number.isSafeInteger(stage)) throw Error('Skylark Downs is not in the menu with its switch on');
      if (!a.startCampaign({mode: 'grandprix', startStage: stage, car: 'falcone_f42', seed: 1989, fieldSeed: 1000,
        cpuDifficulty: 'medium', difficulty: 'casual'})) throw Error('Native Grand Prix start rejected');
      a.stop();
      if (a.duel.state.opponents.length !== 7 || a.duel.state.lapsTotal !== 3 || a.duel.state.traffic.length)
        throw Error('Expected an eight-car, three-lap Grand Prix with no traffic');
      a.autopilot = true; a._scriptedCrashDone = true; a.inspectionCamera = null; a.cameraMode = 'chase';
      window.__panQa.useRacingLine(a, .95); a.onFrame?.(a.duel.state, 0);
      document.head.insertAdjacentHTML('beforeend', '<style>details,#overlay,.rear-view-frame{display:none!important}</style>');
      return {course: a.duel.course.def.id, length: a.duel.course.length, field: 8, storage: 'memory-only'};
    })()`);
    await context.waitFor('(()=>{window.__render.renderFrame();return window.__qaApp.visualReady && document.querySelector("#view3d").dataset.trackKitAsset==="ready";})()', 'existing kits ready', 90000);
    for (const view of [...VIEWS.slice(0, 3), CLUMP_STOP, VIEWS[3]]) {
      const target = view.piece ? await context.evaluate(`(() => {
        const c = window.__qaApp.duel.course, v = ${JSON.stringify(view)}, p = c.script.pieces.find(row => row.name === v.piece);
        return p.s0 + (p.s1 - p.s0) * v.share - v.before;
      })()`) : null;
      if (target === null) {
        // The grid, a moment into the countdown, the field lined up ahead.
        await context.evaluate(`(() => { const a = window.__qaApp; for (let i = 0; i < 30 && a.duel.state.status === 'countdown'; i++) a.advance(1/60, 1/60); })()`);
      } else {
        for (let batch = 0; batch < 60; batch++) {
          const reached = await context.evaluate(`(() => {
            const a = window.__qaApp, s = a.duel.state;
            for (let i = 0; i < 600 && s.s < ${target} && ['countdown','racing'].includes(s.status); i++) a.advance(1/60, 1/60);
            return s.s >= ${target};
          })()`);
          if (reached) break;
          if (batch === 59) throw Error('The test driver did not reach ' + view.name);
        }
      }
      if (view === CLUMP_STOP) {
        report.clump = await zoomOnClump(context);
        continue;
      }
      const meta = await context.evaluate(`(() => {
        const a = window.__qaApp, s = a.duel.state;
        if (a.inspectionCamera || a.cameraMode !== 'chase') throw Error('The chase camera is required');
        const before = JSON.stringify(s); window.__render.renderFrame(); window.__render.renderFrame();
        if (JSON.stringify(s) !== before) throw Error('Render wrote race state');
        return {s: Math.round(s.s), status: s.status, kmh: Math.round(s.speedMph * 1.609344), seconds: +s.stageTimeSec.toFixed(1),
          crashes: s.stageCrashes, airborne: s.airborne === true};
      })()`);
      const path = await context.screenshot('skylark-' + view.name);
      shots.push({label: `${view.label} (${meta.kmh} km/h)`, path});
      report.captures.push({name: view.name, ...meta});

    }
    // Drive on to the end of the first lap: no crash and no reset for the player's car.
    report.firstLap = await context.evaluate(`(() => {
      const a = window.__qaApp, s = a.duel.state;
      for (let i = 0; i < 60*240 && s.completedLaps < 1 && ['countdown','racing'].includes(s.status); i++) a.advance(1/60, 1/60);
      if (s.completedLaps < 1 || s.stageCrashes || s.boundaryResets) throw Error('The first lap was not clean: ' + JSON.stringify({laps: s.completedLaps, crashes: s.stageCrashes, resets: s.boundaryResets}));
      return {laps: s.completedLaps, lapSeconds: +s.lapTimes[0].toFixed(1), crashes: s.stageCrashes, resets: s.boundaryResets};
    })()`);
    // The clump, zoomed, beside the drawn guide, ahead of the four places.
    {
      const {trees, distance, tallest, shortest, zoom, path, kmh} = report.clump;
      shots.unshift({label: `${trees} old beeches through Long Acre (${kmh} km/h), ${distance} m off, ${shortest} to ${tallest} m tall, zoomed ${zoom.toFixed(1)} times`, path},
        {label: 'Drawn guide, not a photograph: an open-grown beech, a full, rounded dome two thirds as broad as it is tall', guide: true});
    }
    // With an earlier round to compare: each compared view's earlier picture, then this round's, then the rest.
    if (BEFORE) {
      const now = new Map(VIEWS.map((view, i) => [view.name, shots[i + 2]])), paired = [];
      for (const name of COMPARED) {
        const view = VIEWS.find(item => item.name === name), path = join(BEFORE, `skylark-${name}.png`);
        await readFile(path);
        paired.push({label: `${view.label}, ${BEFORE_LABEL}`, path}, {...now.get(name), label: `${now.get(name).label}, now`});
      }
      shots.splice(2, shots.length - 2, ...paired, ...VIEWS.filter(view => !COMPARED.includes(view.name)).map(view => now.get(view.name)));
    }
    const sheet = join(context.outputDir, 'sheet.png');
    await writeSheet(context, sheet, `WHEEL-COURSES${ROUND ? ` round ${ROUND}` : ''}: Skylark Downs from the chase camera (eight-car Grand Prix on Medium, memory-only saves)`, shots);
    if (ROUND) report.published = await publishReviewSheet(context, sheet, 'wheel-courses', ROUND);
    report.passed = true;
  } finally {
    await writeFile(join(context.outputDir, 'skylark-views.json'), JSON.stringify(report, null, 2) + '\n');
  }
  console.log(`Skylark Downs: four chase-camera views and a clean first lap (${report.firstLap.lapSeconds} s). Memory-only saves.`);
}
