import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyChoice} from '../src/story/ledger.js';
import {night5Job} from '../src/world/jobs/night-5.js';
import {stepNight5Road} from '../src/world/jobs/night-5-rule.js';
import {stepNight5Escape} from '../src/world/jobs/night-5-last-rule.js';
import {MARKER_LINE_REACH_METRES, passedMarkerLine, takeMarkers} from '../src/world/jobs/night-5-markers.js';
import {NIGHT_5_RECOVER, night5RecoverPlace, recoverNight5Road} from '../src/arena/modes/world-job.js';
import {SCABLANDS_SOLIDS} from '../src/world/scablands-solids.js';
import {placeActor} from '../src/arena/arena-event.js';
import {wrapHeading} from '../src/offroad-physics.js';

// NIGHT-5-BRIDGE-WEDGE. A hand drive at 190 km/h found the car stuck in the bridge's trusses with no way out, and a marker the car had driven
// past, which the step would not end without. Three things are held here: the road's markers are taken in order (a marker the car passes is
// counted as it passes its line), the trusses are a rail a car glances off and runs along at any speed, and R puts a stuck car back on the road.
const MPH = 1.609344;
const line = [{x: 0, z: 0}, {x: 0, z: 100}, {x: 40, z: 200}, {x: 40, z: 300}].map((point, index) => ({id: 'm' + index, position: {...point, y: 0}, radius: 37}));

// ---- 1. Markers in order ------------------------------------------------------------------------------------------------------------------
{
  const to = (x, z) => ({x, z});
  // Touched: inside the radius.
  assert.deepEqual(takeMarkers(line, 0, to(30, 0)), {reached: 1, passed: 0});
  // Not yet there: short of the first marker's line and out of its radius.
  assert.deepEqual(takeMarkers(line, 0, to(0, -60)), {reached: 0, passed: 0});
  // Passed at 190 km/h on the wrong side of the radius: 60 m off the marker but beyond its line, so it is counted, and the next is not.
  assert.deepEqual(takeMarkers(line, 0, to(60, 30)), {reached: 1, passed: 1});
  // A car beyond several lines takes them in order.
  assert.deepEqual(takeMarkers(line, 0, to(60, 125)), {reached: 2, passed: 2});
  // A car far from the marker (carried somewhere else) does not skip the road.
  assert.deepEqual(takeMarkers(line, 0, to(0, 100 + MARKER_LINE_REACH_METRES + 400)), {reached: 0, passed: 0});
  // The last marker's line is square to the way the road came in.
  assert.equal(passedMarkerLine(line, 3, to(40, 330)), true);
  assert.equal(passedMarkerLine(line, 3, to(40, 270)), false);
  // The road step uses it: a car past the first marker's line, with the marker untouched, moves the step on, and an unfinished road is not complete.
  const road = stepNight5Road({path: line}, {reached: 0}, {carPosition: to(60, 30), onFoot: false});
  assert.equal(road.state.reached, 1);
  assert.equal(road.state.passed, 1);
  assert.equal(road.complete, false);
  assert.equal(road.requests[0].place, line[1], 'the marker on the screen is the next one');
  // A car on foot takes nothing; a car beyond the last line completes the road.
  assert.equal(stepNight5Road({path: line}, {reached: 0}, {carPosition: to(40, 330), onFoot: true}).state.reached, 0);
  const done = stepNight5Road({path: line}, {reached: 3}, {carPosition: to(40, 330), onFoot: false});
  assert.equal(done.complete, true);
  assert.deepEqual(done.events, [{type: 'night5BridgeReached'}]);
  // The escape step takes markers the same way.
  const escape = stepNight5Escape({path: line, breakingOut: true}, {reached: 0}, {carPosition: to(60, 30), onFoot: false, actors: []}, .1);
  assert.equal(escape.state.reached, 1);
}

