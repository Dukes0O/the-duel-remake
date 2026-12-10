// DAY-4-RAID-STALLS: the town raid's stalls and its knock-down hang, checked without a browser.
//  - a knocked-down fighter always gets up somewhere, even with men standing on every clear place (this used to throw, and the
//    throw ended the game's frame loop for good);
//  - a raider's route across the town can be worked out over several steps and comes out the same as when worked out at once;
//  - the stolen embers' lights are a fixed set that stays in the scene for as long as the scene lasts (a light coming or going
//    makes three compile every material again, which stood the game still for seconds);
//  - the raiders' route searches share one budget of samples a step, so three men searching at once cost a step no more than
//    one man (DAY-4-RAID-RENDER-BURSTS: three men at 1000 samples each made steps of 27 ms and frames of 100 to 250 ms).
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {brandAshAim, brandRecoveryPose, brandSites, raidRouteShare} from '../src/world/jobs/brand-sites.js';
import {SOLID_GRID} from '../src/world/scablands-solids.js';
import {createEmberTheft, EMBER_LIGHTS} from '../src/world/ember-theft-look.js';

const sites = brandSites();
const step = {hearth: sites.hearth, hearthFront: sites.hearthFront};

// Everywhere is taken: one solid wider than the town.
const taken = {near: () => [{id: 'crowd', x: sites.hearth.position.x, z: sites.hearth.position.z, heading: 0, halfX: 400, halfZ: 400, shape: 'box'}]};
for (const place of [sites.hearth, sites.lamps[0], sites.lamps[2]]) {
  const pose = brandRecoveryPose(step, place, taken);
  assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.z) && Number.isFinite(pose.y) && Number.isFinite(pose.yaw), 'a pose is still given when every place is taken: ' + place.id);
}
// With the way clear he gets up exactly where he did.
const clear = brandRecoveryPose(step, sites.hearth, SOLID_GRID);
assert.deepEqual({x: clear.x, z: clear.z}, {x: sites.hearthFront.position.x, z: sites.hearthFront.position.z}, 'a clear hearth front is still the place he gets up');

// A route worked out a few samples at a time is the route worked out at once.
const goal = sites.lamps[2].position;
const walker = () => ({...sites.hearthFront.position});
const once = walker();
brandAshAim(once, goal, sites.ashEntries, SOLID_GRID);
assert.ok(once.brandAlley.route.length, 'the route is worked out at once');

const budget = 500, sliced = walker();
let samples = 0;
const counting = {near: (...args) => { samples++; return SOLID_GRID.near(...args); }};
let calls = 0, mostPerCall = 0;
while (!sliced.brandAlley && calls < 20000) {
  const before = samples;
  const aim = brandAshAim(sliced, goal, sites.ashEntries, counting, {budget});
  mostPerCall = Math.max(mostPerCall, samples - before);
  calls++;
  if (!sliced.brandAlley) assert.deepEqual({x: aim.x, z: aim.z}, {x: sliced.x, z: sliced.z}, 'a man with no route yet waits where he is');
}
assert.ok(sliced.brandAlley, 'the sliced route is finished');
assert.ok(calls > 1, 'the search was spread over steps (took ' + calls + ')');
assert.ok(mostPerCall <= budget * 3 + 3, 'no step spent more than its budget of samples (' + mostPerCall + ')');
assert.deepEqual(sliced.brandAlley.route, once.brandAlley.route, 'the route is the same as when worked out at once');
assert.equal(sliced.brandSearch, null, 'the finished search is let go');

// The raiders share one budget of route samples a step.
{
  const men = n => Array.from({length: n}, (_, index) => ({id: 'ash-' + index, brandSearch: index < n ? {} : null}));
  const [first, second, third] = men(3);
  assert.equal(raidRouteShare([], first, 400), 400, 'one man alone has the whole budget');
  assert.equal(raidRouteShare([first], {id: 'new'}, 400), 200, 'a man starting a search beside one searching has half');
  assert.equal(raidRouteShare([first, second, third], first, 400), 133, 'three men searching have a third each');
  const idle = {id: 'idle'};
  assert.equal(raidRouteShare([first, idle, {id: 'walking'}], first, 400), 400, 'men who are not searching do not take a share');
  assert.equal(raidRouteShare(Array.from({length: 30}, (_, i) => ({id: 'm' + i, brandSearch: {}})), idle, 400), 25, 'every man has at least 25 samples a step');
  // Three men who start together, each at his share: the first step has the men added one by one (400, 200, 133), and every step
  // after it spends no more than the whole budget (a count of grid calls is about a seventh more than the samples).
  const crew = [0, 1, 2].map(index => ({...sites.ashEntries[index].position}));
  let spent = 0;
  const spentPerStep = [];
  const count = {near: (...args) => { spent++; return SOLID_GRID.near(...args); }};
  for (let step = 0; step < 60 && crew.some(man => !man.brandAlley); step++) {
    spent = 0;
    for (const man of crew) if (!man.brandAlley) brandAshAim(man, goal, sites.ashEntries, count, {budget: raidRouteShare(crew, man, 400)});
    spentPerStep.push(spent);
  }
  assert.ok(spentPerStep.length > 3, 'three searches take several steps (' + spentPerStep.length + ')');
  assert.ok(spentPerStep[0] <= 400 * 2, 'the first step spent ' + spentPerStep[0] + ' samples');
  assert.ok(spentPerStep.slice(1).every(samples => samples <= 400 * 1.3), 'later steps spent at most the budget (' + Math.max(...spentPerStep.slice(1)) + ')');
}

// The ember lights: a fixed set, kept for the scene's life.
const theft = createEmberTheft();
const lights = () => theft.group.children.filter(child => child.isLight);
assert.equal(lights().length, EMBER_LIGHTS, 'the ember lights are a fixed set');
const inView = () => { let shown = 0; theft.group.traverseVisible(node => { if (node.isLight) shown++; }); return shown; };
const carrier = (id, x) => ({id, x, y: 0, z: 0, yaw: 0, position: {x, y: 0, z: 0}});
theft.update([], 0, true);
assert.equal(inView(), EMBER_LIGHTS, 'the lights are in the scene as the raid begins, with nobody carrying');
assert.ok(lights().every(light => light.intensity === 0), 'and give no light');
theft.update([carrier('a', 1), carrier('b', 3)], 1, true);
assert.equal(inView(), EMBER_LIGHTS, 'a thief lifting an ember changes no light in view');
assert.ok(lights().some(light => light.intensity > 0), 'his ember gives light');
theft.update([carrier('a', 1), carrier('b', 3), carrier('c', 5), carrier('d', 7), carrier('e', 9)], 2, true);
assert.equal(inView(), EMBER_LIGHTS, 'more thieves than lights changes none either');
theft.update([], 3, true);
theft.update([], 20, true);
assert.equal(inView(), EMBER_LIGHTS, 'an ember gone over the wall changes no light in view');
assert.ok(lights().every(light => light.intensity === 0), 'its light has faded out');
theft.update([], 21, false);
assert.equal(inView(), EMBER_LIGHTS, 'the raid ending takes none away');
theft.dispose?.();
console.log('raid stalls ok: the route took ' + calls + ' steps, at most ' + mostPerCall + ' samples in one');
