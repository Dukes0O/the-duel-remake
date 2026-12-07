// WILD-PLENTY part 2 (docs/HELI_WILDLIFE.md 3.6, Kyle 6 December 2026): now and then an animal crosses the road for
// the driver to dodge or hit. The crossing is a race rule (src/wildlife-crossing.js), behind the switch
// wildlife-plenty: which animal, how many a race, where on the road, when it steps out, what a hit costs, how a
// computer racer steers round it, and that a race replayed from its recording meets the same crossing, the same hit
// and the same finish. Memory-only: no save is read or written.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Duel} from '../src/game.js';
import {COURSE, CARS, DRIVE} from '../src/config.js';
import {ALL_CIRCUITS} from '../src/circuits/index.js';
import {Course} from '../src/course.js';
import {referenceLap} from '../src/reference-laps.js';
import {SPECIES, COURSE_SPECIES, createPlacementChecker, lapClock, speciesSize, wildlifeSeed} from '../src/wildlife.js';
import {APPROVED_MODEL_IDS, WILDLIFE_MODELS} from '../src/wildlife-models.js';
import {
  CROSSING, CROSSING_DEER, crossingSpecies, crossingCount, planCrossings, crossingSight, crossingDodge, crossingJolt,
} from '../src/wildlife-crossing.js';
import {FALLS, WILDLIFE_VIEW, createWildlifeView, drawnSurfaceHeight} from '../src/wildlife-view.js';
import {strip} from '../src/world-surfaces.js';
import {renderedGroundHeight} from '../src/rendered-ground.js';
import {readFileSync} from 'node:fs';
import {EngineAudio} from '../src/audio.js';
import {App} from '../src/app.js';
import {createFeatureFlags} from '../src/feature-flags.js';

