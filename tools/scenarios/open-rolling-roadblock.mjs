// One memory-only dusk: see Finch's cart in the ditch, hear him out from the car, watch the trucks from the Crow's Step,
// hold the opening between the wrecks until the trucks jam, and leave the week of cool trips to the growers.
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
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, approach, ditch);
  await evaluate('advance', 3.5);
  await wait('phase', id, 'finch');
  await evaluate('placeCar', ditch, gap);
  await evaluate('advance', .5);
  await wait('phase', id, 'plan');
  // Finch's plan opens from the car: the Crow's Step is chosen by driving there (ROADBLOCK-PLAN-AND-GAP).
  await evaluate('advance', .5);
  await context.screenshot('rolling-roadblock-plan-marked');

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
  // In the opening between the wrecks, facing the way the trucks come back from their turn.
  await evaluate('placeCar', gap, point('roadblock-turn'));
  await evaluate('advance', .5);
  await context.screenshot('rolling-roadblock-gap-between-the-wrecks');
  // After a clean watch the trucks come from 290 m at 20 m/s, brake over the last 30 m and jam at the wrecks after
  // about 16 s (OPEN-T-ROAD-SECOND-DRIVE). The car then holds the opening for 15 s.
  for (let stretch = 0; stretch < 4; stretch++) await evaluate('advance', 5);
  await context.screenshot('rolling-roadblock-trucks-jammed');
  for (let stretch = 0; stretch < 4; stretch++) await evaluate('advance', 5);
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
