// NIGHTS-THINGS: the store robbed (src/world/ember-theft-look.js). An Ash Man carrying an ember from Tin Town's store holds it
// in tongs; its small warm light crosses the dark yard, and when he goes over the east fence the light goes up over the wall
// and away. The carrier is set up as the raid sets him (`stepState.roster[id].phase === 'carrying'` and an actor of that id);
// the raid's own figures draw his body in the raid, so the pictures show the ember and its light. Memory-only storage; the
// look stand of tools/nights-things-stand.mjs.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, near, nightLedger, raise, startNight5} from '../nights-things-stand.mjs';
import {TOWN_RAID_SITES} from '../../src/world/jobs/town-raid.js';

const store = TOWN_RAID_SITES.store.position, escape = {x: 6070, z: 16.8};
const settle = async (context, seconds = 2) => {
  await context.evaluate(`new Promise(done => setTimeout(done, ${Math.round(seconds * 1000)}))`);
  await context.evaluate(call('frame'));
};
const carrier = at => `(() => { const w = window.__qaApp.duel.state.arena.worldJob; w.job.stepState.roster = {'look-thief': {phase: 'carrying'}};
  w.actors = (w.actors || []).filter(actor => actor.id !== 'look-thief');
  ${at ? `w.actors.push({id: 'look-thief', x: ${at.x}, y: 0, z: ${at.z}, yaw: ${Math.atan2(escape.x - store.x, escape.z - store.z)}, position: {x: ${at.x}, y: 0, z: ${at.z}}});` : ''}
  return true; })()`;
// The lights are a fixed set that stays in the raid's scene (src/world/ember-theft-look.js): each ember's light is the one
// standing nearest its tongs.
const measure = `(() => { const shown = node => { for (let n = node; n; n = n.parent) if (!n.visible) return false; return true; };
  const theft = window.__render.scene.getObjectByName('Embers carried off from the store');
  const lights = theft.children.filter(node => node.name === 'Light of the stolen ember');
  const held = theft.children.filter(node => node.name === 'Ember in the tongs' && shown(node));
  return held.map(node => ({x: +node.position.x.toFixed(2), y: +node.position.y.toFixed(2), z: +node.position.z.toFixed(2),
    light: +lights.reduce((best, light) => node.position.distanceTo(light.position) < node.position.distanceTo(best.position) ? light : best).intensity.toFixed(1)})); })()`;

export async function run(context) {
  await startNight5(context, nightLedger([]), 'Store look');
  await context.evaluate(call('stage', {id: 'look', kind: 'night-5-action', action: 'still', stationary: true, seconds: 9999, then: 'done',
    camera: cut(raise(near(store, -10, -6), 2.4), raise(near(store, 14, 2), 1.4), 55), chapterStage: {positions: [], footStart: null, carStart: null, resetActors: true}}));
  await context.evaluate("window.__qaApp.duel.state.arena.worldJob.chapter.night = true");
  await context.evaluate(carrier({x: store.x + 3, z: store.z + .5}));
  await settle(context, 5);
  const carried = await context.evaluate(measure);
  assert.equal(carried.length, 1, 'the stolen ember is drawn in its tongs');
  assert.ok(carried[0].light > 3, 'it gives a small warm light');
  await context.screenshot('store-robbed-carried');

  await context.evaluate(carrier(null));
  await context.evaluate("window.__qaApp.duel.state.arena.worldJob.job.stepState.roster = {}");
  await settle(context, 9);
  assert.equal((await context.evaluate(measure)).length, 0, 'no carrier, no stolen ember');
  await context.screenshot('store-not-robbed');

  // At the east fence: he goes over, and the light goes up over the wall and away.
  await context.evaluate(`Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter, {camera: ${JSON.stringify(cut(raise(near(store, 22, -14), 2), raise({x: 6074, z: 17}, 2.2), 55))}})`);
  await context.evaluate(carrier(escape));
  await settle(context, 2);
  await context.screenshot('ember-at-the-fence');
  const before = (await context.evaluate(measure))[0];
  await context.evaluate(carrier(null));
  await settle(context, 1.7);
  const over = await context.evaluate(measure);
  assert.equal(over.length, 1, 'the light goes on after its carrier has gone over the fence');
  assert.ok(over[0].x > before.x, 'it moves away beyond the fence');
  await context.screenshot('ember-over-the-wall');
  await settle(context, 9);
  assert.equal((await context.evaluate(measure)).length, 0, 'and fades away in the dark');
  await writeFile(join(context.outputDir, 'store-robbed.json'), JSON.stringify({carried, before, over}, null, 2));
}
