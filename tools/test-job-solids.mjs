// SOLID-BY-DEFAULT (docs/board/cards/SOLID-BY-DEFAULT.md): what has a body in a job is solid to the player's car in every job and every step, by default,
// and a check fails when something with a drawn body can be driven through. Kyle, 10 December 2026: "we shouldn't be forced to catch [it] in review,
// but rather as a default build that a solid object is a solid."
//
//   1. Census: every actor definition of every job (Night 1, 2, 5, Day 3, 4, the gas runs, the field battle and Night 5's road battle) that is drawn with a
//      body (a car, Big Bess, the furnace) has a body (`jobBodyOf`), or says `passable: '<reason>'`. The passable ones are listed here by name.
//   2. Every story step, with its actors placed: each actor with a body is in the job's solid grid, as a box of its drawn size, and none with a body is missing.
//   3. Driven: in a real Duel, a car driven flat out at Big Bess, at the furnace and at a road rider is stopped by each and never ends up inside it;
//      with the cars taken out of the grid the same drive goes through (the check can fail). A car that meets Bess takes nothing from her and she takes
//      no harm from it; the furnace's door is still rammed by its own rule.
//   4. Things meant to give way (cactus, small tree, sign post, the Deep's rocks) are listed as "breaks" or "pushes", and their own rules still say so.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import '../src/story/ember-lines.js';
import {syncJobCarSolids} from '../src/arena/modes/world-job.js';
import {BIG_MACHINE_BOXES, CAR_BODY, GIVES_WAY, jobBodyOf, passableReason} from '../src/world/jobs/job-bodies.js';
import {SOLID_GRID} from '../src/world/scablands-solids.js';
import {night1Job} from '../src/world/jobs/night-1.js';
import {night2Job} from '../src/world/jobs/night-2.js';
import {night5Job} from '../src/world/jobs/night-5.js';
import {night5RoadBattle} from '../src/world/jobs/night-5-last.js';
import {day3Job} from '../src/world/jobs/day-3.js';
import {day4Job} from '../src/world/jobs/day-4.js';
import {gasRunJob, fieldBattleJob} from '../src/world/jobs/gas-run.js';
import {newWorld} from '../src/world/open/open-record.js';
import {nightLedger} from './nights-things-stand.mjs';
import {roadsideScenery} from '../src/destructibles.js';
import {pushKeeps} from '../src/deep/deep-rocks.js';
import {play} from './night-5-furnace-driver.mjs';

// ---- 0. The rule itself ---------------------------------------------------------------------------------------------------------------------
assert.equal(jobBodyOf({id: 'rider', renderCar: 'falcone_f42'})?.halfZ, CAR_BODY.halfZ, 'A car-drawn actor has a car body.');
assert.equal(jobBodyOf({id: 'rider', renderCar: 'falcone_f42', passable: 'a ghost car'}), null, 'Only a named reason makes a body passable.');
assert.ok(jobBodyOf({id: 'rider', renderCar: 'falcone_f42', passable: ''}), 'An empty reason is not a reason.');
assert.ok(jobBodyOf({id: 'rider', renderCar: 'falcone_f42', passable: true}), 'passable: true is not a reason either.');
assert.equal(passableReason({passable: 'a ghost car'}), 'a ghost car');
assert.equal(jobBodyOf({id: 'a-person-on-foot', x: 1, z: 2}), null, 'People on foot have their own rules, not a car body.');
for (const [id, box] of Object.entries(BIG_MACHINE_BOXES)) {
  const body = jobBodyOf({id, renderCar: false});
  assert.ok(body?.machine, `${id} has a body though it is not drawn as a car.`);
  assert.equal(body.halfX, box.halfX); assert.equal(body.halfZ, (box.maxZ - box.minZ) / 2); assert.equal(body.height, box.height);
}