let checks = 0, poolClearance = null;
const ok = (value, label) => { assert.ok(value, label); checks++; };
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const near = (actual, expected, tolerance, label) => { assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} not within ${tolerance} of ${expected}`); checks++; };

const definitions = new Map([...COURSE, ...ALL_CIRCUITS].map(row => [row.id, row]));
const courses = new Map();
const courseFor = id => { if (!courses.has(id)) { const row = definitions.get(id); courses.set(id, new Course(row, row.layoutSeed ?? 1989)); } return courses.get(id); };
const referenceFor = id => referenceLap(id, 'fixed') ?? referenceLap(id, 'route_a');
const MPS = DRIVE.mphToWorld;
const ACTIVE = new Set(['out', 'looking', 'crossing']);

// ---- Which animal crosses -------------------------------------------------------------------------------
// A medium or large ground animal of the course: a deer where it has deer, otherwise its largest common ground
// animal. Never a bird, a lake animal or the rare animal; a course with none has no crossings.
{
  equal([...CROSSING_DEER].sort(), ['mule-deer', 'red-deer', 'roe-deer', 'white-tailed-deer'], 'the deer are the four deer of the species table');
  const species = id => crossingSpecies(id).map(row => row.species);
  equal(species('tremblant-woods'), ['white-tailed-deer'], 'Tremblant Woods: the white-tailed deer');
  equal(species('tremblant-snow'), ['white-tailed-deer'], 'Tremblant Snow: the white-tailed deer');
  equal(species('summit-run'), ['mule-deer'], 'Summit Run: the mule deer');
  for (const id of ['high-country', 'ridge-rally', 'timberline-rush', 'cloudbreak-skyway']) equal(species(id), ['mule-deer'], `${id}: the mule deer`);
  equal(species('ardennes-forest'), ['roe-deer', 'red-deer'], 'Ardennes: a roe deer or a red deer');
  equal(species('alpine-serpent'), ['red-deer'], 'Alpine Serpent: the red deer');
  equal(species('azure-riviera'), ['roe-deer'], 'Azure Riviera: the roe deer');
  equal(species('panorama-ridge'), ['eastern-grey-kangaroo'], 'Panorama Ridge has no deer: its largest ground animal, the kangaroo');
  equal(species('pacific-canyon'), ['coyote'], 'Pacific Canyon has only its coyote while the desert animals are held');
  for (const id of ['red-mesa', 'harbour-lights', 'harbor-highlands', 'neon-docks', 'titan-arena', 'no-such-course']) equal(species(id), [], `${id}: no crossing animal`);
  // Without a deer, the largest ground animal; never a lake animal, a small one, a bird or the rare one.
  equal(crossingSpecies('tremblant-woods', {approved: ['moose', 'black-bear', 'beaver', 'eastern-wolf']}).map(row => row.species), ['moose', 'black-bear'], 'no deer: the moose or the bear, the largest');
  equal(crossingSpecies('tremblant-woods', {approved: ['beaver', 'eastern-wolf']}), [], 'only the lake animal and the rare one: no crossing');
  equal(crossingSpecies('summit-run', {approved: ['raven', 'yellow-bellied-marmot', 'cougar']}), [], 'only a bird, a small animal and the rare one: no crossing');
  for (const id of Object.keys(COURSE_SPECIES)) for (const row of crossingSpecies(id, {approved: Object.keys(WILDLIFE_MODELS)})) {
    const info = SPECIES[row.species], table = COURSE_SPECIES[id];
    ok(info.kind === 'ground' && !info.lake && ['medium', 'large'].includes(info.size), `${id}: ${row.species} is a medium or large ground animal, not of the lake`);
    ok(row.species !== table.rare.species && table.common.some(item => item.species === row.species), `${id}: ${row.species} is one of its common animals`);
  }
}

// ---- How many a race ----------------------------------------------------------------------------------
equal([20, 60, 119, 179, 181, 231, 299, 301, 600].map(crossingCount), [1, 1, 1, 1, 2, 2, 2, 3, 3], 'one for every two minutes of expected race time, at least 1, at most 3');

// ---- Where and when, without a car ------------------------------------------------------------------------
// A second look at the line of sight, made here: from the middle of the road `back` metres before the crossing, every
// metre of the line to the animal on the verge stays over the road or its first metres of verge, and above the ground.
function sightHolds(course, s, side, back) {
  const half = course.roadHalfWidthAt(s), target = course.worldAt(s, side * (half + CROSSING.verge)), eye = course.worldAt(s - back, 0);
  const ty = course.groundAt(s, side * (half + CROSSING.verge)).y + CROSSING.chest, ey = course.groundAt(s - back, 0).y + CROSSING.eye;
  const length = Math.hypot(target.x - eye.x, target.z - eye.z);
  for (let m = 2; m < length - 2; m++) {
    const t = m / length, x = eye.x + (target.x - eye.x) * t, z = eye.z + (target.z - eye.z) * t, y = ey + (ty - ey) * t;
    const n = course.nearest(x, z, s - back + back * t);
    if (Math.abs(n.lateral) > course.roadHalfWidthAt(n.s) + 2.6) return false;
    if (course.groundAt(n.s, n.lateral).y > y - .1) return false;
  }
  return true;
}
const planned = [];
{
  let total = 0, wanted = 0;
  for (const id of ['tremblant-woods', 'tremblant-snow', 'panorama-ridge', 'summit-run', 'high-country', 'ardennes-forest', 'alpine-serpent', 'azure-riviera', 'pacific-canyon']) {
    const course = courseFor(id), reference = referenceFor(id), clock = lapClock(reference, course.length, course.closed), checker = createPlacementChecker(course);
    for (let race = 1; race <= 4; race++) {
      const laps = course.closed ? 2 : 1, args = {course, playDay: 20800, raceNumber: race, laps, referenceLap: reference};
      const plan = planCrossings(args);
      equal(JSON.stringify(planCrossings(args)), JSON.stringify(plan), `${id}: the same day and race give the same crossings`);
      equal(plan.seed, wildlifeSeed(id, 20800, race), `${id}: drawn from the wildlife seed`);
      const expected = clock.lapSeconds * laps;
      near(plan.expectedSeconds, expected, 1e-9, `${id}: the expected race time is the reference lap times the laps`);
      equal(plan.count, crossingCount(expected), `${id}: ${plan.count} crossings for ${expected.toFixed(0)} s`);
      wanted += plan.count; total += plan.crossings.length;
      ok(plan.crossings.length <= plan.count, `${id}: never more than planned`);
      const rows = crossingSpecies(id);
      for (const crossing of plan.crossings) {
        planned.push({id, crossing});
        const label = `${id} race ${race} crossing ${crossing.index}`;
        ok(rows.some(row => row.species === crossing.species) && crossing.size === speciesSize(crossing.species), `${label}: a ${crossing.species}, ${crossing.size}`);
        ok([1, -1].includes(crossing.side), `${label}: from one side or the other`);
        const lap = Math.floor(crossing.raceS / course.length), time = lap * clock.lapSeconds + clock.timeAt(crossing.s);
        ok(time >= CROSSING.quietStart && time <= expected - CROSSING.quietEnd, `${label}: not in the first 15 s or the last 10 s of the race (${time.toFixed(1)} s)`);
        near(course.phase(crossing.raceS), crossing.s, 1e-6, `${label}: its race distance and its place on the lap agree`);
        // Straight enough to see it for 3.6 seconds at the reference lap's speed there, so 3 seconds a fifth faster.
        const pace = Math.max(CROSSING.minPace, 30 / Math.max(.05, clock.timeAt(crossing.s + 15) - clock.timeAt(crossing.s - 15)));
        ok(crossing.clear >= CROSSING.paceMargin * pace * CROSSING.lead - 1e-6, `${label}: ${crossing.clear.toFixed(0)} m of clear sight for ${(pace * CROSSING.paceMargin).toFixed(0)} m/s`);
        ok(sightHolds(course, crossing.s, crossing.side, crossing.clear), `${label}: the line of sight from ${crossing.clear.toFixed(0)} m back holds (checked here)`);
        equal(crossingSight(course, crossing.s, crossing.side), crossing.clear, `${label}: the sight is the module's own measure`);
        // Open ground across: cover on both sides, nothing solid, no lake, tunnel or pit lane on the way.
        const half = course.roadHalfWidthAt(crossing.s);
        ok(!course.tunnelAt(crossing.s), `${label}: not in a tunnel`);
        if (course.pitLane) ok(crossing.s < course.pitLane.entry - 60 || crossing.s > course.pitLane.exit + 60, `${label}: away from the pit lane`);
        for (const sign of [1, -1]) {
          const cover = course.worldAt(crossing.s, sign * (half + CROSSING.cover));
          ok(checker.inspect(cover.x, cover.z, {minEdge: CROSSING.cover - 2, maxEdge: CROSSING.cover + 3, verge: true}), `${label}: cover an animal may stand in on side ${sign}`);
        }
        for (let lateral = -(half + CROSSING.cover); lateral <= half + CROSSING.cover; lateral += .5) {
          if (course.surfaceAt(crossing.s, lateral).road) continue;
          const at = course.worldAt(crossing.s, lateral);
          ok(checker.inspect(at.x, at.z, {minEdge: -Infinity, maxEdge: Infinity, verge: true}), `${label}: open ground ${lateral.toFixed(1)} m across`);
        }
      }
      const times = plan.crossings.map(crossing => crossing.raceS);
      ok(times.every((value, i) => i === 0 || value > times[i - 1] + 200), `${id}: crossings in race order, well apart`);
    }
  }
  ok(total >= .9 * wanted, `most planned crossings find a place (${total} of ${wanted})`);
  ok(new Set(planned.map(row => row.crossing.species)).size >= 5, 'deer of every kind, kangaroos and coyotes cross');
  equal(planCrossings({course: courseFor('tremblant-woods'), playDay: 20800, raceNumber: 1, laps: 2, referenceLap: referenceFor('tremblant-woods'), approved: []}).crossings, [], 'no approved animal: no crossing');
  const arena = definitions.get('titan-arena');
  if (arena) equal(planCrossings({course: courseFor('titan-arena'), playDay: 20800, raceNumber: 1, laps: 1}).crossings, [], 'a Titan arena has none');
}

