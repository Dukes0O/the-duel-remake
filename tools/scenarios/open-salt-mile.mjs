// OPEN-T-SALT-MILE: one scripted way through The Salt Mile, with memory-only storage. The board is read from the
// shoulder by day; at dusk the driver stakes a promise at Lug's tin, takes Parrot's deal, and then sits still on the
// grid until the race counts it as left.
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {saltMilePlace} from '../../src/world/open/content/salt-mile-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export async function run(context) {
  const id = 'salt-mile';
  const world = applyEffects(newWorld({seed: 1234, night: 7, embers: 8, scrap: 32}), {
    id: 'qa/salt-mile', effects: [{type: 'thread', id, to: 'board'}],
  }).world;
  const spot = name => saltMilePlace(['salt-course', name]);
  const board = spot('board'), start = spot('start'), lug = spot('lug'), parrot = spot('parrot');
  const shoulder = {x: board.x - 12, z: board.z};
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, shoulder, board);
  await evaluate('setClock', 300);
  await evaluate('advance', 4);
  await wait('phase', id, 'stake');
  await context.screenshot('salt-mile-board-from-the-shoulder');

  // Dusk: park short of the line, get out and go to Lug's tin.
  await evaluate('setClock', DUSK_START + 5);
  await evaluate('placeCar', {x: start.x - 10, z: start.z + 6}, start);
  await evaluate('advance', .5);
  await use(.6);
  await walk({x: start.x - 4, z: start.z + 4});
  await evaluate('advance', 1);
  await walk({x: lug.x - 1.5, z: lug.z});
  await wait('choose', "I'll put up my word for twelve scrap.");
  await evaluate('advance', .4);
  await wait('phase', id, 'offer');
  await walk({x: parrot.x - 1.5, z: parrot.z});
  await wait('choose', "I'll let him have it by a length.");
  await evaluate('advance', .4);
  await wait('phase', id, 'mile');
  await context.screenshot('salt-mile-lug-and-parrot-at-dusk');

  // Back in the car: the race puts both cars on the grid and counts three. Sitting still for twenty seconds after
  // the start leaves the race.
  await evaluate('placeCar', {x: start.x - 10, z: start.z + 6}, start);
  await evaluate('advance', .5);
  await wait('mission', id + '/race');
  await evaluate('advance', 2);
  await context.screenshot('salt-mile-on-the-grid');
  for (let second = 0; second < 24; second++) await evaluate('advance', 1);
  await wait('phase', id, 'rematch');
}