// ---- 1. Census ------------------------------------------------------------------------------------------------------------------------------
const world5 = newWorld({seed: 37, night: 5, embers: 2}), world4 = newWorld({seed: 37, night: 4, embers: 9});
const chapter = {ledger: nightLedger([]), lastNight: {aid: {}, first: 'road'}};
const JOBS = {
  'night 1': night1Job(37), 'night 2': night2Job(37), 'night 5': night5Job(37, {world: world5}), 'night 5 road battle': {steps: [night5RoadBattle(chapter)]},
  'day 3': day3Job(37, {world: world4}), 'day 4': day4Job(37, {world: world4}),
  'gas run long': gasRunJob({road: 'long'}), 'gas run boneyard': gasRunJob({road: 'boneyard'}), 'field battle': fieldBattleJob({runs: 0}),
};
// An actor definition drawn with a body: a car (`renderCar` or `physicsCar`) or one of the big machines. The Wash's rider fight is not a job actor: its riders are the
// arena's own opponents, with their own car-to-car contact.
const drawn = def => def && typeof def.id === 'string' && (Object.hasOwn(BIG_MACHINE_BOXES, def.id) || def.renderCar || def.physicsCar);
function actorDefs(value, out = [], depth = 0) {
  if (!value || typeof value !== 'object' || depth > 9) return out;
  if (Array.isArray(value)) { for (const item of value) actorDefs(item, out, depth + 1); return out; }
  if (drawn(value)) out.push(value);
  for (const [key, child] of Object.entries(value)) if (!['path', 'captions', 'scene', 'riders', 'start'].includes(key)) actorDefs(child, out, depth + 1);
  return out;
}
const passableList = [];
const census = {};
for (const [name, job] of Object.entries(JOBS)) {
  job.steps.forEach((step, index) => {
    for (const def of actorDefs(step)) {
      const key = def.id.replace(/\d+/g, '#');
      (census[name] ??= new Set()).add(key);
      const body = jobBodyOf({...def, renderCar: def.renderCar || def.physicsCar});
      const reason = passableReason(def);
      if (reason) { passableList.push(`${name}, step ${step.id ?? index}: ${def.id}: ${reason}`); continue; }
      assert.ok(body, `${name}, step ${step.id ?? index}: ${def.id} is drawn with a body and has none. Give it one, or name why it is passable (passable: '<reason>').`);
    }
  });
}
for (const job of ['gas run long', 'gas run boneyard', 'field battle', 'day 3', 'day 4', 'night 5 road battle']) {
  assert.ok(census[job]?.has('big-bess'), `The census sees Big Bess in ${job}.`);
}
assert.ok(census['night 5']?.has('old-smoke-furnace') && census['night 5 road battle']?.has('old-smoke-furnace') && census['field battle']?.has('old-smoke-furnace'),
  'The census sees the furnace in Night 5, its road battle and the field battle.');
for (const job of ['night 2', 'night 5 road battle', 'day 3', 'day 4']) {
  assert.ok([...census[job] ?? []].some(id => /rider|scout/.test(id)), `The census sees a rider's car in ${job}.`);
}
console.log(`census: ${Object.values(census).reduce((n, ids) => n + ids.size, 0)} kinds of body in ${Object.keys(census).length} jobs; passable by a named reason: ${passableList.length ? '\n  ' + passableList.join('\n  ') : 'none'}`);

// ---- 2. Every step, with its actors placed -----------------------------------------------------------------------------------------------------
const startOf = def => def.start?.position ?? def.start ?? def.path?.[0]?.position ?? def.path?.[0] ?? null;
let stepsChecked = 0, bodiesChecked = 0;
for (const [name, job] of Object.entries(JOBS)) {
  job.steps.forEach((step, index) => {
    const defs = actorDefs(step).filter(def => startOf(def));
    if (!defs.length) return;
    const worldJob = {actors: defs.map((def, n) => ({id: def.id, position: {x: 100 + n * 40, y: 0, z: 200}, heading: n * .4, health: 100,
      renderCar: def.renderCar || def.physicsCar || null, ...(passableReason(def) ? {passable: def.passable} : {})})), job: {steps: [step], stepIndex: 0}};
    syncJobCarSolids(worldJob, {course: {solidGrid: SOLID_GRID}});
    const expected = worldJob.actors.filter(actor => jobBodyOf(actor));
    const cars = worldJob.solidGrid?.cars ?? [];
    assert.deepEqual(cars.map(car => car.jobActor.id).sort(), expected.map(actor => actor.id).sort(),
      `${name}, step ${step.id ?? index}: the solid grid holds exactly the actors with a body.`);
    for (const car of cars) {
      const body = jobBodyOf(car.jobActor), actor = car.jobActor;
      assert.equal(car.halfX, body.halfX); assert.equal(car.halfZ, body.halfZ); assert.equal(car.height, body.height);
      assert.ok(Math.abs(car.x - (actor.position.x + Math.sin(actor.heading) * body.centreZ)) < 1e-9 &&
        Math.abs(car.z - (actor.position.z + Math.cos(actor.heading) * body.centreZ)) < 1e-9, `${actor.id}'s box is centred where it is drawn.`);
      bodiesChecked++;
    }
    stepsChecked++;
  });
}
assert.ok(stepsChecked >= 10 && bodiesChecked >= 20, `The walk covers real ground (${stepsChecked} steps, ${bodiesChecked} bodies).`);
console.log(`placement: ${bodiesChecked} bodies in ${stepsChecked} steps are all in the solid grid`);