// ---- The race: switch off changes nothing -------------------------------------------------------------------
const WOODS = COURSE.findIndex(row => row.id === 'tremblant-woods');
const SWITCH_ON = {wildlife: true, 'wildlife-plenty': true};
function startRace({flags = SWITCH_ON, raceNumber = 1, playDay = 20800, car = 'falcone_f42', laps = 2, wildlife = true, opponentCount = 1, cpuDifficulty = 'easy', extra = {}} = {}) {
  const duel = new Duel({seed: 1989, featureFlags: flags});
  const events = [];
  duel.onChange((state, event) => { if (event.wildlifeCrossingHit) events.push({...event.wildlifeCrossingHit, at: +state.stageTimeSec.toFixed(4)}); });
  duel.startCampaign({startStage: WOODS, seed: 1989, mode: 'duel', car, difficulty: 'casual', cpuDifficulty, laps, opponentCount,
    ...(wildlife ? {wildlife: {playDay, raceNumber}} : {}), ...extra});
  return {duel, events};
}
// A plain driver: the curve ahead sets its speed; it holds `lane`.
function pilotInput(duel, {lane = 0, maxMph = 150} = {}) {
  const s = duel.state, course = duel.course;
  let curve = 0;
  for (let look = 0; look <= 140; look += 10) curve = Math.max(curve, Math.abs(course.at(s.s + look).curvature));
  const target = Math.min(maxMph, curve > 1e-5 ? Math.sqrt(DRIVE.maxLateralAccel * duel.car.grip * .75 / curve) / MPS : maxMph);
  return {throttle: s.speedMph < target ? 1 : 0, brake: s.speedMph > target + 6 ? 1 : 0, steer: Math.max(-1, Math.min(1, (s.lateral - lane) * .3 + s.headingError * 1.5)), boost: false};
}
{
  const plain = startRace({flags: {wildlife: true}});
  equal(plain.duel.state.wildCrossing, undefined, 'switch off: the race holds no crossing even when it is offered the day and race');
  const unasked = startRace({wildlife: false});
  equal(unasked.duel.state.wildCrossing, undefined, 'switch on but no day and race given (a recording from before): no crossing');
  const on = startRace();
  const plan = planCrossings({course: on.duel.course, playDay: 20800, raceNumber: 1, laps: 2, referenceLap: referenceFor('tremblant-woods')});
  equal(on.duel.state.wildCrossing.crossings.map(row => [row.index, row.species, row.side, row.raceS, row.clear]), plan.crossings.map(row => [row.index, row.species, row.side, row.raceS, row.clear]), 'switch on: the race holds the planned crossings');
  equal([on.duel.state.wildCrossing.playDay, on.duel.state.wildCrossing.raceNumber], [20800, 1], 'and the day and race it was drawn from');
  ok(on.duel.state.wildCrossing.crossings.every(row => row.phase === 'waiting'), 'every crossing waits for the player');
  // Until a crossing comes out, the race with the switch on is the race with it off, step for step.
  const off = startRace({flags: {wildlife: true}});
  let same = true;
  for (let tick = 0; tick < 120 * 40; tick++) {
    if (on.duel.state.wildCrossing.crossings.some(row => row.phase !== 'waiting')) break;
    const input = pilotInput(on.duel);
    on.duel.setInput(input); off.duel.setInput(input); on.duel.step(1 / 120); off.duel.step(1 / 120);
    const pick = state => JSON.stringify([state.s, state.lateral, state.speedMph, state.rival?.s, state.rival?.lateral, state.traffic.map(car => [car.s, car.lateral])]);
    if (pick(on.duel.state) !== pick(off.duel.state)) { same = false; break; }
  }
  ok(same, 'the switch changes nothing in the race until an animal comes out');
}

