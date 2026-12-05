import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DARK_START} from '../../src/world/open/day-rule.js';
import {nightMailPlace} from '../../src/world/open/content/night-mail-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export async function run(context) {
  const id = 'night-mail';
  const world = applyEffects(newWorld({seed:1234, night:7, embers:8}), {
    id:'qa/night-mail', effects:[{type:'thread', id, to:'call'}],
  }).world;
  const point = key => nightMailPlace([id,key],world);
  const {evaluate, wait, use, walk} = await openFriendsScenario(context,id,world,point('park'),point('hut'));
  await evaluate('setClock',DARK_START);
  await evaluate('advance',.25);
  await wait('phase',id,'the-spare');
  await use(.6);
  await walk(point('hut'));
  await evaluate('placeCar',point('salt-fork'),point('bearing'));
  await evaluate('advance',.5);
  await wait('choose',"I'll leave the microphone alone");
  await evaluate('advance',.5);
  await wait('phase',id,'salt-drive');
  for (const key of ['salt-fork','bearing','landing']) {
    await evaluate('placeCar',point(key),point('ladder'));
    await evaluate('advance',.25);
  }
  await wait('phase',id,'before-dawn');
  await use(.6);
  await walk(point('channel'));
  await wait('phase',id,'the-channel');
  await use();
  await wait('choose','Keep it to your ships');
  await evaluate('advance',.25);
  await wait('phase',id,null,'ships-listen');
  await context.screenshot('night-mail-the-patience-answers');
}
