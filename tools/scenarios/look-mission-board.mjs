import {missionBoardScene} from '../../src/world/open/parts/mission-board.js';
import {startTalk, talkScreen} from '../../src/story/talk.js';
// One memory-only look: the actual view and HUD, with a frozen full-board record.
// This is an art fixture, not a claim that all these offers open in one sitting.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {BOARD_PLACE} from '../../src/story/mission-board-places.js';
import {missionNotes} from '../../src/story/mission-board.js';
import {pageSource as roam} from './open-roam.mjs';
const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;

export async function run(context) {
  const MISSION_NOTES = missionNotes();
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-choices,mission-board,warlord-cards&harness=look-mission-board');
  await context.waitFor(roam('prepare'), 'memory player', 90000);
  await context.waitFor(roam('control', 'wasteland-visit'), 'yard button', 90000);
  await context.evaluate(roam('control', 'wasteland-visit', true));
  await context.waitFor('window.__qaApp.isYardHomeActive()', 'yard', 90000);
  // MISSION-BOARD-READ: the Yard's list of the same notes, on its strip of tin. A slip is short until it is opened.
  await context.waitFor(roam('control', 'yard-cards'), 'yard board button', 30000);
  await context.evaluate(roam('control', 'yard-cards', true));
  await context.waitFor("document.querySelector('[data-mission-board] [data-mission-note]')", 'yard list', 30000);
  const yard = await context.evaluate(source(() => {
    const slips = [...document.querySelectorAll('[data-mission-board] [data-mission-note]')];
    if (slips.some(slip => slip.querySelector('details').open)) throw Error('A Yard slip starts closed');
    if (slips.some(slip => !slip.querySelector('summary .mission-note-title') || !slip.querySelector('summary svg'))) throw Error('A Yard slip needs its title and danger');
    const first = slips[0];
    first.querySelector('details').open = true;
    const labels = [...first.querySelectorAll('details > p b')].map(node => node.textContent);
    for (const label of ['Where:', 'Mission time:', 'Danger:', 'What it changes:'])
      if (labels.filter(text => text === label).length !== 1) throw Error('Missing Yard label: ' + label);
    first.scrollIntoView({block: 'start'});
    return {slips: slips.length, opened: first.dataset.missionNote, labels};
  }));
  await new Promise(resolve => setTimeout(resolve, 400));
  await context.screenshot('yard-strip');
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
  const report = {card: 'MISSION-BOARD-LOOK', memoryOnly: true, quality: 'performance', pictures: [], fixture, yard};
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
  // MISSION-BOARD-READ: the board being read, as the game draws it. The scene is the rule's own, built from the frozen
  // record; no rule tick runs, so nothing is taken. First the plate with its short notes, then one note in his hand.
  const scene = missionBoardScene(fixture, {});
  const page = talkScreen(scene, startTalk(scene));
  await context.evaluate(source(page => {
    const app = window.__qaApp, job = app.duel.state.arena.worldJob.job;
    app.inspectionCamera = null;
    job.steps = [{kind: 'talk', id: 'mission-board/read'}]; job.stepIndex = 0;
    job.stepState = {...job.stepState, screen: page};
  }, page));
  await context.waitFor("document.querySelector('.story-talk:not([hidden])')?.dataset.scene === 'mission-board/read'", 'board being read', 30000);
  await new Promise(resolve => setTimeout(resolve, 600));
  report.read = await context.evaluate(source(() => {
    const root = document.querySelector('.story-talk'), body = root.querySelector('.story-talk-body');
    const notes = [...root.querySelectorAll('.story-board-take')], pocket = [...root.querySelectorAll('.story-board-return')];
    if (notes.length !== 6 || pocket.length !== 3 || !root.querySelector('.story-board-leave')) throw Error('The board needs six notes, three in the pocket and a way to leave');
    for (const hidden of ['.story-speech', '.story-talk-controls']) if (root.querySelector(hidden).getClientRects().length) throw Error('Talk plate drawn on the board: ' + hidden);
    const inside = body.getBoundingClientRect();
    const rows = [...notes, ...pocket].map(node => {
      const box = node.getBoundingClientRect();
      if (node.scrollHeight > node.clientHeight + 1 || box.bottom > inside.bottom || box.right > inside.right || box.left < inside.left)
        throw Error('A note does not fit on the board: ' + node.textContent);
      // A note on the board is short: its title, one sentence, its danger and its time, and none of the labelled facts.
      if (/Where:|What it changes:|asks,/.test(node.textContent)) throw Error('A note on the board shows more than its summary');
      return {words: node.querySelector('.story-board-title').textContent, height: Math.round(box.height)};
    });
    if (body.scrollHeight > body.clientHeight + 1) throw Error('The board scrolls');
    // The note he points at keeps its own paper and ink (the talk screen's own choices turn dark when pointed at).
    notes[4].classList.add('weighing');
    const pointed = getComputedStyle(notes[4]);
    if (pointed.backgroundColor === 'rgb(32, 38, 37)' || !pointed.backgroundImage.includes('gradient') || pointed.color === 'rgb(244, 233, 201)')
      throw Error('A pointed-at note lost its paper or its ink');
    return rows;
  }));
  await context.screenshot('board-read');
  report.inHand = await context.evaluate(source(() => {
    const root = document.querySelector('.story-talk');
    root.querySelector('.story-board-take').click();
    const sheet = root.querySelector('.story-board-hand');
    if (sheet.hidden || root.dataset.note !== 'night-1') throw Error('Choosing a note did not put it in his hand');
    const labels = [...sheet.querySelectorAll('p b')].map(node => node.textContent);
    for (const label of ['Where:', 'Mission time:', 'Danger:', 'What it changes:'])
      if (labels.filter(text => text === label).length !== 1) throw Error('Missing note label: ' + label);
    if (sheet.querySelectorAll('svg').length !== 2) throw Error('Night 1 needs two skull icons');
    const text = sheet.querySelector('.story-board-hand-text');
    if (text.scrollHeight > text.clientHeight + 1) throw Error('The Night 1 note in his hand scrolls');
    const buttons = sheet.querySelector('.story-board-hand-keys').getBoundingClientRect(), held = sheet.getBoundingClientRect();
    if (buttons.bottom > held.bottom || buttons.top < held.top) throw Error('The sheet does not show its two buttons');
    return {labels, buttons: [...sheet.querySelectorAll('button')].map(node => node.textContent)};
  }));
  await new Promise(resolve => setTimeout(resolve, 300));
  await context.screenshot('note-in-hand');
  const afterRead = await context.evaluate('window.__qaApp.duel.state.arena.worldJob.open.world.missionBoard');
  if (JSON.stringify(afterRead) !== JSON.stringify(fixture)) throw Error('Reading the board changed the mission record');

  await writeFile(join(context.outputDir, 'mission-board.json'), JSON.stringify(report, null, 2) + '\n');
}
