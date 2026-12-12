// RAID-AND-RACE-SIGNALS: the Salt Mile's start and finish at the player's own camera, with memory-only storage. At dusk
// the driver stakes a promise at Lug's tin, races Lug for the pot and gets straight back into the car beside Parrot.
// Four pictures: GO, the moment the car is let go; the last mark, with the words saying where the line is; the last
// hundred metres with the finish gate ahead; and the line itself, with the result on the screen. The car is put along the mile a tenth of a second at
// a time, a little faster than Lug, on the strip's left half; the chase camera follows it as in play.
import {newWorld} from '../../src/world/open/open-record.js';
import {applyEffects} from '../../src/world/open/open-effects.js';
import {DUSK_START} from '../../src/world/open/day-rule.js';
import {saltMilePlace} from '../../src/world/open/content/salt-mile-places.js';
import {openFriendsScenario} from '../open-friends-harness.mjs';

// The open land's words are drawn on the screen's next frame, in the race callout's line.
const caption = () => document.querySelector('#callout-text')?.textContent ?? '';
const race = () => {
  const active = window.__qaApp.duel.state.arena.worldJob.open.parts.missions?.active;
  return active ? {elapsed: active.state.elapsed, index: active.state.index, path: active.state.route.path,
    metres: active.state.route.metres, decided: active.state.decided?.outcome ?? null} : null;
};
// A point `along` metres down the route, `left` metres to its left, as the race kind measures a side.
const onRoute = (path, metres, along, left) => {
  let leg = 1;
  while (leg < path.length - 1 && metres[leg] < along) leg++;
  // Past the last mark the point runs on beyond the line.
  const a = path[leg - 1], b = path[leg], part = Math.max(0, (along - metres[leg - 1]) / (metres[leg] - metres[leg - 1]));
  const share = leg === path.length - 1 ? part : Math.min(1, part);
  const heading = Math.atan2(b.x - a.x, b.z - a.z);
  return {x: a.x + (b.x - a.x) * share + Math.cos(heading) * left, z: a.z + (b.z - a.z) * share - Math.sin(heading) * left, heading};
};

export async function run(context) {
  await context.command('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
  const id = 'salt-mile';
  const world = applyEffects(newWorld({seed: 1234, night: 7, embers: 8, scrap: 32}), {
    id: 'qa/salt-mile', effects: [{type: 'thread', id, to: 'stake'}],
  }).world;
  const spot = name => saltMilePlace(['salt-course', name]);
  const start = spot('start'), lug = spot('lug'), parrot = spot('parrot');
  const parked = {x: start.x - 10, z: start.z + 6};
  const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, world, parked, start);
  await evaluate('setClock', DUSK_START + 180);
  await evaluate('advance', .5);
  await use(.6);
  await walk({x: lug.x - 1.5, z: lug.z});
  await wait('choose', "I'll put up my word for twelve scrap.");
  await evaluate('advance', 10.4);
  await walk({x: parrot.x - 1.5, z: parrot.z});
  await wait('choose', "I'll race Lug for the pot.");
  await evaluate('advance', .4);
  await wait('phase', id, 'mile');
  await evaluate('placeCar', parked, start);
  await evaluate('advance', .2);
  await wait('mission', id + '/race');

  // The count, to GO.
  const read = async () => context.evaluate('(' + race + ')()');
  const shows = (words, label) => context.waitFor('(' + caption + ')() === ' + JSON.stringify(words), label, 30000);
  for (let tick = 0; tick < 60 && (await read()).elapsed < 3.05; tick++) await evaluate('advance', .1);
  await shows('Go! Drive for the first pair of drums.', 'GO on the screen');
  await context.screenshot('salt-mile-go');

  // Down the mile at 62 m/s of race time, a little faster than Lug, 2 m left of the strip's middle with Lug on its right.
  // The page's own frames run on between the scene's steps, so the car is put where the race's clock says it should be.
  // The finish is named as the car passes the last mark (drum three, halfway down the last leg), and its words stay up
  // for their reading time; pictures as they show, 100 m short of the line with the gate ahead, and at the line.
  let state = await read(), shots = 0;
  const last = state.metres.at(-1), named = 'The finish line is under the banner at the last pair of drums.';
  for (let tick = 0; tick < 600 && shots < 3; tick++) {
    const along = Math.min(last + 6, -3 + 62 * Math.max(0, state.elapsed - 3.05));
    const at = onRoute(state.path, state.metres, along, -2), ahead = onRoute(state.path, state.metres, along + 6, -2);
    await evaluate('placeCar', at, ahead);
    await evaluate('advance', .1);
    state = await read() ?? state;
    if (shots === 0 && state.index === state.path.length - 1) {
      await shows(named, 'the finish ahead on the screen');
      await context.screenshot('salt-mile-finish-named');
      shots++;
    } else if (shots === 1 && along >= last - 100) {
      await context.screenshot('salt-mile-finish-ahead');
      shots++;
    } else if (shots === 2 && state.decided) {
      // The car is just over the line, the gate overhead behind the camera's car.
      console.log('decided at the line: ' + state.decided);
      await shows('You crossed the line first.', 'the result on the screen at the line');
      await context.screenshot('salt-mile-result-at-the-line');
      shots++;
    }
  }
  if (shots < 3) throw Error('The race did not reach the line.');
}
