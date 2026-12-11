// One memory-only evening on the stand path (ASH-WAGON-FIXES): the wagon was turned back, and the player walks up to
// Rell at dusk. She says the Ash Men come once it is dark and offers to wait; after dark she sees their lamps coming,
// the player stands with the Walkers, and three Ash Men walk in from the dark with lamps at their belts while the player
// holds the lent hand flamer.
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {ashWagonSpot} from '../../src/world/open/content/ash-wagon-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export function scenarioWorld() {
  return applyEffects(newWorld({seed: 1234, night: 14, embers: 8}), {id: 'qa/ash-wagon-stand', effects: [
    {type: 'thread', id: 'ash-wagon', to: 'answer'},
    {type: 'mark', id: 'ash-wagon/wagon-stopped'},
  ]}).world;
}

export async function run(context) {
  const id = 'ash-wagon', world = scenarioWorld();
  const point = spot => ashWagonSpot(world, spot);
  const rell = point('rell'), ruts = point('ruts'), crossing = point('crossing');
  const span = Math.hypot(crossing.x - rell.x, crossing.z - rell.z);
  const toward = metres => ({x: rell.x + (crossing.x - rell.x) / span * metres, z: rell.z + (crossing.z - rell.z) / span * metres});
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, toward(10), rell);
  await evaluate('setClock', DUSK_START + 60);
  await evaluate('advance', .25);
  await use(.6);
  // Three metres from Rell, a little short of where her own talk starts.
  await walk(toward(3));
  await evaluate('advance', .5);
  await context.screenshot('ash-wagon-rell-asks-to-wait-for-dark');
  await wait('choose', "I'll wait here with you until dark");
  await evaluate('advance', .5);
  await context.screenshot('ash-wagon-lamps-coming-after-dark');
  await wait('choose', "I'll stand here with you");
  await evaluate('advance', .5);
  await wait('mission', id + '/defend');
  // Out to the head of the ruts, then a step down the road, facing the dark the first man walks in from.
  await walk(ruts);
  const road = point('camp-road'), out = Math.hypot(road.x - ruts.x, road.z - ruts.z);
  await walk({x: ruts.x + (road.x - ruts.x) / out * 2, z: ruts.z + (road.z - ruts.z) / out * 2});
  await evaluate('advance', 2);
  await context.screenshot('ash-wagon-ash-men-walk-in-with-lamps');
  // The man on the road sets out 4 s in and walks the 40 m to the ruts in about 11 s (OPEN-T-ROAD-SECOND-DRIVE).
  await evaluate('advance', 11);
  await context.screenshot('ash-wagon-ash-men-close-with-the-flamer');
}