// ---- 2. A real Night 5 job: the trusses at 190 km/h -----------------------------------------------------------------------------------------
const mark = id => ({type: 'mark', id}), word = (person, set) => ({type: 'word', person, set});
const effects = [mark('dot-pies'), mark('school-fire-long-cold'), mark('rule-fire-for-anyone'), mark('paid-ash-toll'), word('walkers', 'Sworn'), word('deck-folk', 'Sworn')];
const opened = newWorld({seed: 37, night: 5, embers: 2});
const world0 = {...opened, ledger: applyChoice(opened.ledger, {id: 'wedge', effects}).ledger};
function startAtBridgeRoad() {
  const duel = new Duel({seed: 37, car: 'falcone_f42', featureFlags: {'hidden-road': true, 'story-choices': true, 'story-night-5': true}});
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', cpuDifficulty: 'easy', opponents: [], job: night5Job(world0.ledger.seed, {world: world0})}));
  const state = duel.state, world = state.arena.worldJob;
  for (let i = 0; i < 20000 && world.job.steps[world.job.stepIndex].id !== 'bridge-road'; i++) {
    const step = world.job.steps[world.job.stepIndex];
    if (step.kind === 'talk') {
      const screen = world.job.stepState.screen;
      if (screen?.phase === 'options') {
        const index = screen.options.findIndex(option => step.id === 'gate' ? option.words.includes("I'll carry it") : option.kind === 'say' && !option.disabled);
        assert.ok(index >= 0, 'a choice at ' + step.id);
        world.talkAction = {type: 'select', index};
      } else if (screen) world.talkAction = {type: 'advance'};
    } else if (step.place?.position && state.onFoot) {
      const {x, y, z} = step.place.position;
      Object.assign(state.fighter, {x, y, z, groundY: y, speed: 0});
    }
    duel.step(1 / 60);
  }
  assert.equal(world.job.steps[world.job.stepIndex].id, 'bridge-road');
  return duel;
}
const truss = SCABLANDS_SOLIDS.find(row => row.id === 'girder-bridge-truss-right'), other = SCABLANDS_SOLIDS.find(row => row.id === 'girder-bridge-truss-left');
const across = {x: Math.cos(truss.heading), z: -Math.sin(truss.heading)}, alongV = {x: Math.sin(truss.heading), z: Math.cos(truss.heading)};
const side = Math.sign((truss.x - (truss.x + other.x) / 2) * across.x + (truss.z - (truss.z + other.z) / 2) * across.z) || 1, inward = {x: -side * across.x, z: -side * across.z};
const insideTruss = (x, z) => { const dx = x - truss.x, dz = z - truss.z; return Math.abs(dx * across.x + dz * across.z) < truss.halfX && Math.abs(dx * alongV.x + dz * alongV.z) < truss.halfZ; };
// The car starts on the deck inside the truss's length, `gap` off its inner face, turned `degrees` toward it so that it touches it about 40 m on.
function runAtTruss(degrees, direction, kmh = 190, seconds = 6) {
  const duel = startAtBridgeRoad(), s = duel.state, a = degrees * Math.PI / 180;
  const reach = Math.min(40, 3.6 / Math.tan(Math.max(a, 1e-3))), gap = 1.32 + reach * Math.tan(a);
  const heading = Math.atan2(alongV.x * direction * Math.cos(a) - inward.x * Math.sin(a), alongV.z * direction * Math.cos(a) - inward.z * Math.sin(a));
  const from = {x: truss.x + inward.x * (truss.halfX + gap) - alongV.x * direction * (reach + 15), z: truss.z + inward.z * (truss.halfX + gap) - alongV.z * direction * (reach + 15)};
  const at = duel.course.nearest(from.x, from.z);
  placeActor(duel, s, {s: at.s, lateral: at.lateral, headingError: wrapHeading(heading - duel.course.at(at.s).heading)}, kmh / MPH);
  const car = () => { const p = duel.course.worldAt(s.s, s.lateral); return {x: p.x, z: p.z}; };
  let inside = false, speedAtEnd = null;
  for (let n = 0; n < seconds * 60; n++) {
    const p = car(), ahead = {x: p.x + Math.sin(heading) * 100, z: p.z + Math.cos(heading) * 100}, now = Math.abs(s.speedMph) * MPH;
    const turn = wrapHeading(Math.atan2(ahead.x - p.x, ahead.z - p.z) - (duel.course.at(s.s).heading + s.headingError));
    duel.setInput({throttle: now < kmh ? 1 : 0, brake: 0, steer: Math.max(-1, Math.min(1, -turn * 2)), boost: false, interact: false});
    duel.step(1 / 60);
    const q = car();
    if (insideTruss(q.x, q.z)) inside = true;
    if (speedAtEnd === null && (q.x - truss.x) * alongV.x * direction + (q.z - truss.z) * alongV.z * direction >= truss.halfZ - 2) speedAtEnd = Math.abs(s.speedMph) * MPH;
  }
  return {duel, inside, speedAtEnd, car};
}
for (const degrees of [3, 12, 30, 45]) for (const direction of [1, -1]) {
  const run = runAtTruss(degrees, direction);
  assert.equal(run.inside, false, `${degrees} degrees, ${direction}: the car is never inside the truss`);
  assert.ok(run.speedAtEnd > 170, `${degrees} degrees, ${direction}: at 190 km/h the car runs the truss's length without sticking (${run.speedAtEnd?.toFixed(0)} km/h at its end)`);
}