// ---- Meeting one: kept on, braked, steered ---------------------------------------------------------------
// The race is driven until its first crossing is over. `react(duel, animal)` gives the input once the animal is out.
function meet({raceNumber, react = null, car = 'falcone_f42', maxMph = 150, opponentCount = 0} = {}) {
  const {duel, events} = startRace({raceNumber, car, opponentCount});
  const s = duel.state, first = s.wildCrossing.crossings[0];
  if (!first) return null;
  let outAt = null, lookedFor = 0, speedBefore = null, damage = JSON.stringify(s.damageZones), hitSpeed = null;
  for (let tick = 0; tick < 120 * 200 && !['down', 'cover', 'passed', 'skipped'].includes(first.phase); tick++) {
    const animalOut = ACTIVE.has(first.phase);
    if (animalOut && outAt === null) outAt = {ahead: first.raceS - s.s, speed: s.speedMph * MPS, time: s.stageTimeSec, lateral: s.lateral};
    duel.setInput(animalOut && react ? react(duel, first, outAt) : pilotInput(duel, {maxMph}));
    speedBefore = s.speedMph;
    const was = first.phase;
    duel.step(1 / 120);
    if (first.phase === 'looking' || was === 'looking') lookedFor += 1 / 120;
    if (first.phase === 'down' && hitSpeed === null) hitSpeed = {before: speedBefore, after: s.speedMph};
  }
  return {duel, events, first, outAt, lookedFor, hitSpeed, damageSame: JSON.stringify(s.damageZones) === damage};
}
const keepOn = (duel, animal, out) => ({throttle: 1, brake: 0, steer: Math.max(-1, Math.min(1, (duel.state.lateral - out.lateral) * .3 + duel.state.headingError * 1.5)), boost: false});
let scene = null;
for (let raceNumber = 1; raceNumber <= 30 && !scene; raceNumber++) {
  const run = meet({raceNumber, react: keepOn});
  if (run && run.outAt && run.first.phase === 'down') scene = {raceNumber, run};
}
ok(scene, 'a race at Tremblant Woods where the first crossing comes out and a driver who keeps on hits it');
{
  const {run, raceNumber} = scene, {first, outAt} = run;
  ok(outAt.ahead / outAt.speed >= CROSSING.sight - .02, `it comes out at least 3 s before the car gets there (${(outAt.ahead / outAt.speed).toFixed(2)} s)`);
  ok(outAt.time >= CROSSING.quietStart, `not in the first 15 s (${outAt.time.toFixed(1)} s)`);
  ok(run.lookedFor >= CROSSING.look[0] - .01 && run.lookedFor <= CROSSING.look[1] + .02, `it stops a moment on the verge, looking at the car (${run.lookedFor.toFixed(2)} s)`);
  equal(first.hitBy, 'player', 'the player hit it');
  const loss = CROSSING.loss[first.size];
  near(run.hitSpeed.after / run.hitSpeed.before, 1 - loss, .03, `a ${first.size} animal costs about ${loss * 100}% of the car's speed`);
  ok(run.damageSame && run.duel.state.majorCrashes === 0 && run.duel.state.impactTimer === 0, 'no damage and no crash');
  equal(run.events.length, 1, 'one hit, announced once');
  equal(run.events[0].by, 'player', 'by the player');
  // Knocked back into a heap, beside or on the road, thrown as section 3.5 throws its size.
  const throwLength = Math.hypot(first.restS - first.raceS, first.restLateral - first.lateral);
  near(throwLength, FALLS[first.size].throw, 1e-6, `thrown ${FALLS[first.size].throw} m on, like a ${first.size} animal knocked down by the road`);
  ok(Math.abs(first.restLateral) < run.duel.course.roadHalfWidthAt(first.s) + CROSSING.cover, 'the heap lies on the road or beside it');
  ok(crossingJolt({...run.duel.state, stageTimeSec: first.hitAt + .01}) > 0, 'the camera jolts');
  ok(crossingJolt({...run.duel.state, stageTimeSec: first.hitAt + CROSSING.jolt.time + .01}) === 0, 'only for a moment');
  // The heap stays for the race and the car passes through it.
  const after = run.duel.state.speedMph;
  for (let tick = 0; tick < 240; tick++) { run.duel.setInput(pilotInput(run.duel)); run.duel.step(1 / 120); }
  ok(first.phase === 'down' && run.events.length === 1, 'the heap stays and is not hit twice');
  ok(run.duel.state.speedMph > after - 25, 'cars pass through a heap');

  // The same race, braking hard when it comes out: it crosses in front and runs into cover.
  const braked = meet({raceNumber, react: () => ({throttle: 0, brake: 1, steer: 0, boost: false})});
  equal(braked.first.phase, 'cover', 'a driver who brakes misses it: it crosses and runs on into cover');
  equal(braked.events.length, 0, 'no hit');
  // Steering: to the side it came from, so it passes in front of the car.
  const steered = meet({raceNumber, react: (duel, animal, out) => {
    const half = duel.course.roadHalfWidthAt(duel.state.s), lane = Math.max(-half + 1.5, Math.min(half - 1.5, out.lateral + animal.side * 4.5));
    return {throttle: 1, brake: 0, steer: Math.max(-1, Math.min(1, (duel.state.lateral - lane) * .3 + duel.state.headingError * 1.5)), boost: false};
  }});
  equal(steered.events.length, 0, 'a driver who steers misses it');
  ok(['cover', 'crossing'].includes(steered.first.phase), 'and it runs on across');
}

