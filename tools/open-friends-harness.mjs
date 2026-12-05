// Laptop harness. The menu supplies a temporary player and memory-only storage.
import {pageFunctions as scout} from './scenarios/open-burned-scout.mjs';
import {pageFunctions as camp} from './scenarios/open-burned-camp.mjs';
import {pageFunctions as toll} from './scenarios/open-mall-road-toll.mjs';
import {scablandsFloorsAt, scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';

export const pageFunctions = {
  memoryMenu: scout.memoryMenu, temporaryPlayerReady: scout.temporaryPlayerReady, temporaryPlayer: scout.temporaryPlayer,
  actionReady: scout.actionReady, click: scout.click, roamReady: scout.roamReady, loadWorld: scout.loadWorld,
  placeCar: scout.placeCar, advance: camp.advance, walkAt: camp.walkAt, choose: toll.choose,
  setClock: seconds => { window.__qaApp.duel.state.arena.worldJob.open.daySeconds = seconds; },
  nextNight: seconds => {
    const {open} = window.__qaApp.duel.state.arena.worldJob;
    open.world.ledger.night++;
    open.daySeconds = seconds;
  },
  phase: (id, beat, end) => {
    const record = window.__qaApp.duel.state.arena.worldJob.open.world.open.threads[id];
    return end ? record?.end === end : record?.beat === beat && !record.end;
  },
};

export function pageSource(name, ...args) {
  return '(' + pageFunctions[name] + ')(' + args.map(value => JSON.stringify(value)).join(', ') + ')';
}

export async function openFriendsScenario(context, id, world, start, destination) {
  const evaluate = (name, ...args) => context.evaluate(pageSource(name, ...args));
  const wait = (name, ...args) => context.waitFor(pageSource(name, ...args), name, 120000);
  const use = async (seconds = 1 / 30) => {
    const interact = type => context.command('Input.dispatchKeyEvent',
      {type, key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70});
    await interact('keyDown');
    await evaluate('advance', seconds);
    await interact('keyUp');
    await evaluate('advance', 1 / 30);
  };
  const walk = async point => {
    await evaluate('walkAt', {...point, y: point.y ?? scablandsSurfaceHeightAt(point.x, point.z)});
    await evaluate('advance', .2);
  };
  await context.navigate('/tools/menu-check.html?flags=story-choices,crew-gear&seed=' + world.seed + '&harness=open-' + id);
  await wait('memoryMenu');
  await wait('temporaryPlayerReady');
  await evaluate('temporaryPlayer', world.seed);
  for (const button of ['wasteland-visit', 'yard-cards', 'story-open-roam']) {
    await wait('actionReady', button);
    await evaluate('click', button);
  }
  await wait('roamReady');
  await evaluate('loadWorld', world);
  if (scablandsFloorsAt(start.x, start.z, []) !== 1)
    throw Error('The car must start clear of bridges and decks.');
  await evaluate('placeCar', start, destination);
  return {evaluate, wait, use, walk};
}
