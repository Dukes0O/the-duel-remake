// PAD-ARCADE-AND-PAUSE: a go of Hold the Wall played with a pad alone, in a memory-only tab, with the controls setup
// off. The player stands at the cabinet in Odessa's forge shed with 60 scrap; the pad's X pays for a go and the start
// screen opens. Up on the direction pad steps the first initial on, and A starts. In play the left stick sweeps along
// the wall and A held fires, until the go scores. Start pauses the whole game, the launcher goes out of sight, and
// Start again brings the same go back. B during the go reaches nothing. One picture of the go in play goes beside the
// report; the scene makes no review sheet.
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {BUILDINGS} from '../../src/world/open/content/buildings.js';
import {pointInBuilding} from '../../src/world/open/building-rule.js';
import {scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {CABINETS} from '../../src/world/open/arcade-place.js';
import {arcadeGame} from '../../arcade/registry.js';
import {stepLetter} from '../../src/arcade/cabinet-rule.js';
import {createPretendPads} from '../pretend-pads.mjs';
import {pageSource as forge} from './open-forge-shed.mjs';

const source = (fn, ...args) => `(${fn.toString()})(...${JSON.stringify(args)})`;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const GAME = arcadeGame('hold-the-wall');
const CABINET = CABINETS.find(cabinet => cabinet.game === GAME.id);
const screenData = "({...document.querySelector('.arcade-cabinet').dataset, " +
  "display: getComputedStyle(document.querySelector('.arcade-cabinet')).display, " +
  "paused: document.querySelector('#overlay')?.dataset.paused, " +
  "address: document.querySelector('.arcade-cabinet iframe.arcade-game')?.getAttribute('src') ?? ''})";

export async function run(context) {
  const wait = (fn, name, ms = 90000, ...args) => context.waitFor(source(fn, ...args), name, ms);
  await context.command('Page.addScriptToEvaluateOnNewDocument', {source:
    `window.__pretendPads = (${createPretendPads.toString()})();
    Object.defineProperty(navigator, 'getGamepads', {value: window.__pretendPads.getGamepads});`});
  // A button held long enough for a slow headless tab to draw several frames with it down, then let go.
  const button = (index, pressed) => context.evaluate(source((index, pressed) =>
    window.__pretendPads.button('standard', index, pressed), index, pressed));
  const stick = (index, value) => context.evaluate(source((index, value) =>
    window.__pretendPads.axis('standard', index, value), index, value));
  const tap = async (index, ms = 900) => { await button(index, true); await sleep(ms); await button(index, false); await sleep(ms); };
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false});
  await context.navigate('/tools/menu-check.html?flags=hidden-road,story-everburn,story-choices,tin-town-arcade,arcade-preview&harness=arcade-pad');
  await context.waitFor(forge('ready'), 'menu', 90000);
  const setupOff = await context.evaluate("window.__qaApp._switches().enabled('controls-setup') === false");
  if (!setupOff) throw Error('This scene plays with the controls setup off.');
  await context.evaluate(forge('enter'));
  await context.waitFor(forge('yard'), 'yard', 90000);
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
  await context.evaluate(forge('walk', false));
  await context.evaluate(source(spot => Object.assign(window.__qaApp.duel.state.fighter, {x: spot.x, z: spot.z, yaw: Math.PI / 2}),
    CABINET.use));
  await wait(() => document.querySelector('.world-hud-prompt')?.textContent.includes('to play Hold the Wall for 10 scrap.'),
    'the cabinet and its price');
  // The pad is plugged in only now, at the cabinet, so nothing it does on the way could count.
  await context.evaluate("window.__pretendPads.connect('standard')");
  await sleep(500);
  const scrap = () => context.evaluate('window.__qaApp.duel.state.arena.worldJob.open.world.scrap');
  const before = await scrap();

  // X, the pad's use button, pays for a go, and the start screen opens.
  await tap(2);
  await wait(() => getComputedStyle(document.querySelector('.arcade-cabinet') ?? document.body).display === 'flex' &&
    document.querySelector('.arcade-cabinet').dataset.phase === 'start', 'the start screen, paid for with the pad', 30000);
  const paid = await scrap();
  if (paid !== before - GAME.price) throw Error('A go takes its price once: ' + JSON.stringify({before, paid}));
  // Up on the direction pad steps the first initial on, and A starts.
  const initials = await context.evaluate('window.__qaApp.duel.state.arena.worldJob.job.stepState.screen.cabinet.initials');
  await tap(12);
  await tap(0);
  await wait(() => document.querySelector('.arcade-cabinet').dataset.phase === 'play' &&
    document.querySelector('.arcade-cabinet iframe.arcade-game'), 'the go in its frame, started with the pad', 60000);
  const started = await context.evaluate(screenData);
  const first = /initials=([A-Z])/.exec(started.address)?.[1];
  if (first !== stepLetter(initials[0], 1)) throw Error('Up did not step the first initial on: ' + JSON.stringify({initials,
    address: started.address}));

  // In play: A held fires, and the left stick sweeps along the wall, until the go scores.
  await button(0, true);
  const sweep = async seconds => {
    for (let t = 0; t < seconds; t += 1.2) {
      await stick(0, -1); await sleep(500); await stick(0, 0); await sleep(50);
      await stick(0, 1); await sleep(650); await stick(0, 0);
    }
  };
  await sweep(8);
  for (let i = 0; i < 40 && Number((await context.evaluate(screenData)).score) < 20; i++) await sweep(2);
  const scored = await context.evaluate(screenData);
  if (scored.phase !== 'play' || Number(scored.score) < 20) throw Error('The pad did not play the go: ' + JSON.stringify(scored));
  await context.screenshot('a-go-played-with-the-pad');
  await button(0, false);
  // B during the go reaches nothing: the go plays on.
  await tap(1);
  const afterBack = await context.evaluate(screenData);
  if (afterBack.phase !== 'play' || afterBack.display !== 'flex') throw Error('B ended the go: ' + JSON.stringify(afterBack));
  // Start pauses the whole game and the launcher goes out of sight; Start again brings the same go back.
  await tap(9);
  await wait(() => document.querySelector('#overlay')?.dataset.paused === 'true' &&
    getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'none', 'paused by the pad\'s Start', 30000);
  const paused = await context.evaluate(screenData);
  await tap(9);
  await wait(() => document.querySelector('#overlay')?.dataset.paused === 'false' &&
    getComputedStyle(document.querySelector('.arcade-cabinet')).display === 'flex', 'the go back after Start again', 30000);
  const resumed = await context.evaluate(screenData);
  if (resumed.phase !== 'play' || Number(resumed.score) < Number(paused.score))
    throw Error('The pause did not keep the go: ' + JSON.stringify({paused, resumed}));
  await writeFile(join(context.outputDir, 'arcade-pad.json'), JSON.stringify({card: 'PAD-ARCADE-AND-PAUSE', memoryOnly: true,
    controlsSetup: false, scrap: {before, paid}, initials, address: started.address, scored, afterBack,
    pause: {paused, resumed}}, null, 2) + '\n');
}