// ---- A large animal and the monster truck ------------------------------------------------------------------
{
  // Large: Alpine Serpent's red deer, from the plan alone, then the same rule on the car.
  const big = planned.find(row => row.crossing.size === 'large');
  ok(big, 'a large animal crosses somewhere (Alpine Serpent and the Ardennes have red deer)');
  equal(CROSSING.loss.large, .35, 'a large one costs about 35% of the speed');
  equal(CROSSING.loss.medium, .15, 'a medium one about 15%');
  for (const size of ['medium', 'large']) equal(CROSSING.throw[size], FALLS[size].throw, `a ${size} animal is thrown as section 3.5 throws it`);
  equal(CROSSING.throw.crushed, FALLS.crushed.throw, 'and under the monster truck as it is crushed there');
  ok(CROSSING.jolt.large > CROSSING.jolt.medium, 'a large one jolts the camera harder');
}

// ---- A computer racer steers round it when it can, and otherwise hits it ------------------------------------
// The player is far behind (so the animal waits its longest on the spot) and a racer comes at 60 mph from `gap` metres.
// First with the animal still in cover, to find the racer's own line where it passes; then with the animal standing on
// that line: the racer leaves its line and misses it. Too close to move over, it hits it, under the same rule. The
// same for a Grand Prix field racer (src/race-field-driver.js), with the rest of the field held far back.
{
  function approach({gap, mph = 60, phase, lateral = 0, grandPrix = false}) {
    const {duel} = startRace({raceNumber: scene.raceNumber, opponentCount: 1, extra: grandPrix ? {mode: 'grandprix', fieldSeed: 5, fieldSize: 7} : {}});
    const s = duel.state, animal = s.wildCrossing.crossings[0];
    for (let tick = 0; tick < 120 * 5; tick++) duel.step(1 / 120);   // the countdown
    const rival = grandPrix ? s.opponents[0] : s.rival;
    Object.assign(animal, {phase, look: 0, aim: 0, lateral});
    s.s = animal.raceS - 900; s.speedMph = 0; s.lateral = 0;
    if (grandPrix) s.opponents.forEach((other, index) => { if (index) Object.assign(other, {s: animal.raceS - 400 - index * 20, speedMph: 0}); });
    Object.assign(rival, {s: animal.raceS - gap, lateral: 0, speedMph: mph, headingError: 0, yawVelocity: 0, pushVelocity: 0, knock: null});
    const planned = crossingDodge(duel, rival, duel.course.roadHalfWidthAt(animal.s)), speed = rival.speedMph;
    let nearest = Infinity, passed = null;
    for (let tick = 0; tick < 120 * 4 && animal.phase !== 'down' && rival.s < animal.raceS + 10; tick++) {
      duel.setInput({throttle: 0, brake: 1, steer: 0, boost: false}); duel.step(1 / 120);
      if (ACTIVE.has(animal.phase)) nearest = Math.min(nearest, Math.hypot(rival.s - animal.raceS, rival.lateral - animal.lateral));
      if (passed === null && rival.s >= animal.raceS) passed = rival.lateral;
    }
    return {duel, rival, animal, planned, speed, nearest, passed};
  }
  const line = approach({gap: 40, phase: 'waiting'});
  ok(line.passed !== null && line.animal.phase === 'waiting', `in cover it changes nothing: the racer passes on its own line (${line.passed?.toFixed(2)} m)`);
  equal(line.planned, null, 'and plans no lane round it');
  const met = approach({gap: 40, phase: 'looking', lateral: line.passed});
  ok(met.planned && Math.abs(met.planned.lane - line.passed) >= CROSSING.reach, `a racer that sees it on its line plans a lane clear of it (${met.planned?.lane.toFixed(2)} m)`);
  equal(crossingDodge(met.duel, {...met.rival, s: met.animal.raceS + 30}, 7), null, 'one already past it plans nothing');
  ok(met.animal.phase !== 'down' && met.nearest >= CROSSING.reach, `with room, the racer steers round it (nearest ${met.nearest.toFixed(2)} m)`);
  ok(met.passed !== null && Math.abs(met.passed - line.passed) > 1, `by leaving its line (passing at ${met.passed?.toFixed(2)} m)`);
  const close = approach({gap: 6, mph: 80, phase: 'looking'});
  equal(close.animal.phase, 'down', 'with no room, it hits it');
  equal(close.animal.hitBy, 'opponent', 'the racer did');
  ok(close.rival.speedMph < close.speed * (1 - CROSSING.loss[close.animal.size]) + 3, `under the same rule: it lost about ${CROSSING.loss[close.animal.size] * 100}% of its speed`);
  const fieldLine = approach({gap: 40, phase: 'waiting', grandPrix: true});
  ok(fieldLine.duel.state.mode === 'grandprix' && fieldLine.duel.state.wildCrossing.crossings.length >= 1, 'a Grand Prix without qualifying has its crossings too');
  const field = approach({gap: 40, phase: 'looking', lateral: fieldLine.passed, grandPrix: true});
  ok(field.animal.phase !== 'down' && field.nearest >= CROSSING.reach, `a Grand Prix field racer steers round it too (nearest ${field.nearest.toFixed(2)} m)`);
  ok(field.passed !== null && Math.abs(field.passed - fieldLine.passed) > 1, `leaving its line (${fieldLine.passed.toFixed(2)} m) to pass at ${field.passed?.toFixed(2)} m`);
}