// ---- 3. Driven ----------------------------------------------------------------------------------------------------------------------------------
const FLAGS = {'hidden-road': true, arsenal: true, 'arsenal-wave3': true, 'warlord-cards': true, 'crew-gear': true};
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const worldOf = duel => duel.state.arena.worldJob;
// The gap from a point to a body's box (0 inside it), in the actor's own frame.
function gapTo(actor, point) {
  const body = jobBodyOf(actor), h = actor.heading ?? 0;
  const dx = point.x - actor.position.x, dz = point.z - actor.position.z;
  const along = dx * Math.sin(h) + dz * Math.cos(h) - body.centreZ, lateral = dx * Math.cos(h) - dz * Math.sin(h);
  return Math.hypot(Math.max(0, Math.abs(lateral) - body.halfX), Math.max(0, Math.abs(along) - body.halfZ));
}
function drive({riders, solids = true, seconds, targets}) {
  const road = night5RoadBattle(chapter);
  const job = fieldBattleJob({runs: 0, difficulty: 'medium'});
  const step = {...road, then: 'done', ambushes: [], ...(riders ? {} : {roadRiders: []})};
  const duel = new Duel({seed: 1, featureFlags: FLAGS});
  duel.state.wastelandGateDiscovered = true;
  assert.equal(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 1, cpuDifficulty: 'medium', opponents: [],
    weaponLoadout: ['bomb', 'crossbow', 'star'], arsenalRank: 9, job: {...job, seed: 1, steps: [step]}}), true);
  const s = duel.state, dt = 1 / 60;
  const carPos = () => { const p = duel.course.worldAt(s.s, s.lateral); return {x: p.x, z: p.z, heading: duel.course.at(s.s).heading + s.headingError}; };
  const out = {};
  for (const target of targets) out[target.name] = {minGap: Infinity, reached: false, speedAtReach: null, bessHealth: null};
  for (let tick = 0; tick < seconds / dt; tick++) {
    const world = worldOf(duel), car = carPos();
    if (!solids && world.solidGrid) { world.solidGrid.setCars = function () { this.cars = []; }; world.solidGrid.cars = []; }
    const speed = Math.abs(s.speedMph) * 0.44704, t = s.stageTimeSec;
    const target = targets.find(item => !out[item.name].done && item.pick(world, t, car));
    let input = {throttle: 0, brake: 1, steer: 0, boost: false, interact: false};
    if (target) {
      const actor = target.pick(world, t, car), at = actor.position ?? {x: actor.x, z: actor.z};
      const bearing = Math.atan2(at.x - car.x, at.z - car.z), turn = wrap(bearing - car.heading);
      const want = 30;
      input = {throttle: speed < want ? 1 : 0, brake: 0, steer: Math.max(-1, Math.min(1, -turn * 2.2)), boost: false, interact: false};
      const r = out[target.name], gap = gapTo(actor, car);
      r.minGap = Math.min(r.minGap, gap);
      if (gap < 2.6 && !r.reached) { r.reached = true; r.speedAtReach = speed; r.at = t; }
      if (r.reached && t - r.at > 4) r.done = true;
    }
    // Bess is not harmed by being driven into, before the furnace is out.
    const bess = world.actors.find(a => a.id === 'big-bess');
    if (bess && !world.actors.some(a => a.furnace)) for (const key of Object.keys(out)) if (out[key].bessHealth !== undefined) out[key].bessHealth = bess.health;
    duel.setInput(input);
    duel.step(dt);
    if (targets.every(item => out[item.name].done)) break;
  }
  return out;
}
const pickBess = world => world.actors.find(a => a.id === 'big-bess' && a.position);
const pickFurnace = world => world.actors.find(a => a.furnace && a.position && !a.furnace.dead);
const pickRider = (world, t, car) => world.actors.filter(a => /furnace-rider/.test(a.id) && a.health > 0 && a.position && !a.ramRetreat && !a.ramContact)
  .sort((a, b) => Math.hypot(a.position.x - car.x, a.position.z - car.z) - Math.hypot(b.position.x - car.x, b.position.z - car.z))[0];

