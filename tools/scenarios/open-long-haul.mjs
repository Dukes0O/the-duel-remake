// One memory-only haul: read Tally's notice in Tin Town, load at the Bus Ring, take the Ridge Road, pay the rider at the
// bend, stay while Tally mends the axle, bring the load home and leave the next trip to her.
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {LAND} from '../../src/world/scablands-names.js';
import {longHaulPlace} from '../../src/world/open/content/long-haul-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export function scenarioWorld() {
  return applyEffects(newWorld({seed: 1234, night: 7, embers: 8}), {id: 'qa/long-haul', effects: [
    {type: 'find', site: 'bus-ring'}, {type: 'thread', id: 'long-haul', to: 'sign'},
  ]}).world;
}

export async function run(context) {
  const id = 'long-haul', world = scenarioWorld();
  const point = spot => longHaulPlace([id, spot], world);
  const board = LAND.at('tin-town', -12, 18), parked = LAND.at('tin-town', -12, 40);
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, parked, board);
  // Each leg drives itself: the convoy keeps its own pace. The Rats ride along and come in for a cart left alone
  // (LONG-HAUL-ESCORT-STAKES), so the car keeps beside the cart until the leg is over.
  const leg = async (beat, at, toward) => {
    await evaluate('placeCar', at, toward);
    await evaluate('advance', .5);
    await wait('mission', id + '/' + beat);
    for (let stretch = 0; stretch < 250 && await evaluate('mission', id + '/' + beat); stretch++) {
      const beside = await evaluate('besideCart');
      if (beside) await evaluate('placeCar', beside.at, beside.toward);
      await evaluate('advance', 2);
    }
  };

  await evaluate('advance', .25);
  await use(.6);
  await walk(board);
  await wait('phase', id, 'loading');

  await evaluate('placeCar', point('ring-out'), point('ring-gate'));
  await evaluate('advance', .25);
  await use(.6);
  await walk(point('ring-gate'));
  await evaluate('advance', 1);
  await evaluate('placeCar', point('mall-way'), point('meet'));
  await evaluate('advance', .5);
  await wait('phase', id, 'mall-leg');
  await leg('mall-leg', point('ring-out'), point('mall-way'));
  await wait('phase', id, 'offer');
  if (await evaluate('marked', id + '/lads-took-a-load')) throw Error("Sump's lads took a load from a guarded cart.");

  await evaluate('placeCar', point('meet'), point('axle-bend'));
  await evaluate('advance', .25);
  await use(.6);
  await walk(point('sumps-rider'));
  await wait('choose', "I'll hand over one load");
  await evaluate('advance', .5);
  await wait('phase', id, 'paid-leg');
  await leg('paid-leg', point('meet'), point('axle-bend'));
  // The car ends the leg beside the cart at the bend, so Tally tells you about the axle straight away.
  await wait('phase', id, 'axle');

  await evaluate('placeCar', point('axle-bend'), point('town-gate'));
  await evaluate('advance', .25);
  await use(.6);
  await walk(point('tally-axle'));
  await wait('choose', "I'll stay while you mend it");
  await evaluate('advance', .5);
  await wait('phase', id, 'hold-road');
  await context.screenshot('long-haul-tally-mends-the-axle');
  for (let second = 0; second < 13; second++) await evaluate('advance', 5);
  await wait('phase', id, 'mended-home');

  await leg('mended-home', point('axle-bend'), point('town-gate'));
  await wait('phase', id, 'delivery');
  if (await evaluate('marked', id + '/lost-a-load')) throw Error('The riders took a load from a guarded cart.');
  await evaluate('placeCar', point('town-gate'), point('tally-store'));
  await evaluate('advance', .25);
  await use(.6);
  await walk(point('tally-store'));
  await wait('phase', id, 'again');
  await context.screenshot('long-haul-parts-home');
  await use();
  await wait('choose', "I'll leave the next trip with you");
  await evaluate('advance', .5);
  await wait('phase', id, null, 'finished');
}
