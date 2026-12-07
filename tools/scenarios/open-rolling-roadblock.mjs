// One memory-only dusk: see Finch's cart in the ditch, hear him out, watch the trucks from the Crow's Step, hold the gap
// between the wrecks and leave the week of cool trips to the growers.
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {sitePosition} from '../../src/world/open/site-rule.js';
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {roadblockPlace} from '../../src/world/open/content/rolling-roadblock-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export function scenarioWorld() {
  return applyEffects(newWorld({seed: 1234, night: 7, embers: 8}), {id: 'qa/rolling-roadblock', effects: [
    {type: 'thread', id: 'rolling-roadblock', to: 'sign'},
  ]}).world;
}

export async function run(context) {
  const id = 'rolling-roadblock', world = scenarioWorld();
  const point = spot => roadblockPlace(spot, world);
  const ditch = point('ditch'), gap = point('gap'), lookout = sitePosition('crows-step', world.open.landSeed);
  const approach = {x: ditch.x + (ditch.x - gap.x) / 2, z: ditch.z + (ditch.z - gap.z) / 2};
  // The car holds the gap from five metres to one side of it.
  const holding = {x: gap.x - Math.cos(gap.heading) * 5, z: gap.z + Math.sin(gap.heading) * 5};
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, approach, ditch);
  await evaluate('advance', 3.5);
  await wait('phase', id, 'finch');
  await evaluate('placeCar', ditch, gap);
  await evaluate('advance', .5);
  await wait('phase', id, 'plan');
  await use(.6);
  await walk(point('finch'));
  await evaluate('advance', .5);

  await evaluate('placeCar', lookout, gap);
  await evaluate('advance', .5);
  await wait('phase', id, 'watch');
  await evaluate('setClock', DUSK_START + 5);
  await evaluate('advance', .5);
  await wait('mission', id + '/watch');
  await evaluate('placeCar', point('roadblock-watch-exit'), lookout);
  await evaluate('advance', .5);
  await wait('phase', id, 'plan');

  await evaluate('placeCar', point('inside'), gap);
  await evaluate('advance', .5);
  await wait('mission', id + '/gap');
  await evaluate('placeCar', holding, point('roadblock-turn'));
  await context.screenshot('rolling-roadblock-holding-the-gap');
  for (let stretch = 0; stretch < 10; stretch++) await evaluate('advance', 5);
  await wait('phase', id, 'week-open');

  await evaluate('placeCar', ditch, gap);
  await evaluate('advance', .25);
  await use(.6);
  await walk(point('finch'));
  await evaluate('advance', .5);
  await use();
  await wait('choose', "I'll leave the next run to the growers");
  await evaluate('advance', .5);
  await wait('phase', id, null, 'open-for-a-week');
}
