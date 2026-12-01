import {missionBoardMarkup} from '../../src/story/mission-board-ui.js';
// One memory-only look: the actual view and HUD, with a frozen full-board record.
// This is an art fixture, not a claim that all these offers open in one sitting.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {BOARD_PLACE} from '../../src/story/mission-board-places.js';
import {MISSION_NOTES} from '../../src/story/mission-board.js';
import {pageSource as roam} from './open-roam.mjs';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,mission-board,warlord-cards&harness=look-mission-board');
  await context.waitFor(roam('prepare'), 'memory player', 90000);
  await context.waitFor(roam('control', 'wasteland-visit'), 'yard button', 90000);
  await context.evaluate(roam('control', 'wasteland-visit', true));
  await context.waitFor('window.__qaApp.isYardHomeActive()', 'yard', 90000);
  await context.evaluate(source(() => {
    const app = window.__qaApp;
    const quality = document.querySelector('#graphics-quality'); quality.value = 'performance';
    quality.dispatchEvent(new Event('change', {bubbles: true}));
    if (!app.startOpenRoam()) throw Error('Could not start open roam');
    app.stop();
    Object.assign(app.duel.state, {status: 'racing', countdown: 0, paused: false});
  }));
  const fixture = {version: 1, serial: 9, entries: {}, notices: []};
  const ids = ['night-1', 'night-2', 'scablands', 'ground', 'timber', 'rats', 'kiosk', 'water', 'deeds'];
  for (const [i, id] of ids.entries()) {
    if (!MISSION_NOTES.some(row => row.id === id)) throw Error('Unknown fixture note: ' + id);
    fixture.entries[id] = {status: i < 6 ? 'pinned' : 'carried', order: i + 1, sitting: 0, seen: i % 2 === 1, announced: true, told: i >= 6};
  }
  await context.evaluate(source((record, at) => {
    if (!window.name.startsWith('__duel_qa_tab_v2:')) throw Error('Memory-only saves required');
    const app = window.__qaApp, state = app.duel.state, job = state.arena.worldJob;
    app.stop(); app.audio.setMuted(true);
    job.open.world.missionBoard = record; job.open.parts.missionBoard = {on: true};
    // The lighting hook reads a brand step. No rule ticks run in this frozen look.
    job.job.steps = [{...job.job.steps[job.job.stepIndex], brand: true}]; job.job.stepIndex = 0;
    job.job.stepState.dusk = 0;
    const pose = app.duel.course.nearest(at.x, at.z + 18);
    Object.assign(state, {s: pose.s, prevS: pose.s, lateral: pose.lateral, prevLateral: pose.lateral, speedMph: 0});
    if (state.fighter) Object.assign(state.fighter, {x: at.x, z: at.z + 5});
    const style = document.createElement('style'); style.id = 'mission-look-ui';
    style.textContent = 'body *{visibility:hidden!important} #view3d canvas{visibility:visible!important} .rear-view-frame{display:none!important}';
    document.head.appendChild(style);
    window.__missionLookDt = 0;
    const frame = () => { if (app.running) return; app.onFrame(state, window.__missionLookDt); requestAnimationFrame(frame); };
    frame();
  }, fixture, BOARD_PLACE));
  await context.waitFor("window.__qaApp.visualReady && window.__render.scene.getObjectByName('tin-town-mission-board')?.visible", 'live board drawing', 120000);
  const report = {card: 'MISSION-BOARD-LOOK', memoryOnly: true, quality: 'performance', pictures: [], fixture};
  const place = async (distance, dusk) => context.evaluate(source((at, distance, dusk) => {
    const app = window.__qaApp, land = window.__render.scene.getObjectByName('The Scablands');
    const y = land.userData.drawnGroundHeightAt(at.x, at.z);
    app.duel.state.arena.worldJob.job.stepState.dusk = dusk ? 1 : 0;
    app.inspectionCamera = {position: [at.x - (distance > 10 ? 6 : .3), y + 1.65, at.z + distance], target: [at.x, y + 1.65, at.z]};
    return app.inspectionCamera;
  }, BOARD_PLACE, distance, dusk));
  for (const dusk of [false, true]) for (const distance of [4.3, 18]) {
    const name = `${dusk ? 'dusk' : 'day'}-${distance > 10 ? 'road' : 'near'}`;
    const camera = await place(distance, dusk);
    // Presentation time can settle sky and shaders without advancing rules or the wind clock.
    await context.waitFor(`document.querySelector('#view3d')?.dataset.evening === '${dusk ? '1.00' : '0'}' && document.querySelector('#view3d')?.dataset.warmupStatus === 'ready'`, name + ' light', 120000);
    await new Promise(resolve => setTimeout(resolve, 3200));
    await context.screenshot(name); report.pictures.push({name, camera});
  }
  await place(4.3, false);
  await context.evaluate(source(() => {
    document.querySelector('#mission-look-ui').textContent = 'body > details{display:none!important}';
    window.__qaApp.duel.state.onFoot = false;
    window.__qaApp.duel.state.arena.worldJob.job.steps[0].brand = false;
  }));
  await new Promise(resolve => setTimeout(resolve, 500));
  await context.screenshot('pocket');
  report.pocket = await context.evaluate(source(() => {
    const nodes = [...document.querySelectorAll('.mission-pocket-note')];
    if (nodes.length !== 3) throw Error('Three carried notes must be drawn');
    const mirror = document.querySelector('.rear-view-frame').getBoundingClientRect();
    const rows = nodes.map(node => ({words: node.textContent, width: node.clientWidth, overflow: node.scrollWidth > node.clientWidth,
      bottom: node.getBoundingClientRect().bottom}));
    if (rows.some(row => row.bottom >= mirror.top || row.overflow)) throw Error('Pocket overlaps mirror or overflows');
    return rows;
  }));
  // The renderer owns the presentation clock; wait for its minute, not simulated rule time.
  await context.waitFor("window.__render.scene.getObjectByName('loose-note-presentation').visible", 'loose note flight', 180000);
  await place(6, false);
  await context.screenshot('loose-note');
  const after = await context.evaluate('window.__qaApp.duel.state.arena.worldJob.open.world.missionBoard');
  if (JSON.stringify(after) !== JSON.stringify(fixture)) throw Error('Drawing changed the mission record');
  report.recordUnchanged = true;
  const labelled = missionBoardMarkup({wasteland: {version: 1, discoveredGate: true}}, {enabled: id => ['mission-board', 'story-choices'].includes(id)},
    value => String(value).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])));
  await context.evaluate(source(markup => {
    const style = document.querySelector('#mission-look-ui');
    style.textContent = 'body > details{display:none!important} #labelled-note-specimen{position:fixed;inset:4% 15%;z-index:100;background:#e9dec1;color:#201b17;padding:24px;overflow:auto} #labelled-note-specimen article[data-mission-note]:not([data-mission-note="night-1"]){display:none} #labelled-note-specimen svg{width:18px;height:20px}';
    const root = document.createElement('section'); root.id = 'labelled-note-specimen'; root.innerHTML = markup; document.body.append(root);
    const note = root.querySelector('[data-mission-note="night-1"]');
    const fields = [...note.querySelectorAll('p')].map(node => node.textContent);
    for (const label of ['Where:', 'Mission time:', 'Danger:', 'What it changes:'])
      if (fields.filter(line => line.startsWith(label)).length !== 1) throw Error('Missing note label: ' + label);
    if (note.querySelectorAll('svg').length !== 2) throw Error('Night 1 needs two skull icons');
  }, labelled));
  await context.screenshot('night-1-labelled-note');
  await context.evaluate("document.querySelector('#labelled-note-specimen').remove()");

  await writeFile(join(context.outputDir, 'mission-board.json'), JSON.stringify(report, null, 2) + '\n');
}
