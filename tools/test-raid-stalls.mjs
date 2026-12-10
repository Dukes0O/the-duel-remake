// DAY-4-RAID-STALLS: the town raid's stalls and its knock-down hang, checked without a browser.
//  - a knocked-down fighter always gets up somewhere, even with men standing on every clear place (this used to throw, and the
//    throw ended the game's frame loop for good);
//  - a raider's route across the town can be worked out over several steps and comes out the same as when worked out at once;
//  - the stolen embers' lights are a fixed set that stays in the scene for as long as the scene lasts (a light coming or going
//    makes three compile every material again, which stood the game still for seconds);
//  - the raiders' route searches share one pool of samples a step, first come first served, so that men searching at once cost a step
//    no more than one man, the first to arrive is away as soon as if he were alone, and a man still walking his old route gives way to
//    a man standing still, up to the largest group a raid can make, 14 (DAY-4-RAID-RENDER-BURSTS: three men at 1000 samples each made
//    steps of 27 ms and frames of 100 to 250 ms).
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {brandAshAim, brandRecoveryPose, brandSites, someoneStanding} from '../src/world/jobs/brand-sites.js';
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

// The raiders share one pool of route samples a step, first come first served.
{
  const TOTAL = 600;
  const crew = [0, 2, 4, 6, 8].map(index => ({...sites.ashEntries[index % sites.ashEntries.length].position}));
  const goals = [sites.lamps[0], sites.lamps[1], sites.lamps[2], sites.hearth, sites.lamps[1]].map(place => place.position);
  // One man alone, for his own time.
  const alone = {...crew[0]};
  let aloneSteps = 0;
  while (!alone.brandAlley && aloneSteps < 3000) { aloneSteps++; brandAshAim(alone, goals[0], sites.ashEntries, SOLID_GRID, {pool: {left: TOTAL}}); }
  assert.ok(alone.brandAlley, 'a man alone finishes his route');
  // Five men searching in one step each; the pool is made new every step.
  let spent = 0;
  const done = [], count = {near: (...args) => { spent++; return SOLID_GRID.near(...args); }};
  const mostInStep = [];
  for (let step = 1; step <= 3000 && !crew.every(man => man.brandAlley); step++) {
    const pool = {left: TOTAL};
    spent = 0;
    crew.forEach((man, index) => {
      if (man.brandAlley) return;
      brandAshAim(man, goals[index], sites.ashEntries, count, {pool});
      if (man.brandAlley) done[index] = step;
    });
    mostInStep.push(spent);
  }
  assert.ok(crew.every(man => man.brandAlley), 'all five men finish their routes');
  assert.ok(Math.max(...mostInStep) <= TOTAL * 1.3, 'five men searching spent at most the pool in a step (' + Math.max(...mostInStep) + ' grid calls for ' + TOTAL + ' samples)');
  const firstSteps = done[0];
  assert.equal(firstSteps, aloneSteps, 'the man who arrived first is away as soon as if he were alone (' + firstSteps + ' against ' + aloneSteps + ' steps)');
  const lastSeconds = Math.max(...done) / 60;
  assert.ok(lastSeconds < 5, 'the last of five men has his route within 5 s, as long as the walking suite lets one man stand (' + lastSeconds.toFixed(1) + ' s)');
  console.log('five raiders searching together: first away after ' + (firstSteps / 60).toFixed(1) + ' s, last after ' + lastSeconds.toFixed(1) + ' s, at most ' + Math.max(...mostInStep) + ' grid calls in a step');
}

// The largest group the game can make: Night 5's last town raid sends 14 Ash Men (the highest feud's 10, 2 more for an early raid,
// 2 more for the last night; Day 4's raid has at most 12). When a lamp changes hands every man whose way was to it searches again
// in the one step, still walking his old route. A man who has no route yet stands still, and must not wait behind them.
{
  const TOTAL = 600, MEN = 13;
  const entries = sites.ashEntries.map(entry => entry.position);
  const lamp = index => sites.lamps[index % sites.lamps.length].position;
  const walkers = Array.from({length: MEN}, (_, index) => {
    const from = entries[(index * 2) % entries.length], man = {id: 'walker-' + index, x: from.x, y: from.y ?? 0, z: from.z};
    brandAshAim(man, lamp(index), sites.ashEntries, SOLID_GRID);
    assert.ok(man.brandAlley, 'walker ' + index + ' has his first route');
    return man;
  });
  const newcomerFrom = entries[1];
  const newcomerGoal = sites.hearth.position;
  const alone = {x: newcomerFrom.x, y: newcomerFrom.y ?? 0, z: newcomerFrom.z};
  let aloneSteps = 0;
  while (!alone.brandAlley && aloneSteps < 3000) { aloneSteps++; brandAshAim(alone, newcomerGoal, sites.ashEntries, SOLID_GRID, {pool: {left: TOTAL}}); }
  assert.ok(alone.brandAlley, 'a newcomer alone finishes his route');
  // The lamps they were walking to go out: each walker is given a lamp 4 m or more away. The newcomer arrives on the third step.
  const crew = [...walkers.map((man, index) => ({man, goal: lamp(index + 1)})), {man: {x: newcomerFrom.x, y: newcomerFrom.y ?? 0, z: newcomerFrom.z, id: 'newcomer'}, goal: newcomerGoal, from: 3}];
  const men = crew.map(({man}) => man);
  let spent = 0, newcomerDone = 0, lastWalkerDone = 0, mostInStep = 0;
  const count = {near: (...args) => { spent++; return SOLID_GRID.near(...args); }};
  const searching = new Set(walkers);
  for (let step = 1; step <= 20000 && (!newcomerDone || searching.size); step++) {
    const pool = {left: TOTAL};
    spent = 0;
    for (const {man, goal, from = 1} of crew) {
      if (step < from) continue;
      const before = man.brandAlley;
      if (man.id === 'newcomer' ? man.brandAlley : !searching.has(man)) continue;
      brandAshAim(man, goal, sites.ashEntries, count, {pool, giveWay: someoneStanding(men, man)});
      if (man.id === 'newcomer' && man.brandAlley) newcomerDone = step;
      if (man.id !== 'newcomer' && man.brandAlley !== before && !man.brandSearch) { searching.delete(man); lastWalkerDone = step; }
    }
    mostInStep = Math.max(mostInStep, spent);
  }
  assert.ok(newcomerDone, 'the newcomer finishes his route among 13 men searching again');
  assert.ok(newcomerDone - 3 <= aloneSteps + 1, 'the man standing still is away as soon as if he were alone (' + (newcomerDone - 3) + ' steps against ' + aloneSteps + ')');
  assert.ok(searching.size === 0, 'and every walker has his new route in the end');
  assert.ok(mostInStep <= TOTAL * 1.3, 'fourteen men searching spent at most the pool in a step (' + mostInStep + ' grid calls for ' + TOTAL + ' samples)');
  console.log('fourteen men: the one standing still was away after ' + ((newcomerDone - 3) / 60).toFixed(1) + ' s (alone: ' + (aloneSteps / 60).toFixed(1) + ' s); the thirteen walkers all had new routes after ' + (lastWalkerDone / 60).toFixed(0) + ' s, at most ' + mostInStep + ' grid calls in a step');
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