// ---- Replayed from its recording ------------------------------------------------------------------------
// One race, driven to the finish with the switch on, its inputs recorded each step; then played again from the
// recording. The same crossings, the same hit and the same finish.
{
  const record = [], first = startRace({raceNumber: scene.raceNumber});
  const finished = state => ['stage_result', 'complete', 'gameover'].includes(state.status);
  for (let tick = 0; tick < 120 * 400 && !finished(first.duel.state); tick++) {
    const animal = first.duel.state.wildCrossing.crossings.find(row => ACTIVE.has(row.phase));
    const input = animal ? keepOn(first.duel, animal, {lateral: animal.aim}) : pilotInput(first.duel);
    record.push(input); first.duel.setInput(input); first.duel.step(1 / 120);
  }
  ok(finished(first.duel.state) && first.duel.state.results, 'the recorded race reaches its finish');
  ok(first.events.length >= 1, `and has its hit (${first.events.map(row => row.species + ' by ' + row.by).join(', ')})`);
  const again = startRace({raceNumber: scene.raceNumber});
  for (const input of record) { again.duel.setInput(input); again.duel.step(1 / 120); }
  equal(JSON.stringify(again.duel.state.wildCrossing), JSON.stringify(first.duel.state.wildCrossing), 'replayed: the same crossings, step for step');
  equal(again.events, first.events, 'the same hits at the same moments');
  equal(JSON.stringify(again.duel.state.results), JSON.stringify(first.duel.state.results), 'and the same finish');
  equal(again.duel.state.status, first.duel.state.status, 'the same end');
  ok(first.duel.state.results.timeSec > 0, `finished in ${first.duel.state.results.timeSec?.toFixed?.(2)} s`);
}

// ---- The app gives each race its day and race number ----------------------------------------------------
// Only with both switches on; counted in memory (never saved), so the day's second race has another crossing. The
// browser storage here is memory only.
{
  const before = {storage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), cancel: Object.getOwnPropertyDescriptor(globalThis, 'cancelAnimationFrame')};
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame ??= () => {};
  globalThis.__qaWildlifeDay = 20800;
  let app = null;
  try {
    app = new App();
    app.profile = {...app.profile, credits: 100000}; app._saveProfile();
    ok(app.purchaseCourse('tremblant-woods').ok, 'Tremblant Woods is open to race (game credits, memory only)');
    const start = overrides => {
      app.duel.featureFlags = createFeatureFlags({storage: null, overrides});
      ok(app.startCampaign({startStage: WOODS, mode: 'duel', seed: 1989, car: 'falcone_f42'}) !== false, 'the app starts the race');
      return app.duel.state.wildCrossing;
    };
    equal(start({wildlife: true}), undefined, 'the app with only the switch wildlife on: no crossing');
    equal(app._wildlifeDay, undefined, 'and no race is counted');
    const first = start(SWITCH_ON);
    equal([first?.playDay, first?.raceNumber], [20800, 1], 'with wildlife-plenty on: the day and the first race of it');
    const second = start(SWITCH_ON);
    equal([second?.playDay, second?.raceNumber], [20800, 2], 'the next race is the day\'s second');
    ok(![...memory.values()].some(value => /wildCrossing|_wildlifeDay|raceNumber/.test(value)), 'nothing of it is saved');
  } finally {
    app?.dispose?.();
    delete globalThis.__qaWildlifeDay;
    if (before.storage) Object.defineProperty(globalThis, 'localStorage', before.storage); else delete globalThis.localStorage;
    if (before.cancel) Object.defineProperty(globalThis, 'cancelAnimationFrame', before.cancel); else delete globalThis.cancelAnimationFrame;
  }
}

