import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {whoseToolsPlace} from '../../src/world/open/content/whose-tools-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

export async function run(context) {
  const id = 'whose-tools';
  const world = applyEffects(newWorld({seed: 1234, night: 7, embers: 8}), {
    id: 'qa/whose-tools', effects: [{type:'thread', id, to:'blocks'},
      {type:'word', person:'bus-ring', set:'Friendly'}],
  }).world;
  const point = (camp, spot) => whoseToolsPlace([camp, spot], world);
  const bench = point('bus-ring','workbench'), gate = point('glasshouse','tools-gate');
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, point('bus-ring','car-stop'), bench);
  await evaluate('setClock', 125);
  await use();
  await walk(bench);
  await evaluate('advance', 3.5);
  const choose = async words => {
    await use();
    await wait('choose', words);
    await evaluate('advance', .25);
  };
  await choose("I'll go to Marigold");
  await walk(gate);
  await evaluate('advance', .2);
  await choose('Gasket knew whose buggy it was');
  await choose("I'll ask Gasket");
  await walk(bench);
  await walk(gate);
  await wait('phase', id, null, 'trading');
  await context.screenshot('whose-tools-at-the-glasshouse-gate');
}
