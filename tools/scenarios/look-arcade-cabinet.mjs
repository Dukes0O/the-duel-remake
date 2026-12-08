// ARCADE-CABINET-1: the cabinet in Odessa's forge shed and a go of Hold the Wall, in a memory-only tab.
// The player walks into the shed with 60 scrap, stands at the cabinet, reads its price, presses F, plays a go with the
// keyboard, steps away after the first wave, puts initials on the board and steps back from the cabinet. The checks:
// the price is taken once (60 becomes 50), the board is written to its own key in the tab's memory storage, the go is
// counted as played, and the screen goes when the talk closes. Four pictures go on one review sheet.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {MAX_REVIEW_BYTES} from './review-sheet.mjs';
import {BUILDINGS} from '../../src/world/open/content/buildings.js';
import {pointInBuilding} from '../../src/world/open/building-rule.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {CABINET} from '../../src/world/open/arcade-place.js';
import {BOARD_KEY} from '../../src/arcade/cabinet-rule.js';
import {pageSource as forge} from './open-forge-shed.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const KEYS = {Space: [' ', 32], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], KeyB: ['b', 66],
  KeyK: ['k', 75], KeyY: ['y', 89], KeyL: ['l', 76], Escape: ['Escape', 27]};
const screenData = "({...document.querySelector('.arcade-cabinet').dataset, " +
  "display: getComputedStyle(document.querySelector('.arcade-cabinet')).display})";

