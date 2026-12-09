// WHEEL-COURSES look sheet: Skylark Downs from the chase camera at the start, over The Brow, at the Dew Pond braking
// point and through Beacon, the fastest corner. An eight-car Grand Prix on Medium, the player's car driven by the
// racing-line test driver; memory-only saves; render never writes race state. The first lap must be clean.
// SKYLARK_LOOK_ROUND=<n> also writes the sheet to docs/board/looks/wheel-courses/round-<n>.jpg.
// SKYLARK_LOOK_BEFORE=<folder> puts an earlier round's Beacon and Dew Pond pictures (skylark-beacon.png and
// skylark-dew-pond.png in that folder) beside this round's, before on the left, labelled with SKYLARK_LOOK_BEFORE_LABEL.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {nativeBundle} from './p4-panorama.mjs';
import {publishReviewSheet} from './review-sheet.mjs';

const ROUND = Number(process.env.SKYLARK_LOOK_ROUND || 0);
const BEFORE = process.env.SKYLARK_LOOK_BEFORE || '', BEFORE_LABEL = process.env.SKYLARK_LOOK_BEFORE_LABEL || 'before';
const COMPARED = ['beacon', 'dew-pond'];
// `before` is how far short of the place the car is when the picture is taken.
const VIEWS = [
  {name: 'start', label: 'Start: the grid on Paddock Straight'},
  {name: 'brow', label: 'The Brow: over the crest on Downs Straight', piece: 'Downs Straight', share: .5, before: 15},
  {name: 'dew-pond', label: 'Dew Pond: braking into the hairpin, its tyre wall beyond', piece: 'Dew Pond', share: 0, before: 40},
  {name: 'beacon', label: 'Beacon: the fastest corner, from the top of Mast Rise, the mast beyond', piece: 'Beacon', share: 0, before: 60},
];

async function writeSheet(context, path, title, shots) {
  const data = await Promise.all(shots.map(async shot => ({label: shot.label, data: 'data:image/png;base64,' + (await readFile(shot.path)).toString('base64')})));
  const png = await context.evaluate(`(async () => {
    const shots = ${JSON.stringify(data)}, c = document.createElement('canvas'), w = 960, h = 540, cols = 2;
    c.width = w * cols; c.height = 48 + Math.ceil(shots.length / cols) * (h + 34);
    const x = c.getContext('2d'); x.fillStyle = '#14191a'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#eadabc'; x.font = '24px sans-serif'; x.fillText(${JSON.stringify(title)}, 16, 32);
    for (let i = 0; i < shots.length; i++) {
      const im = new Image(); im.src = shots[i].data; await im.decode();
      const left = (i % cols) * w, top = 48 + Math.floor(i / cols) * (h + 34);
      x.drawImage(im, left + 4, top, w - 8, h);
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
    for (const view of VIEWS) {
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
    // With an earlier round to compare: each compared view's earlier picture, then this round's, then the rest.
    if (BEFORE) {
      const now = new Map(VIEWS.map((view, i) => [view.name, shots[i]])), paired = [];
      for (const name of COMPARED) {
        const view = VIEWS.find(item => item.name === name), path = join(BEFORE, `skylark-${name}.png`);
        await readFile(path);
        paired.push({label: `${view.label}, ${BEFORE_LABEL}`, path}, {...now.get(name), label: `${now.get(name).label}, now`});
      }
      shots.splice(0, shots.length, ...paired, ...VIEWS.filter(view => !COMPARED.includes(view.name)).map(view => now.get(view.name)));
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