const noRiders = drive({riders: false, seconds: 200, targets: [{name: 'Big Bess', pick: pickBess}, {name: 'the furnace', pick: (world, t) => t > 70 ? pickFurnace(world) : null}]});
assert.ok(noRiders['Big Bess'].reached, 'A car driven at Big Bess reaches her.');
assert.ok(noRiders['Big Bess'].minGap > .5, `A car driven flat out at Big Bess does not go into her (closest ${noRiders['Big Bess'].minGap.toFixed(2)} m from her box).`);
assert.equal(noRiders['Big Bess'].bessHealth, 100, 'Big Bess takes no harm from a car that is driven into her.');
assert.ok(noRiders['the furnace'].reached, 'A car driven at the furnace reaches it.');
assert.ok(noRiders['the furnace'].minGap > .5, `A car driven flat out at the furnace does not go into it (closest ${noRiders['the furnace'].minGap.toFixed(2)} m from its box).`);
const withRiders = drive({riders: true, seconds: 150, targets: [{name: 'a road rider', pick: pickRider}]});
assert.ok(withRiders['a road rider'].reached, 'A car driven at a road rider reaches it.');
assert.ok(withRiders['a road rider'].minGap > .5, `A car driven flat out at a road rider does not go into its car (closest ${withRiders['a road rider'].minGap.toFixed(2)} m).`);
// The same drives with the job's cars taken out of the grid go straight in (the check above can fail).
const control = drive({riders: false, solids: false, seconds: 60, targets: [{name: 'Big Bess', pick: pickBess}]});
assert.ok(control['Big Bess'].minGap < .3, `Control: with no cars in the grid the car goes into Big Bess (closest ${control['Big Bess'].minGap.toFixed(2)} m).`);
console.log(`driven: closest to Bess ${noRiders['Big Bess'].minGap.toFixed(2)} m, to the furnace ${noRiders['the furnace'].minGap.toFixed(2)} m, to a rider ${withRiders['a road rider'].minGap.toFixed(2)} m (control, no cars: ${control['Big Bess'].minGap.toFixed(2)} m)`);

// The furnace's glowing door is still rammed by its own rule: a careful driver still breaks doors.
const rammed = play('easy', {ambushes: false, riders: false});
assert.ok(rammed.won && rammed.hits.length >= 1 && rammed.hits.every(hit => hit.door), 'The furnace door still counts when the car rams it.');

// ---- 4. Things meant to give way -------------------------------------------------------------------------------------------------------------
assert.deepEqual(Object.values(GIVES_WAY).filter(rule => !['breaks', 'pushes'].includes(rule)), [], 'Each thing meant to give way is "breaks" or "pushes", never passable.');
assert.ok(roadsideScenery({kind: 'tree', theme: 'desert', id: 'cactus-1'}, 80, 100), 'A cactus still breaks.');
assert.ok(roadsideScenery({kind: 'tree', theme: 'pine', scale: 1, id: 'tree-1'}, 80, 100), 'A small tree still breaks.');
assert.ok(roadsideScenery({signSupport: true, id: 'sign-1'}, 80, 100), 'A sign post still breaks.');
assert.ok(pushKeeps(1) > 0 && pushKeeps(1) <= 1, 'A rock in the Deep is still pushed aside, keeping part of the car\'s speed.');
assert.equal(passableList.length, 0, 'No job actor is passable today. A new one must name its reason, and is listed above.');
console.log('PASS Job solids: everything with a drawn body is solid by default, in every job and step; what is meant to give way says how.');
