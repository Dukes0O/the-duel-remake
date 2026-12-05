import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DARK_START} from '../../src/world/open/day-rule.js';
import {beaconPlace} from '../../src/world/open/content/the-beacon-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export async function run(context) {
  const id = 'the-beacon';
  const world = applyEffects(newWorld({seed:1234, night:7, embers:8}), {
    id:'qa/the-beacon', effects:[
      {type:'thread', id, to:'by-hand'},
      {type:'find', site:'bell-buoy'},
      {type:'mark', id:'night-mail/valve-delivered'},
    ],
  }).world;
  const cargo = beaconPlace(['bell-buoy','unload'],world);
  const lamp = beaconPlace(['bell-buoy','lamp-housing'],world);
  const {evaluate, wait, use, walk} = await openFriendsScenario(context,id,world,cargo,lamp);
  await evaluate('setClock', DARK_START);
  await use();
  await walk(cargo);
  await use();
  await walk(lamp);
  await use(5.2);
  await wait('phase',id,'keep-a-light');
  await evaluate('advance',3.5);
  await use();
  await wait('choose',"Let's light it when Hetty says");
  await evaluate('advance',.4);
  await wait('phase',id,'on-the-word-watch');

  // The memory-only fixture advances one night to reach Hetty's next watch.
  await evaluate('placeCar',cargo,lamp);
  await evaluate('nextNight',DARK_START);
  await evaluate('advance',.5);
  await wait('phase',id,'signal-lamp');
  await use();
  await walk(lamp);
  await use(2.2);
  await wait('phase',id,'signal-return');
  await context.screenshot('the-beacon-lamp-on-hettys-word');
  await evaluate('advance',15.2);
  await wait('phase',id,null,'signal-light');
  await context.screenshot('the-beacon-shutter-closed');
}
