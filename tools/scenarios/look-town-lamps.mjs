// NIGHTS-THINGS: Tin Town's five lamps at night (src/world/brand-lamps.js), the mast's and the west fence's among them, each
// the same town lamp with its pool of light; then the west fence's lamp smothered (src/world/lamp-night-look.js), and the
// mast's. A still step names the raid's five places and which of them burn (`dawnLamps`, as Night 5's dawn does); a lamp that
// goes out while the step is watched is a smothered lamp. Memory-only storage; the look stand of tools/nights-things-stand.mjs.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, near, nightLedger, raise, startNight5} from '../nights-things-stand.mjs';
import {TOWN_RAID_SITES} from '../../src/world/jobs/town-raid.js';

const places = TOWN_RAID_SITES.places, all = places.map(place => place.id);
const at = id => places.find(place => place.id === id).position;
const settle = async (context, seconds = 2) => {
  await context.evaluate(`new Promise(done => setTimeout(done, ${Math.round(seconds * 1000)}))`);
  await context.evaluate(call('frame'));
};
const camera = values => `Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter, {camera: ${JSON.stringify(values)}})`;
const measure = `(() => { const scene = window.__render.scene, shown = node => { for (let n = node; n; n = n.parent) if (!n.visible) return false; return true; };
  return ${JSON.stringify(all)}.map(id => { const lamp = scene.getObjectByName('Town lamp: ' + id);
    return {id, found: !!lamp, pool: shown(lamp?.getObjectByName("The lamp's pool of light")), ash: shown(lamp?.getObjectByName('Ash on the smothered lamp')),
      light: +(lamp?.children.find(node => node.isPointLight)?.intensity ?? 0).toFixed(1)}; }); })()`;

export async function run(context) {
  await startNight5(context, nightLedger([]), 'Lamps look');
  const fence = at('west-fence'), mast = at('mast');
  await context.evaluate(call('stage', {id: 'look', kind: 'night-5-action', action: 'still', stationary: true, seconds: 9999, then: 'done', places, dawnLamps: all,
    camera: cut(raise(near(fence, -9, 14), 3.2), raise(fence, 1.2), 55), chapterStage: {positions: [], footStart: null, carStart: null, resetActors: true}}));
  await context.evaluate("window.__qaApp.duel.state.arena.worldJob.chapter.night = true");
  await settle(context, 6);
  const lit = await context.evaluate(measure);
  for (const lamp of lit) {
    assert.equal(lamp.found, true, lamp.id + ' stands');
    assert.equal(lamp.pool, true, lamp.id + ' throws its pool of light');
    assert.ok(lamp.light > 0, lamp.id + ' lights the ground');
    assert.equal(lamp.ash, false);
  }
  await context.screenshot('west-fence-lamp-lit');

  await context.evaluate(call('patch', {dawnLamps: all.filter(id => id !== 'west-fence')}));
  await settle(context, 3);
  const fenceOut = await context.evaluate(measure);
  const fenceLamp = fenceOut.find(lamp => lamp.id === 'west-fence');
  assert.equal(fenceLamp.pool, false);
  assert.equal(fenceLamp.ash, true, 'the west fence lamp put out while watched is smothered');
  await context.screenshot('west-fence-lamp-smothered');
  await context.evaluate(camera(cut(raise(near(fence, -4, 5.5), 2.1), raise(fence, 1.5), 55)));
  await settle(context, 1.5);
  await context.screenshot('west-fence-lamp-smothered-near');

  await context.evaluate(camera(cut(raise(near(mast, 10, 9), 3), raise(mast, 1.6), 55)));
  await settle(context, 2);
  await context.screenshot('mast-lamp-lit');
  await context.evaluate(call('patch', {dawnLamps: all.filter(id => id !== 'west-fence' && id !== 'mast')}));
  await settle(context, 3);
  const mastOut = await context.evaluate(measure);
  assert.equal(mastOut.find(lamp => lamp.id === 'mast').ash, true, 'the mast lamp smothered');
  await context.screenshot('mast-lamp-smothered');
  await writeFile(join(context.outputDir, 'town-lamps.json'), JSON.stringify({lit, fenceOut, mastOut}, null, 2));
}
