import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DARK_START, DUSK_START} from '../../src/world/open/day-rule.js';
import {HANGAR_ID, HANGAR_PLACES as p} from '../../src/world/open/content/the-hangar-places.js';
import {NIGHT_2_SITES} from '../../src/world/jobs/night-2-sites.js';
import {scablandsFloorsAt, scablandsSurfaceHeightAt} from '../../src/world/scablands-ground.js';
import {pageFunctions as common} from './open-burned-scout.mjs';
import {pageFunctions as toll} from './open-mall-road-toll.mjs';
import {pageFunctions as camp} from './open-burned-camp.mjs';

export const pageFunctions = {
  memoryMenu: common.memoryMenu, temporaryPlayerReady: common.temporaryPlayerReady, temporaryPlayer: common.temporaryPlayer,
  actionReady: common.actionReady, click: common.click, roamReady: common.roamReady, placeCar: common.placeCar,
  advance: camp.advance, drive: camp.drive, walkAt: camp.walkAt, choose: toll.choose,
  loadWorld: (world, dark) => {
    const {open} = window.__qaApp.duel.state.arena.worldJob;
    open.world = world;
    open.daySeconds = dark;
    open.partOfDay = 'dark';
  },
  clock: (seconds, part) => {
    const {open} = window.__qaApp.duel.state.arena.worldJob;
    open.daySeconds = seconds;
    open.partOfDay = part;
  },
  beat: (id, value, ended = false) => {
    const record = window.__qaApp.duel.state.arena.worldJob.open.world.open.threads[id];
    return record?.[ended ? 'end' : 'beat'] === value;
  },
};
export const pageSource = (name, ...values) =>
  '(' + pageFunctions[name] + ')(' + values.map(value => JSON.stringify(value)).join(', ') + ')';

export async function run(context) {
  const seed = 1234;
  const world = applyEffects(newWorld({seed, night: 7, scrap: 110}), {id: 'qa/hangar', effects: [
    {type: 'thread', id: HANGAR_ID, to: 'lamp'},
  ]}).world;
  const evaluate = (name, ...values) => context.evaluate(pageSource(name, ...values));
  const wait = (name, ...values) => context.waitFor(pageSource(name, ...values), name, 120000);
  const use = async () => {
    for (const type of ['keyDown', 'keyUp']) {
      await context.command('Input.dispatchKeyEvent', {type, key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70});
      await evaluate('advance', 1 / 30);
    }
  };
  await context.navigate('/tools/menu-check.html?flags=story-choices,crew-gear&seed=' + seed + '&harness=open-the-hangar');
  await wait('memoryMenu');
  await wait('temporaryPlayerReady');
  await evaluate('temporaryPlayer', seed);
  for (const action of ['wasteland-visit', 'yard-cards', 'story-open-roam']) {
    await wait('actionReady', action);
    await evaluate('click', action);
  }
  await wait('roamReady');
  await evaluate('loadWorld', world, DARK_START);
  const car = p['car-stop'], bay = p['east-bay'];
  if (scablandsFloorsAt(p.approach.x, p.approach.z, []) !== 1) throw Error('The Hangar approach must be off all decks.');
  await evaluate('placeCar', p.approach, car);
  await evaluate('advance', 3.2);
  await wait('beat', HANGAR_ID, 'east-bay');
  await evaluate('drive', car, 3, 25);
  await use();
  await evaluate('walkAt', {...bay, y: scablandsSurfaceHeightAt(bay.x, bay.z)});
  // The east bay at night, under the standing ribs of the one ruin, with the lamp, the beds and the tarped engines.
  await context.screenshot('hangar-east-bay-at-night');
  await use();
  await wait('choose', "I'll ask Auntie Solder to decide");
  await evaluate('advance', .3);
  await wait('beat', HANGAR_ID, 'auntie');
  const hearth = NIGHT_2_SITES.hearthFront.position;
  await evaluate('walkAt', hearth);
  await wait('beat', HANGAR_ID, 'housed', true);
  await context.screenshot('hangar-family-housed');
  // The site itself with the Hangar found, seen from in front of the ruin's open end: by day, then at night.
  const front = {x: p.roof.x + 2, z: p.roof.z + 26}, inside = {x: p.roof.x + 2, z: p.roof.z - 12};
  if (scablandsFloorsAt(front.x, front.z, []) !== 1) throw Error('The Hangar picture spot must be off all decks.');
  for (const [name, seconds, part] of [['hangar-site-by-day', DUSK_START - 300, 'day'], ['hangar-site-at-night', DARK_START, 'dark']]) {
    await evaluate('clock', seconds, part);
    await evaluate('placeCar', front, inside);
    await evaluate('advance', .5);
    await context.screenshot(name);
  }
}