export async function run(context) {
  const key = (code, down) => context.command('Input.dispatchKeyEvent', {type: down ? 'rawKeyDown' : 'keyUp', code,
    key: KEYS[code][0], windowsVirtualKeyCode: KEYS[code][1], nativeVirtualKeyCode: KEYS[code][1]});
  const tap = async code => { await key(code, true); await sleep(150); await key(code, false); };
  const wait = (fn, name, ms = 90000, ...args) => context.waitFor(source(fn, ...args), name, ms);
  const shots = [];
  const shoot = async (name, label) => {
    const path = await context.screenshot(name);
    shots.push({label, uri: 'data:image/png;base64,' + (await readFile(path)).toString('base64')});
  };
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,story-choices,tin-town-arcade&harness=look-arcade-cabinet');
  await context.waitFor(forge('ready'), 'menu', 90000);
  await context.evaluate(forge('enter'));
  await context.waitFor(forge('yard'), 'yard', 90000);
  // Performance pictures, as the other open-land looks take them: a headless tab draws few frames a second.
  await context.evaluate(source(() => {
    const quality = document.querySelector('#graphics-quality');
    if (!quality) return;
    quality.value = 'performance';
    quality.dispatchEvent(new Event('change', {bubbles: true}));
  }));
  await context.evaluate(forge('start'));
  await context.waitFor(forge('racing'), 'outing', 90000);
  const shed = BUILDINGS.find(row => row.id === CABINET.house);
  const street = pointInBuilding(shed, [0, shed.size[1] / 2 + 1]);
  await context.evaluate(forge('park', street, scablandsSurfaceHeightAt(street.x, street.z), pointInBuilding(shed, shed.carBay.at)));
  await context.evaluate(forge('walk', true));
  await wait(() => window.__qaApp.duel.state.arena.worldJob.open.parts.buildings?.inside === 'forge-shed', 'inside the forge shed');
  const before = await context.evaluate(source((spot, boardKey) => {
    const app = window.__qaApp, {fighter} = app.duel.state;
    if (localStorage.getItem(boardKey) !== null) throw Error('The memory-only tab starts with no board.');
    Object.assign(fighter, {x: spot.x, z: spot.z, yaw: Math.PI / 2});
    return app.duel.state.arena.worldJob.open.world.scrap;
  }, CABINET.use, BOARD_KEY));
  if (before !== 60) throw Error('The fixture carries 60 scrap, not ' + before);
  await wait(() => document.querySelector('.world-hud-prompt')?.textContent.includes('to play Hold the Wall for 10 scrap.') &&
    window.__render.scene.getObjectByName('arcade-cabinet')?.visible === true, 'the cabinet and its price');
  await sleep(800);
  await shoot('cabinet-in-the-shed', 'Odessa’s forge shed: the cabinet and its price');

  // F: the price is taken once and the screen opens.
  await context.evaluate(forge('speak'));
  await wait(() => getComputedStyle(document.querySelector('.arcade-cabinet') ?? document.body).display === 'flex' &&
    document.querySelector('.arcade-cabinet').dataset.phase === 'play', 'the cabinet screen', 30000);
  const paid = await context.evaluate('window.__qaApp.duel.state.arena.worldJob.open.world.scrap');
  if (paid !== 50) throw Error('A go takes 10 scrap once; 60 became ' + paid);
  // A go played with the keyboard: fire held, sweeping along the wall.
  await key('Space', true);
  const sweep = async seconds => {
    for (let t = 0; t < seconds; t += 1.2) {
      await key('ArrowLeft', true); await sleep(500); await key('ArrowLeft', false);
      await key('ArrowRight', true); await sleep(700); await key('ArrowRight', false);
    }
  };
  // A headless tab draws a frame or two a second behind the screen, so the go runs slowly here; on the laptop it
  // runs at its own sixty steps a second. The picture waits for a few raiders down and scrap in the air.
  await sweep(8);
  for (let i = 0; i < 40 && Number((await context.evaluate(screenData)).score) < 20; i++) await sweep(2);
  await shoot('a-go-in-play', 'A go of Hold the Wall, in play');
  // Escape pauses the game: the screen goes so the pause menu shows, and the same go comes back after.
  await key('Space', false);
  const paused = await context.evaluate(screenData);
  await tap('Escape');
  await wait(() => document.querySelector('#overlay')?.dataset.paused === 'true' &&
    getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'none', 'paused, with the screen out of sight', 30000);
  await tap('Escape');
  await wait(() => document.querySelector('#overlay')?.dataset.paused === 'false' &&
    getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'flex', 'the go back after the pause', 30000);
  const resumed = await context.evaluate(screenData);
  if (resumed.phase !== 'play' || Number(resumed.score) < Number(paused.score) || Number(resumed.wave) < Number(paused.wave))
    throw Error('The pause did not keep the go: ' + JSON.stringify({paused, resumed}));
  await key('Space', true);
  for (let i = 0; i < 100; i++) {
    const {wave, phase} = await context.evaluate(screenData);
    if (Number(wave) >= 2 || phase !== 'play') break;
    await sweep(2);
  }
  await key('Space', false);
  // B twice steps away; the score still counts and takes a row on the board.
  await tap('KeyB');
  await sleep(300);
  await tap('KeyB');
  await wait(() => ['initials', 'board'].includes(document.querySelector('.arcade-cabinet').dataset.phase), 'the end of the go', 90000);
  const ended = await context.evaluate("({...document.querySelector('.arcade-cabinet').dataset})");
  if (ended.phase !== 'initials') throw Error('A go that cleared wave 1 makes the starting board; this one scored ' + ended.score);
  for (const code of ['KeyK', 'KeyY', 'KeyL']) { await tap(code); await sleep(200); }
  await wait(() => document.querySelector('.arcade-cabinet').dataset.phase === 'board', 'the board', 90000);
  await sleep(700);
  await shoot('the-board', 'Initials on the board after the go');
  const board = JSON.parse(await context.evaluate(`localStorage.getItem(${JSON.stringify(BOARD_KEY)})`));
  const row = board?.rows?.find(item => item.initials === 'KYL');
  if (!row || row.score !== Number(ended.score)) throw Error('The board was not written with the go: ' + JSON.stringify(board));
  // Fire (the board takes it after its first second) and the player steps back into the shed.
  for (let i = 0; i < 60 && (await context.evaluate(screenData)).display !== 'none'; i++) {
    await tap('Space');
    await sleep(2000);
  }
  await wait(() => getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'none' &&
    window.__qaApp.duel.state.arena.worldJob.open.parts.arcade?.played === 1 &&
    window.__qaApp.duel.state.arena.worldJob.job.steps[window.__qaApp.duel.state.arena.worldJob.job.stepIndex]?.kind !== 'talk',
  'back in the shed', 60000);
  const after = await context.evaluate('window.__qaApp.duel.state.arena.worldJob.open.world.scrap');
  if (after !== 50) throw Error('Playing the go took more scrap: ' + after);

  // The cabinet close up, with the board on its attract screen. The rules stop here; only drawing runs.
  const floor = scablandsSurfaceHeightAt(pointInBuilding(shed).x, pointInBuilding(shed).z);
  const aside = pointInBuilding(shed, [-1.2, 1.4]);
  await context.evaluate(source((at, floor, aside) => {
    const app = window.__qaApp, state = app.duel.state;
    app.stop(); app.audio.setMuted(true);
    // The room camera wins inside a shed; the inspection camera needs the shed's roof back on. The player stands
    // aside, by the door, so the picture shows the cabinet and not the player's back.
    state.arena.worldJob.open.parts.buildings.inside = null;
    Object.assign(state.fighter, {x: aside.x, z: aside.z});
    app.inspectionCamera = {position: [at.x - 1.75, floor + 1.5, at.z + .45], target: [at.x, floor + 1.25, at.z]};
    window.__arcadeLookDt = 1 / 60;
    const frame = () => { if (app.running) return; app.onFrame(state, window.__arcadeLookDt); requestAnimationFrame(frame); };
    frame();
  }, CABINET, floor, aside));
  await sleep(4500);
  await shoot('cabinet-close', 'The cabinet close up: the board between goes');
  const jpeg = await context.evaluate(forge('sheet', shots, MAX_REVIEW_BYTES));
  await writeFile(join(context.outputDir, 'round-1.jpg'), Buffer.from(jpeg, 'base64'));
  await writeFile(join(context.outputDir, 'arcade-cabinet.json'), JSON.stringify({card: 'ARCADE-CABINET-1', memoryOnly: true,
    scrap: {before, paid, after}, pause: {paused, resumed}, ended, board: board.rows}, null, 2) + '\n');
}
