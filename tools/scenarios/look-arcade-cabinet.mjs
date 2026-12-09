// ARCADE-CABINET-1: the cabinet in Odessa's forge shed and a go of Hold the Wall through its launcher, in a
// memory-only tab (docs/ARCADE.md). The player walks into the shed with 60 scrap, stands at the cabinet, reads its
// price and presses F: the price is taken once and the start screen opens. Escape there gives the scrap back, and F
// pays for a new go. The player types KYL and starts; the game's own page plays in a
// frame over the window, with the keys passed to it. P pauses the whole game and the go waits; Escape brings it back.
// Escape during the go returns the player to the shed at once, without pausing, and the go's score goes on the board
// under KYL. Five pictures go on one review sheet.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {MAX_REVIEW_BYTES} from './review-sheet.mjs';
import {BUILDINGS} from '../../src/world/open/content/buildings.js';
import {pointInBuilding} from '../../src/world/open/building-rule.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {CABINETS} from '../../src/world/open/arcade-place.js';
import {boardKey, startingBoard} from '../../src/arcade/cabinet-rule.js';
import {arcadeGame} from '../../arcade/registry.js';
import {pageSource as forge} from './open-forge-shed.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const GAME = arcadeGame('hold-the-wall');
const CABINET = CABINETS.find(cabinet => cabinet.game === GAME.id);
const BOARD_KEY = boardKey(GAME);
// A go earns a place on the board by beating its bottom row.
// The scripted go here sweeps and holds fire in a slow headless tab and is lost in under half a minute of play, so the
// board is seeded with a low bottom row (everything above is Tin Town's starting board) for its score to earn a place.
const SEEDED = startingBoard(GAME);
SEEDED.rows[SEEDED.rows.length - 1].score = 100;
const LAST_PLACE = SEEDED.rows.at(-1).score;
const KEYS = {Space: [' ', 32], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], Enter: ['Enter', 13],
  KeyK: ['k', 75], KeyY: ['y', 89], KeyL: ['l', 76], KeyP: ['p', 80], Escape: ['Escape', 27]};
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
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,story-choices,tin-town-arcade,arcade-preview&harness=look-arcade-cabinet');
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
  await context.evaluate(source((key, board) => localStorage.setItem(key, JSON.stringify(board)), BOARD_KEY, SEEDED));
  await wait(() => document.querySelector('.world-hud-prompt')?.textContent.includes('to play Hold the Wall for 10 scrap.') &&
    window.__render.scene.getObjectByName('arcade-cabinet')?.visible === true, 'the cabinet and its price');
  await sleep(800);
  await shoot('cabinet-in-the-shed', 'Odessa’s forge shed: the cabinet and its price');

  const land = () => context.evaluate(`(() => { const job = window.__qaApp.duel.state.arena.worldJob;
    return {scrap: job.open.world.scrap, part: job.open.parts.arcade, paused: document.querySelector('#overlay')?.dataset.paused,
      talk: job.job.steps[job.job.stepIndex]?.kind === 'talk', prompt: document.querySelector('.world-hud-prompt')?.textContent ?? ''}; })()`);
  const inShed = () => wait(() => getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'none' &&
    window.__qaApp.duel.state.arena.worldJob.job.steps[window.__qaApp.duel.state.arena.worldJob.job.stepIndex]?.kind !== 'talk',
  'back in the shed', 60000);

  // F: the price is taken once and the start screen opens.
  await context.evaluate(forge('speak'));
  await wait(() => getComputedStyle(document.querySelector('.arcade-cabinet') ?? document.body).display === 'flex' &&
    document.querySelector('.arcade-cabinet').dataset.phase === 'start', 'the start screen', 30000);
  const paid = (await land()).scrap;
  if (paid !== 50) throw Error('A go takes 10 scrap once; 60 became ' + paid);
  await sleep(600);
  await shoot('the-start-screen', 'The start screen: the game, how it plays, and the initials');
  // Escape before the go: back in the shed, and the scrap comes back.
  await tap('Escape');
  await inShed();
  await wait(() => window.__qaApp.duel.state.arena.worldJob.open.world.scrap === 60, 'the scrap back', 30000);
  // The use key rests for a second of the land's clock after the cabinet, and the price shows again when it has.
  await wait(() => document.querySelector('.world-hud-prompt')?.textContent.includes('to play Hold the Wall for 10 scrap.'),
    'the price again', 120000);
  const back = await land();
  if (back.part.showing || back.paused !== 'false' || back.part.played)
    throw Error('Escape before the go should give its scrap back: ' + JSON.stringify(back));
  await context.evaluate(forge('speak'));
  await wait(() => getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'flex' &&
    document.querySelector('.arcade-cabinet').dataset.phase === 'start', 'the start screen again', 30000);
  if ((await land()).scrap !== 50) throw Error('A new go takes 10 scrap once; 60 became ' + (await land()).scrap);
  // KYL, and Enter starts: the game's own page opens in a frame over the window.
  for (const code of ['KeyK', 'KeyY', 'KeyL']) { await tap(code); await sleep(250); }
  await tap('Enter');
  await wait(() => document.querySelector('.arcade-cabinet').dataset.phase === 'play' &&
    document.querySelector('.arcade-cabinet iframe.arcade-game'), 'the go in its frame', 60000);
  const address = await context.evaluate("document.querySelector('.arcade-cabinet iframe.arcade-game').getAttribute('src')");
  if (!address.startsWith('/arcade/games/hold-the-wall/index.html?initials=KYL&high=' + GAME.best + '&'))
    throw Error('The launcher opened ' + address);
  // A go played with the keyboard, passed to the frame: fire held, sweeping along the wall.
  await key('Space', true);
  const sweep = async seconds => {
    for (let t = 0; t < seconds; t += 1.2) {
      await key('ArrowLeft', true); await sleep(500); await key('ArrowLeft', false);
      await key('ArrowRight', true); await sleep(700); await key('ArrowRight', false);
    }
  };
  // A headless tab draws a frame or two a second behind the world, so the go runs slowly here; on the laptop it
  // runs at its own sixty steps a second. The picture waits for a few raiders down and scrap in the air.
  await sweep(8);
  for (let i = 0; i < 40 && Number((await context.evaluate(screenData)).score) < 20; i++) await sweep(2);
  await shoot('a-go-in-play', 'A go of Hold the Wall in its frame, in play');
  // ARCADE-CABINET-MENDS: the world behind the cabinet draws nothing during the go, while the go itself plays on.
  const drawn = () => context.evaluate('window.__render.renderer.info.render.frame');
  const world = {atGo: await drawn(), scoreAtGo: Number((await context.evaluate(screenData)).score)};
  await sweep(4);
  Object.assign(world, {laterInGo: await drawn(), scoreLater: Number((await context.evaluate(screenData)).score)});
  if (world.laterInGo !== world.atGo || (await context.evaluate(screenData)).phase !== 'play')
    throw Error('The world drew behind the cabinet during the go: ' + JSON.stringify(world));
  // P pauses the whole game: the launcher goes so the pause menu shows, and the same go comes back after Escape.
  await key('Space', false);
  const paused = await context.evaluate(screenData);
  await tap('KeyP');
  await wait(() => document.querySelector('#overlay')?.dataset.paused === 'true' &&
    getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'none', 'paused, with the launcher out of sight', 30000);
  // The pause menu draws the world again.
  await context.waitFor(`window.__render.renderer.info.render.frame > ${world.laterInGo}`, 'the world drawn under the pause menu', 30000);
  world.paused = await drawn();
  await tap('Escape');
  await wait(() => document.querySelector('#overlay')?.dataset.paused === 'false' &&
    getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'flex', 'the go back after the pause', 30000);
  const resumed = await context.evaluate(screenData);
  if (resumed.phase !== 'play' || Number(resumed.score) < Number(paused.score))
    throw Error('The pause did not keep the go: ' + JSON.stringify({paused, resumed}));
  // Play on until the go has earned a place on the board (the seeded bottom row).
  await key('Space', true);
  for (let i = 0; i < 120 && Number((await context.evaluate(screenData)).score) <= LAST_PLACE; i++) await sweep(2);
  await key('Space', false);
  const ended = await context.evaluate(screenData);
  if (ended.phase !== 'play' || Number(ended.score) <= LAST_PLACE) throw Error('The go did not earn a place: ' + JSON.stringify(ended));
  // Escape during the go: back in the shed at once, without pausing, and the score on the board under KYL.
  await tap('Escape');
  await inShed();
  const after = await land();
  if (after.scrap !== 50 || after.part.played !== 1 || after.paused !== 'false' || after.part.showing)
    throw Error('Escape during the go should end it, played: ' + JSON.stringify(after));
  const board = JSON.parse(await context.evaluate(`localStorage.getItem(${JSON.stringify(BOARD_KEY)})`));
  const row = board?.rows?.find(item => item.initials === 'KYL');
  if (!row || row.score < Number(ended.score)) throw Error('The board was not written with the go: ' + JSON.stringify({board, ended}));

  // The sentence from the scrap given back runs on the land's clock, which stood still through the go: it ends before
  // the land stops for the close-ups.
  await wait(() => { const line = document.querySelector('#race-callout');
    return !line || line.hidden || !line.textContent.includes('drops back'); }, 'the scrap sentence ended', 120000);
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
  // The screen turns its pages on the land's drawn clock, which moves at most 0.05 s a frame, and a headless tab draws a
  // frame or two a second: six seconds of the cabinet's clock can take two minutes. The scene waits on the page the
  // screen says it drew.
  const page = name => `window.__render?.scene?.getObjectByName(${JSON.stringify('arcade-cabinet/' + GAME.id)})?.userData.page === '${name}'`;
  await context.waitFor(page('title'), 'the cabinet\'s title page', 240000);
  await sleep(1500);
  await shoot('cabinet-close', 'The cabinet close up between goes: its title page');
  await context.waitFor(page('board'), 'the cabinet\'s board page', 240000);
  await sleep(1500);
  await shoot('cabinet-close-board', 'Its board between goes, with KYL on it');
  const jpeg = await context.evaluate(forge('sheet', shots, MAX_REVIEW_BYTES));
  await writeFile(join(context.outputDir, 'round-1.jpg'), Buffer.from(jpeg, 'base64'));
  await writeFile(join(context.outputDir, 'arcade-cabinet.json'), JSON.stringify({card: 'ARCADE-CABINET-1', memoryOnly: true,
    scrap: {before, paid, back: back.scrap, after: after.scrap}, address, pause: {paused, resumed}, ended, world,
    board: board.rows}, null, 2) + '\n');
}
