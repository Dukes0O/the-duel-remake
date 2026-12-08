// One memory-only tail: see the ruts out of the Walkers' camp, hear Rell count the tenth, follow the wagon from the
// crossing to the Grey Camp the next dusk without being seen, and drive the wagon's back road out to the Tin Town road.
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {ashWagonSpot} from '../../src/world/open/content/ash-wagon-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export function scenarioWorld() {
  return applyEffects(newWorld({seed: 1234, night: 13, embers: 8}), {id: 'qa/ash-wagon', effects: [
    {type: 'thread', id: 'ash-wagon', to: 'sign'},
  ]}).world;
}

export async function run(context) {
  const id = 'ash-wagon', world = scenarioWorld();
  const point = spot => ashWagonSpot(world, spot);
  const ruts = point('ruts'), crossing = point('crossing'), rell = point('rell');
  // The car starts 110 metres out on the ruts, where they can be made out (ASH-WAGON-FIXES: within 40 m of them).
  const span = Math.hypot(crossing.x - ruts.x, crossing.z - ruts.z);
  const start = {x: ruts.x + (crossing.x - ruts.x) / span * 110, z: ruts.z + (crossing.z - ruts.z) / span * 110};
  const parked = {x: rell.x + (crossing.x - rell.x) / span * 8, z: rell.z + (crossing.z - rell.z) / span * 8};
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, start, ruts);
  await evaluate('advance', 3.5);
  await wait('phase', id, 'count');

  await evaluate('placeCar', parked, rell);
  await evaluate('advance', .25);
  await use(.6);
  await walk(rell);
  await wait('choose', "I'll follow it without letting them see me");
  await evaluate('advance', .5);
  await wait('phase', id, 'follow');

  // The wagon comes the next night at dusk.
  await evaluate('nextNight', DUSK_START + 5);
  await evaluate('placeCar', crossing, point('wagon'));
  await evaluate('advance', .5);
  await wait('mission', id + '/follow');
  await context.screenshot('ash-wagon-tail-from-the-crossing');
  await evaluate('placeCar', point('yard-shade'), point('lookout'));
  await evaluate('advance', .5);
  await wait('phase', id, 'back-road');

  await evaluate('placeCar', point('yard-back'), point('back-road-bend'));
  await evaluate('advance', .5);
  await wait('mission', id + '/back-road');
  await evaluate('placeCar', point('back-road-bend'), point('back-road-exit'));
  await evaluate('advance', .5);
  await evaluate('placeCar', point('back-road-exit'), point('back-road-bend'));
  await evaluate('advance', .5);
  await wait('phase', id, null, 'learned');
}
