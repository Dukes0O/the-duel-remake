// NIGHTS-THINGS: the watchtower of src/world/watchtower-look.js at the west fence, standing (and the same frame without it),
// burning at night, black, raised again with new wood on its sooted girders, and its bare frame stood up on the forge crane:
// lying, half raised, and standing with its pins in. Memory-only storage; the look stand of tools/nights-things-stand.mjs.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {call, cut, near, nightLedger, raise, startNight5} from '../nights-things-stand.mjs';
import {night2Point} from '../../src/world/jobs/night-2-sites.js';
import {DAY_4_TOWER_PLACES} from '../../src/world/jobs/day-4-outing.js';

const ID = 'tower-west-fence', at = DAY_4_TOWER_PLACES[ID].position;
const settle = async (context, seconds = 2.5) => {
  await context.evaluate(`new Promise(done => setTimeout(done, ${Math.round(seconds * 1000)}))`);
  await context.evaluate(call('frame'));
};
const chapter = values => `Object.assign(window.__qaApp.duel.state.arena.worldJob.chapter, ${JSON.stringify(values)})`;
const ledger = source => `(() => { const ledger = window.__qaApp.duel.state.arena.worldJob.chapter.ledger; ${source}; return true; })()`;
const stepState = values => `Object.assign(window.__qaApp.duel.state.arena.worldJob.job.stepState, ${JSON.stringify(values)})`;
const measure = (name => {
  const scene = window.__render.scene, tower = scene.getObjectByName(name);
  if (!tower) return {found: false};
  const part = label => tower.getObjectByName(label);
  const shown = node => { for (let n = node; n; n = n.parent) if (!n.visible) return false; return true; };
  const pins = []; tower.traverse(node => { if (/^Watchtower pin, \+z foot$/.test(node.name)) pins.push(+node.position.x.toFixed(3)); });
  const frame = part('Watchtower frame on its pins');
  return {found: true, visible: shown(tower), wood: shown(part('Watchtower deck and breastwork')), burned: shown(part('Watchtower burned wood')),
    fire: shown(part('Watchtower burning')), light: +(part('Light of the burning watchtower')?.intensity ?? 0).toFixed(1),
    eye: shown(part('Watchtower lifting eye')), tilt: +frame.rotation.x.toFixed(3), pins};
}).toString();
const look = name => `(${measure})(${JSON.stringify(name)})`;

export async function run(context) {
  await startNight5(context, nightLedger([{type: 'made', id: ID}]), 'Tower look');
  const camera = cut(raise(near(at, 13, -11), 2.4), raise(night2Point(at.x, at.z), 4.6), 55);
  await context.evaluate(call('stage', {id: 'look', kind: 'night-5-action', action: 'still', stationary: true, seconds: 9999, then: 'done', camera,
    chapterStage: {positions: [], footStart: null, carStart: null, resetActors: true}}));
  await context.evaluate(chapter({dawn: true, night: false}));
  await settle(context, 6);
  const standing = await context.evaluate(look(ID));
  assert.equal(standing.visible, true, 'the tower made stands at the west fence');
  assert.equal(standing.wood, true);
  assert.equal(standing.fire, false);
  assert.equal(standing.tilt, 0, 'the tower stands upright at its place');
  await context.screenshot('tower-standing');

  await context.evaluate(ledger(`ledger.made = ledger.made.filter(id => id !== '${ID}')`));
  await settle(context, 1);
  assert.equal((await context.evaluate(look(ID))).visible, false);
  await context.screenshot('tower-none');

  await context.evaluate(ledger(`ledger.made.push('${ID}')`));
  await context.evaluate(chapter({dawn: false, night: true, camera: cut(raise(near(at, 16, -18), 1.7), raise(night2Point(at.x, at.z), 6.5), 52)}));
  await context.evaluate(stepState({result: {towerBurned: ID}}));
  await settle(context, 5);
  const burning = await context.evaluate(look(ID));
  assert.equal(burning.fire, true, 'the tower burns while the raid says it was burned');
  assert.ok(burning.light > 40, 'the burning tower lights the ground');
  await context.screenshot('tower-burning');

  await context.evaluate(stepState({result: null}));
  await context.evaluate(ledger(`ledger.marks.push('${ID}/burned')`));
  await context.evaluate(chapter({dawn: true, night: false, camera: cut(raise(near(at, 7.5, -8.5), 1.7), raise(night2Point(at.x, at.z), 4.2), 58)}));
  await settle(context, 4);
  const black = await context.evaluate(look(ID));
  assert.equal(black.visible, true, 'a burned tower stands black');
  assert.equal(black.wood, false);
  assert.equal(black.burned, true);
  assert.equal(black.fire, false);
  await context.screenshot('tower-black');

  await context.evaluate(ledger(`ledger.marks.push('${ID}/raised-again')`));
  await settle(context, 2);
  const again = await context.evaluate(look(ID));
  assert.equal(again.wood, true, 'raised again with new wood');
  assert.equal(again.burned, false);
  await context.screenshot('tower-raised-again');

  // The bare frame on the forge crane (src/world/jobs/day-4-outing.js, `day4CraneStep`).
  await context.evaluate(call('patch', {craneControls: true}));
  await context.evaluate(chapter({camera: cut({x: 6004, y: 6, z: 17}, {x: 6017, y: 1.5, z: 2}, 56)}));
  const crane = 'Watchtower on the forge crane', rising = [];
  for (const [lift, picture] of [[0, 'tower-crane-lying'], [.5, 'tower-crane-rising'], [1, 'tower-crane-pinned']]) {
    await context.evaluate(stepState({hooked: true, slew: 1, lift}));
    await settle(context, lift === 1 ? 3.5 : 2);
    const frame = await context.evaluate(look(crane));
    rising.push({lift, ...frame});
    assert.equal(frame.visible, true);
    assert.equal(frame.wood, false, 'the crane stands up the bare frame');
    assert.equal(frame.eye, true);
    await context.screenshot(picture);
  }
  assert.ok(rising[0].tilt < -1.3, 'the frame lies over before it is raised: ' + rising[0].tilt);
  assert.equal(rising[2].tilt, 0);
  assert.deepEqual(rising[2].pins.map(Math.abs), [1.5, 1.5], 'the pins of the two feet that came down are in');
  assert.ok(rising[0].pins.every(x => Math.abs(x) > 1.7), 'those pins stand out while the frame lies over');
  await writeFile(join(context.outputDir, 'watchtower.json'), JSON.stringify({standing, burning, black, again, rising}, null, 2));
}
