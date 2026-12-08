// OPEN-T-FINDS part 2: one scripted way through The dog that came back. The dog runs beside the car at the burnt
// cart, the driver follows her to the rim, walks down to the Pocket's mouth, pays Parrot the toll, stops the car by
// the last stack for the Spokes and the dog to climb in, and brings them home to the gate (DOG-FINDS-POLISH).
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {sitePosition} from '../../src/world/open/site-rule.js';
import {DOG_ID, cartSpotsFor, dogPlace} from '../../src/world/open/content/dog-came-back-places.js';
import {POCKET_ID, radioPlace} from '../../src/world/open/content/radio-hill-voice-places.js';
import {tinTownGateFor} from '../../src/world/tin-town-gate.js';
import {LAND} from '../../src/world/scablands-names.js';
import {scablandsFloorsAt, scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {pageFunctions as common} from './open-burned-scout.mjs';
import {pageFunctions as toll} from './open-mall-road-toll.mjs';
import {pageFunctions as camp} from './open-burned-camp.mjs';

export const pageFunctions = {
  memoryMenu: common.memoryMenu, temporaryPlayerReady: common.temporaryPlayerReady, temporaryPlayer: common.temporaryPlayer,
  actionReady: common.actionReady, click: common.click, roamReady: common.roamReady, placeCar: common.placeCar,
  advance: camp.advance, drive: camp.drive, walkAt: camp.walkAt, choose: toll.choose,
  loadWorld: world => { window.__qaApp.duel.state.arena.worldJob.open.world = world; },
  beat: (id, value, ended = false) => {
    const record = window.__qaApp.duel.state.arena.worldJob.open.world.open.threads[id];
    return record?.[ended ? 'end' : 'beat'] === value;
  },
  dogDrawn: () => window.__render?.scene.getObjectByName('The burnt cart')?.visible === true,
  aboard: () => {
    const active = window.__qaApp.duel.state.arena.worldJob.open.parts.missions?.active;
    return active?.id === 'dog-came-back/walk-out' && active.state.phase === 'inbound';
  },
  scrap: () => window.__qaApp.duel.state.arena.worldJob.open.world.scrap,
  visualReady: () => window.__qaApp.visualReady,
  // The road around the car is built and drawn: no "PREPARING THE ROAD" over the picture.
  ready: () => window.__qaApp?.visualReady === true && document.querySelector('#renderer-loading')?.hidden === true,
};
export const pageSource = (name, ...values) =>
  '(' + pageFunctions[name] + ')(' + values.map(value => JSON.stringify(value)).join(', ') + ')';

const along = (from, to, metres) => {
  const length = Math.hypot(to.x - from.x, to.z - from.z);
  return {x: from.x + (to.x - from.x) * metres / length, z: from.z + (to.z - from.z) * metres / length};
};
const ground = point => ({...point, y: scablandsSurfaceHeightAt(point.x, point.z)});

const STEPS = new Set(['advance', 'walkAt']);

export async function run(context) {
  const seed = 1234;
  const position = id => sitePosition(id, seed);
  const pocket = position(POCKET_ID), spots = cartSpotsFor(pocket);
  const place = key => dogPlace(key, position) ?? radioPlace(key, null, pocket);
  const world = applyEffects(newWorld({seed, night: 3, scrap: 44}), {id: 'qa/dog', effects: [
    {type: 'thread', id: DOG_ID, to: 'cart'},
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
  await context.navigate('/tools/menu-check.html?flags=story-choices,crew-gear&seed=' + seed + '&harness=open-dog-came-back');
  await wait('memoryMenu');
  await wait('temporaryPlayerReady');
  await evaluate('temporaryPlayer', seed);
  for (const action of ['wasteland-visit', 'yard-cards', 'story-open-roam']) {
    await wait('actionReady', action);
    await evaluate('click', action);
  }
  await wait('roamReady');
  await evaluate('loadWorld', world);
  // The car starts on the road on the town side of the cart, clear of every bridge and deck.
  const startAt = along(spots.roadside, spots['town-turn'], 70);
  if (scablandsFloorsAt(startAt.x, startAt.z, []) !== 1) throw Error('The dog scenario must start off all decks.');
  await evaluate('placeCar', startAt, spots.roadside);
  await wait('ready');
  await evaluate('drive', spots.roadside, 12, 20);
  await wait('beat', DOG_ID, 'cart');
  await wait('dogDrawn');
  await look('dog-at-the-burnt-cart');
  await evaluate('drive', spots['wreck-turn'], 12, 20);
  await wait('beat', DOG_ID, 'follow');
  await evaluate('advance', .3);
  await evaluate('drive', place([POCKET_ID, 'rim']), 20, 120);
  await wait('beat', DOG_ID, 'walk-down');
  const mouth = place([POCKET_ID, 'mouth']);
  await evaluate('walkAt', ground(along(place([POCKET_ID, 'rim']), mouth, 30)));
  await evaluate('advance', .3);
  await evaluate('walkAt', ground(mouth));
  await wait('beat', DOG_ID, 'pocket');
  await evaluate('advance', .5);
  await look('dog-at-the-pocket');
  const parrot = radioPlace([POCKET_ID, 'set'], null, pocket);
  await evaluate('walkAt', ground({x: parrot.x, z: parrot.z + 1.6}));
  await use();
  await wait('choose', "I'll pay the thirty-six scrap.");
  await evaluate('advance', .3);
  await wait('beat', DOG_ID, 'walk-out');
  // Back in the car, the driver stops beside the family and the dog at the gap by the last stack.
  const wheelGap = place([POCKET_ID, 'wheel-gap']);
  await evaluate('placeCar', place([POCKET_ID, 'car-turn']), wheelGap);
  await wait('ready');
  await evaluate('advance', .3);
  await look('dog-family-waits-at-the-gap');
  await evaluate('drive', wheelGap, 5, 30);
  await evaluate('advance', .5);
  await wait('aboard');
  const gate = tinTownGateFor(LAND).gate;
  const outside = {x: gate.x, z: gate.z + 70};
  if (scablandsFloorsAt(outside.x, outside.z, []) !== 1) throw Error('The gate approach must be off all decks.');
  // The car jumps nearly 3 km to the gate, so the scene waits for the road there to be built before it drives on.
  await evaluate('placeCar', outside, gate);
  await wait('ready');
  await evaluate('drive', gate, 12, 30);
  await wait('beat', DOG_ID, 'family-safe', true);
  await evaluate('advance', .5);
  await look('dog-family-at-the-gate');
}
