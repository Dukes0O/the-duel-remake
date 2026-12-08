import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DARK_START, DUSK_START} from '../../src/world/open/day-rule.js';
import {HANGAR_ID, HANGAR_PLACES as p} from '../../src/world/open/content/the-hangar-places.js';
import {NIGHT_2_SITES} from '../../src/world/jobs/night-2-sites.js';
import {scablandsFloorsAt, scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {ROAD_NET} from '../../src/world/scablands-road.js';
import {pageFunctions as common} from './open-burned-scout.mjs';
import {pageFunctions as toll} from './open-mall-road-toll.mjs';
import {pageFunctions as camp} from './open-burned-camp.mjs';

export const pageFunctions = {
  memoryMenu: common.memoryMenu, temporaryPlayerReady: common.temporaryPlayerReady, temporaryPlayer: common.temporaryPlayer,
  actionReady: common.actionReady, click: common.click, roamReady: common.roamReady, placeCar: common.placeCar,
  advance: camp.advance, drive: camp.drive, walkAt: camp.walkAt, choose: toll.choose,
  loadWorld: (world, dark) => {
    const {open} = window.__qaApp.duel.state.arena.worldJob;
    open.world = world;
    open.daySeconds = dark;
    open.partOfDay = 'dark';
  },
  clock: (seconds, part) => {
    const {open} = window.__qaApp.duel.state.arena.worldJob;
    open.daySeconds = seconds;
    open.partOfDay = part;
  },
  beat: (id, value, ended = false) => {
    const record = window.__qaApp.duel.state.arena.worldJob.open.world.open.threads[id];
    return record?.[ended ? 'end' : 'beat'] === value;
  },
  visualReady: () => window.__qaApp.visualReady,
  // The road around the car is built and drawn: no "PREPARING THE ROAD" over the picture.
  ready: () => window.__qaApp?.visualReady === true && document.querySelector('#renderer-loading')?.hidden === true,
  // No spoken line is on screen once the screen has caught up with the game's clock.
  quiet: () => {
    const app = window.__qaApp;
    app.onFrame?.(app.duel.state, 0);
    return document.querySelector('#race-callout')?.hidden === true;
  },
  caption: () => document.querySelector('#callout-text')?.textContent ?? '',
  // Where the lamp's far glow falls on the screen, in the picture's own pixels, and whether it is drawn.
  glowOnScreen: () => {
    const {scene, camera, renderer} = window.__render, glow = scene.getObjectByName('The Hangar lamp seen from afar');
    if (!glow) return null;
    glow.updateWorldMatrix(true, false);
    const at = glow.getWorldPosition(glow.position.clone()).project(camera), canvas = renderer.domElement.getBoundingClientRect();
    let shown = glow.visible;
    for (let node = glow.parent; node; node = node.parent) shown = shown && node.visible;
    return {shown, lit: glow.material.uniforms.uLit.value, x: canvas.left + (at.x + 1) / 2 * canvas.width,
      y: canvas.top + (1 - at.y) / 2 * canvas.height, ahead: at.z < 1};
  },
  loaded: () => !!window.__qaApp.duel.state.arena.worldJob.open.parts.threads?.finds?.['the-hangar']?.cargo,
};
export const pageSource = (name, ...values) =>
  '(' + pageFunctions[name] + ')(' + values.map(value => JSON.stringify(value)).join(', ') + ')';

const STEPS = new Set(['advance', 'walkAt']);

export async function run(context) {
  const seed = 1234;
  const worldAt = (id, beat, marks = []) => applyEffects(newWorld({seed, night: 7, scrap: 110}), {id, effects: [
    {type: 'thread', id: HANGAR_ID, to: beat}, ...marks.map(mark => ({type: 'mark', id: HANGAR_ID + '/' + mark})),
  ]}).world;
  const wait = (name, ...values) => context.waitFor(pageSource(name, ...values), name, 120000);
  // The game does not step while its renderer gets ready, and it lets go of held keys then, so a step or a key press sent
  // in that pause is lost. Each one waits until the game is ready, as the friends scenes do (OPEN-T-SALT-MILE round 2).
  const evaluate = async (name, ...values) => {
    if (STEPS.has(name)) await wait('visualReady');
    return context.evaluate(pageSource(name, ...values));
  };
  const use = async () => {
    await wait('visualReady');
    for (const type of ['keyDown', 'keyUp']) {
      await context.command('Input.dispatchKeyEvent', {type, key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70});
      await evaluate('advance', 1 / 30);
    }
  };
  // Every picture waits until the road around the car is built and drawn.
  const look = async name => {
    await wait('ready');
    await context.screenshot(name);
  };
  // A spoken line is on screen for its reading time of the game's clock (7.5 seconds at most), and a talk scene stops
  // that clock. The scene walks and jumps much faster than a driver, so after each picture it lets the lines on screen
  // run out before it goes on: a line said at the Hangar must not ride along to the next picture.
  const settle = async () => {
    for (let second = 0; second < 20; second++) {
      if (await evaluate('quiet')) return;
      await evaluate('advance', 1);
    }
    throw Error('A spoken line stayed on screen for 20 seconds: ' + await evaluate('caption'));
  };
  await context.navigate('/tools/menu-check.html?flags=story-choices,crew-gear&seed=' + seed + '&harness=open-the-hangar');
  await wait('memoryMenu');
  await wait('temporaryPlayerReady');
  await evaluate('temporaryPlayer', seed);
  for (const action of ['wasteland-visit', 'yard-cards', 'story-open-roam']) {
    await wait('actionReady', action);
    await evaluate('click', action);
  }
  await wait('roamReady');
  await evaluate('loadWorld', worldAt('qa/hangar', 'lamp'), DARK_START);
  // The lamp from the Boneyard road at night, about 900 m off, where a driver finds the Hangar by it (HANGAR-LAMP-READS).
  const lamp = p['east-lamp'], away = point => Math.hypot(point.x - lamp.x, point.z - lamp.z);
  const road = ROAD_NET.road('boneyard-road').points.reduce((best, point) => away(point) < away(best) ? point : best);
  await evaluate('placeCar', road, lamp);
  await wait('ready');
  await evaluate('advance', .6);
  await look('hangar-lamp-from-the-road');
  const glow = await evaluate('glowOnScreen');
  if (!glow?.shown || !glow.lit || !glow.ahead) throw Error('The lamp does not glow ahead from the road: ' + JSON.stringify(glow));
  console.log('The lamp glows from the road at ' + Math.round(glow.x) + ', ' + Math.round(glow.y) + '.');
  const car = p['car-stop'], bay = p['east-bay'];
  if (scablandsFloorsAt(p.approach.x, p.approach.z, []) !== 1) throw Error('The Hangar approach must be off all decks.');
  await evaluate('placeCar', p.approach, car);
  await wait('ready');
  await evaluate('advance', 3.2);
  await wait('beat', HANGAR_ID, 'east-bay');
  await evaluate('drive', car, 3, 25);
  await use();
  await evaluate('walkAt', {...bay, y: scablandsSurfaceHeightAt(bay.x, bay.z)});
  // The east bay at night, under the standing ribs of the one ruin, with the lamp, the beds and the tarped engines.
  // Maud's first line is said here, so this is the one picture that may show it.
  await look('hangar-east-bay-at-night');
  await settle();
  await use();
  await wait('choose', "I'll ask Auntie Solder to decide");
  await evaluate('advance', .3);
  await wait('beat', HANGAR_ID, 'auntie');
  // The driver's thought after the choice is said at the Hangar too, and a driver has it read long before Tin Town.
  await settle();
  const hearth = NIGHT_2_SITES.hearthFront.position;
  await evaluate('walkAt', hearth);
  await wait('beat', HANGAR_ID, 'housed', true);
  await look('hangar-family-housed');
  await settle();
  // The site itself with the Hangar found, seen from in front of the ruin's open end: by day, then at night.
  const front = {x: p.roof.x + 2, z: p.roof.z + 26}, inside = {x: p.roof.x + 2, z: p.roof.z - 12};
  if (scablandsFloorsAt(front.x, front.z, []) !== 1) throw Error('The Hangar picture spot must be off all decks.');
  for (const [name, seconds, part] of [['hangar-site-by-day', DUSK_START - 300, 'day'], ['hangar-site-at-night', DARK_START, 'dark']]) {
    await evaluate('clock', seconds, part);
    await evaluate('placeCar', front, inside);
    await wait('ready');
    await evaluate('advance', .5);
    await look(name);
    await settle();
  }
  // The bought engines in the ditch at the culvert after a wreck on the haul, by day from the road side.
  const ditch = p['spill-culvert'], ditchSide = {x: ditch.x, z: ditch.z - 16};
  if (scablandsFloorsAt(ditchSide.x, ditchSide.z, []) !== 1) throw Error('The ditch picture spot must be off all decks.');
  await evaluate('loadWorld', worldAt('qa/hangar-spill', 'spill-at-the-yard', ['bought-them-out', 'bought-load-spilled']), DARK_START);
  await evaluate('clock', DUSK_START - 300, 'day');
  await evaluate('placeCar', ditchSide, ditch);
  await wait('ready');
  await evaluate('advance', .5);
  await look('hangar-engines-in-the-ditch');
  await settle();
  // Last, because the haul's drive is still running when the scene ends: the shared load tarped on the bed at the car
  // stop by day, with the engines the family kept in the bay behind it.
  await evaluate('loadWorld', worldAt('qa/hangar-load', 'haul', ['shared-by-the-load']), DARK_START);
  await evaluate('clock', DUSK_START - 300, 'day');
  await evaluate('placeCar', car, p['east-bay']);
  await wait('ready');
  await evaluate('advance', .5);
  await wait('loaded');
  await look('hangar-engines-on-the-bed');
}