// ---- Drawn as the race says ---------------------------------------------------------------------------
// The view reads the crossing from the race: hidden until it comes out, then where the race puts it; knocked down into
// the heap of section 3.5 with a stain half again as wide as a roadside hit's, and the splat with the heavy thump.
{
  const {duel} = startRace({raceNumber: scene.raceNumber});
  const s = duel.state, course = duel.course, animal = s.wildCrossing.crossings[0];
  const clips = new Set(Object.values(WILDLIFE_MODELS).flatMap(entry => [entry.idle, entry.move, entry.fly].filter(Boolean)));
  const loadModel = async () => {
    const group = new THREE.Group(); group.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, .5).translate(0, .6, 0), new THREE.MeshBasicMaterial()));
    return {scene: group, animations: [...clips].map(name => new THREE.AnimationClip(name, 1, []))};
  };
  const sounds = [], view = createWildlifeView({scene: new THREE.Scene(), loadModel, playDay: () => 20800, onHit: (strength, size, options) => sounds.push({strength, size, heavy: options?.heavy === true})});
  const player = {position: new THREE.Vector3(), visible: true};
  const frame = () => {
    const at = course.worldAt(s.s, s.lateral); player.position.set(at.x, at.y, at.z);
    view.update({enabled: true, hidden: false, course, runId: 'qa', dt: 1 / 60, worldVisible: true, heli: null, player, rival: null, extras: [], traffic: [], hits: true, plenty: true, crossing: s.wildCrossing});
  };
  const crossingRoot = () => { let found = null; view.group.traverse(node => { if (node.name === `Wildlife crossing ${animal.index}`) found = node; }); return found; };
  const stains = () => { const list = []; view.group.traverse(node => { if (node.name === 'Wildlife blood') list.push(node); }); return list; };
  s.s = animal.raceS - 150;
  frame(); await new Promise(done => setTimeout(done, 30)); frame();
  ok(!crossingRoot()?.visible, 'waiting in cover, it is not drawn');
  const half = course.roadHalfWidthAt(animal.s);
  Object.assign(animal, {phase: 'looking', lateral: animal.side * (half + CROSSING.verge), aim: 0, look: .2});
  frame();
  const root = crossingRoot(), at = course.worldAt(animal.raceS, animal.lateral);
  ok(root?.visible, 'out on the verge, it is drawn');
  near(Math.hypot(root.position.x - at.x, root.position.z - at.z), 0, .05, 'where the race puts it');
  // The heap and its stain, against a roadside heap of the same size drawn by the same view rules.
  Object.assign(animal, {phase: 'down', lateral: 0, hitBy: 'player', hitAt: s.stageTimeSec, crushed: false,
    restS: animal.raceS + FALLS[animal.size].throw, restLateral: 0, push: [1, 0]});
  for (let i = 0; i < 60; i++) frame();
  near(crossingRoot().rotation.x, Math.PI / 2, 1e-9, 'knocked down, it lies on its side');
  const rest = course.worldAt(animal.restS, animal.restLateral);
  near(Math.hypot(crossingRoot().position.x - rest.x, crossingRoot().position.z - rest.z), 0, .05, 'where the race says it fell');
  const stain = stains().find(node => node.visible);
  ok(stain, 'with its stain');
  // The heap on its side, measured as the view measures it for any knocked-down animal (section 3.5's stain rule).
  const heap = new THREE.Box3().setFromObject(crossingRoot()).getSize(new THREE.Vector3());
  const roadside = Math.max(WILDLIFE_VIEW.bloodMin, Math.max(heap.x, heap.z) * WILDLIFE_VIEW.bloodSize) * FALLS[animal.size].blood;
  equal(WILDLIFE_VIEW.crossingBlood, 1.5, 'the crossing pool is drawn half again as wide');
  near(stain.userData.radius, roadside * WILDLIFE_VIEW.crossingBlood, .02 * roadside, `a pool half again as wide as a roadside hit's (${stain.userData.radius.toFixed(2)} m against ${roadside.toFixed(2)} m)`);
  // Round 2: the pool and the heap lie on top of what is drawn under them. The road, its painted lines and its
  // shoulders are built here as src/world.js builds them, with the heights read from world.js itself, and every point
  // of the pool's outline must be above the road, the lines and the ground under it, so it shows from the driver's seat.
  {
    const world = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8');
    const lift = (pattern, label) => { const found = world.match(pattern); ok(found, `world.js still draws ${label} as this check expects`); return Number(found[1]); };
    const roadLift = lift(/const road = new THREE\.Mesh\(strip\(course, s=>-course\.roadHalfWidthAt\(s\), s=>course\.roadHalfWidthAt\(s\), ([\d.]+)\)/, 'the road');
    const shoulderLift = lift(/course\.roadHalfWidthAt\(s\)\+ROAD_SHOULDER_WIDTH\), ([\d.]+)\)/, 'the shoulders');
    const edgeLift = lift(/s=>side\*\(course\.roadHalfWidthAt\(s\)-\(race\?\.55:\.45\)\), s=>side\*\(course\.roadHalfWidthAt\(s\)-\.28\), ([\d.]+)\)/, 'the edge lines');
    const centreLift = lift(/single \? -\.075 : side \* \.12,\s*single \? \.075 : side \* \.22, ([\d.]+)\)/, 'the centre lines');
    equal([WILDLIFE_VIEW.roadDeck, WILDLIFE_VIEW.shoulderDeck], [roadLift, shoulderLift], 'the view knows the road and shoulder heights world.js draws');
    const half = at => course.roadHalfWidthAt(at), material = new THREE.MeshBasicMaterial({side: THREE.DoubleSide});
    const markings = course.def.markings, race = markings === 'circuit', single = markings === 'single-yellow';
    const surfaces = [strip(course, at => -half(at), at => half(at), roadLift)];
    for (const side of [-1, 1]) {
      surfaces.push(strip(course, at => side * half(at), at => side * (half(at) + 1.25), shoulderLift));
      surfaces.push(strip(course, at => side * (half(at) - (race ? .55 : .45)), at => side * (half(at) - .28), edgeLift));
      if (!race && !(single && side < 0)) surfaces.push(strip(course, single ? -.075 : side * .12, single ? .075 : side * .22, centreLift));
    }
    const meshes = surfaces.map(geometry => new THREE.Mesh(geometry, material));
    meshes.forEach(mesh => mesh.updateMatrixWorld(true));
    const caster = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
    const drawnUnder = point => {
      caster.set(new THREE.Vector3(point.x, point.y + 30, point.z), down);
      const hits = caster.intersectObjects(meshes, false), near = course.nearest(point.x, point.z);
      const ground = renderedGroundHeight(course, {x: point.x, z: point.z, s: near.s, off: near.lateral});
      return Math.max(Number.isFinite(ground) ? ground : -Infinity, ...hits.map(hit => hit.point.y));
    };
    view.group.updateMatrixWorld(true);
    const outline = stain.geometry.attributes.position, point = new THREE.Vector3();
    let clearance = Infinity;
    for (let i = 0; i < outline.count; i++) {
      point.fromBufferAttribute(outline, i).applyMatrix4(stain.matrixWorld);
      clearance = Math.min(clearance, point.y - drawnUnder(point));
    }
    // And across its middle (the painted centre line may run under it), on a grid inside its outline.
    const inner = stain.userData.radius * .55;
    for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) {
      point.set(u / 4 * inner, 0, v / 4 * inner).applyMatrix4(stain.matrixWorld);
      clearance = Math.min(clearance, point.y - drawnUnder(point));
    }
    ok(Math.abs(animal.restLateral) < course.roadHalfWidthAt(animal.s), 'this heap lies on the road');
    poolClearance = clearance;
    ok(clearance >= .01, `the pool is drawn above the road and its lines under it (lowest point ${(clearance * 100).toFixed(1)} cm above them)`);
    const heapBox = new THREE.Box3().setFromObject(crossingRoot()), centre = heapBox.getCenter(new THREE.Vector3());
    ok(heapBox.min.y >= drawnUnder(centre) - .005, `the heap lies on the road, not sunk into it (${((heapBox.min.y - drawnUnder(centre)) * 100).toFixed(1)} cm)`);
    const rest = course.worldAt(animal.restS, animal.restLateral);
    near(drawnSurfaceHeight(course, {x: rest.x, z: rest.z}), rest.y + roadLift, .005, 'on the road, the drawn surface is the road deck');
    meshes.forEach(mesh => mesh.geometry.dispose());
  }
  equal(sounds.length, 1, 'the player hears one hit');
  ok(sounds[0].heavy && sounds[0].size === animal.size, 'the splat with the heavy thump');
  for (let i = 0; i < 30; i++) frame();
  equal(sounds.length, 1, 'and only once');
  view.dispose();

  // The heavy thump under a medium animal's splat.
  const audio = new EngineAudio({flags: {enabled: () => true}}), layers = [];
  audio.context = {state: 'running', currentTime: 10}; audio.muted = false; audio.paused = false;
  audio._syncMixer = () => {}; audio._sample = () => ({});
  audio._layer = layer => { layers.push(audio._playing); return {}; };
  audio._runCue = (id, action) => { audio._playing = id; action(); audio._playing = null; return {id}; };
  audio.animalHit(.7, 'medium');
  ok(!layers.includes('wildlife.hit.heavy'), 'a roadside medium hit has no heavy thump, as before');
  layers.length = 0;
  audio.animalHit(.7, 'medium', {heavy: true});
  ok(layers.includes('wildlife.hit.heavy') && layers.includes('wildlife.hit'), 'a crossing hit has the splat and the heavy thump');
}

console.log(`Wildlife crossing: ${checks} checks; ${planned.length} crossings planned on 9 courses; the scene is Tremblant Woods race ${scene.raceNumber}; its pool lies ${(poolClearance * 100).toFixed(1)} cm above the road under it.`);