// ---- 3. R puts a stuck car back on the road --------------------------------------------------------------------------------------------------
{
  // Square into the truss: more than the rail slides, so the car stops against it. It stays there with the accelerator held.
  const run = runAtTruss(80, 1, 190, 5), {duel} = run, s = duel.state, world = s.arena.worldJob, armour = s.armor;
  assert.ok(Math.abs(s.speedMph) * MPH < 15, 'the car is stopped against the truss');
  for (let n = 0; n < (NIGHT_5_RECOVER.stillSeconds + 1) * 60; n++) { duel.setInput({throttle: 1, brake: 0, steer: 0, boost: false, interact: false}); duel.step(1 / 60); }
  assert.equal(world.night5Lost, true, 'a car that has not moved is offered R');
  const step = world.job.steps[world.job.stepIndex], reached = world.job.stepState.reached ?? 0;
  const expected = night5RecoverPlace(step, world.job.stepState, {x: 0, z: 0});
  assert.equal(recoverNight5Road(duel), true);
  const p = duel.course.worldAt(s.s, s.lateral);
  assert.ok(Math.hypot(p.x - expected.x, p.z - expected.z) < 4, 'the car is back on the road at the last marker driven');
  const heading = duel.course.at(s.s).heading + s.headingError;
  assert.ok(Math.abs(wrapHeading(heading - expected.heading)) < .05, 'facing along the road');
  assert.equal(Math.abs(s.speedMph) < .5, true, 'at rest');
  assert.equal(world.night5Lost, false);
  assert.equal(s.armor, armour, 'its armour is kept');
  // The marker the car had last driven: the one before `reached`.
  const marker = (step.path[Math.max(0, reached - 1)]).position;
  assert.ok(Math.hypot(expected.x - marker.x, expected.z - marker.z) < 1e-6);
  // And it drives on from there.
  for (let n = 0; n < 4 * 60; n++) { duel.setInput({throttle: 1, brake: 0, steer: 0, boost: false, interact: false}); duel.step(1 / 60); }
  assert.ok(Math.abs(s.speedMph) * MPH > 20, 'the recovered car drives off');
  // On foot, paused or on another step, R does nothing for the road.
  s.onFoot = true; assert.equal(recoverNight5Road(duel), false); s.onFoot = false;
}
console.log('PASS Night 5 bridge: markers in order, trusses slide at 190 km/h, R recovers.');
