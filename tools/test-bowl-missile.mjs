// BOWL-MISSILE: the missile of an insane Last Truck Rolling on Night 5. The weapon card offers it only there; the lock
// takes longer at a harder level; a locked missile hits a rival that does not dodge; an unlocked one flies straight to
// what is under the cross hairs; one stops at the Spine; rivals dodge by level; the tube loads in 6 seconds; a hit
// takes a quarter of full health and a miss takes none; the same seed and inputs end the same. With insane mode off
// there is no missile, no sight and no new field. No browser and no save.
// test-reads: src/bowl/ src/game.js
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {SHOW_NIGHTS} from '../src/bowl/bowl-show.js';
import {SHOW_WEAPONS, chooseShowWeapon} from '../src/bowl/bowl-weapons.js';
import {MISSILE_RULES, missileBlocked, sightDirection, stepMissile} from '../src/bowl/bowl-missile.js';
import {SIGHT_RING_SHARE, sightReadout} from '../src/bowl/bowl-sight-hud.js';
import {createBowlSight, missileSightAvailable} from '../src/bowl/bowl-sight-input.js';
import {createSightCamera, stepSightCamera, SIGHT_CAMERA} from '../src/bowl/bowl-camera.js';
import {truckPoint} from '../src/bowl/bowl-hook.js';

let checks = 0;
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const dt = 1 / 120, DEG = Math.PI / 180;
const NIGHT = 5;

function fight({level = 'easy', seed = 1989, insane = true, weapon = 'missile', night = NIGHT} = {}) {
  const duel = new Duel({seed});
  duel.featureFlags = {enabled: name => name === 'titan-bowl' || name === 'bowl-insane'};
  const eventIndex = SHOW_NIGHTS[night - 1].events.indexOf('lastTruckRolling');
  ok(duel.startBowlNight({night, eventIndex, cpuDifficulty: level, seed, insane}), `night ${night} starts`);
  ok(chooseShowWeapon(duel, weapon), `${weapon} is chosen`);
  while (duel.state.status === 'countdown') duel.step(dt);
  const events = [];
  duel.onChange((_, event) => { if (event?.bowlMissile) events.push(event.bowlMissile); });
  return {duel, state: duel.state, course: duel.course, events};
}

function stand(run, truck, s, lateral) {
  const y = run.course.groundAt(s, lateral).y;
  Object.assign(truck, {s, prevS: s, lateral, prevLateral: lateral, speedMph: 0, speed: 0, groundHeight: y,
    prevGroundHeight: y, _jumpY: y, airHeight: 0, airborne: false, _verticalSpeed: 0, yawVelocity: 0, pushVelocity: 0,
    headingError: 0, bowlFlight: null, knock: null});
}

// The sight's two angles that look from the roof at a rival.
function lookAt(run, truck) {
  const {state, course} = run;
  const from = truckPoint(course, state), to = truckPoint(course, truck);
  const eye = from.y - 1.15 + MISSILE_RULES.roof, x = to.x - from.x, z = to.z - from.z;
  const turn = from.heading - Math.atan2(x, z);
  return {sight: true, sightYaw: Math.atan2(Math.sin(turn), Math.cos(turn)), sightPitch: Math.atan2(to.y - eye, Math.hypot(x, z))};
}

// One fixed step of the missile alone, so the rivals stand where the check puts them.
function tick(run, input) {
  Object.assign(run.state.input, input);
  run.state.bowlNight.clock += dt;
  stepMissile(run.duel, run.state.bowlNight, dt);
}

const SPOT = 40, ACROSS = -4;
// The driver faces one rival `metres` ahead on open floor; the other rivals are far behind.
function range(options = {}, metres = 30) {
  const run = fight(options);
  stand(run, run.state, SPOT, ACROSS);
  run.state.opponents.forEach((truck, index) =>
    stand(run, truck, run.course.phase(index ? SPOT - 60 - index * 8 : SPOT + metres), ACROSS));
  // The first step reads the click count as it stands, so a click is one counted after it.
  tick(run, {sight: false, sightYaw: 0, sightPitch: 0, shots: 0});
  return {...run, rival: run.state.opponents[0]};
}
const aimed = (run, more = {}) => ({...lookAt(run, run.rival), shots: 0, ...more});
function lock(run) {
  for (let i = 0; i < 240; i++) { tick(run, aimed(run)); if (run.state.bowlMissile.locked) return (i + 1) * dt; }
  return null;
}
function flyOut(run, input, most = 5) {
  for (let i = 0; i < most / dt && run.state.bowlMissile.flight; i++) tick(run, input);
}

// The weapon card: the missile on Night 5 of an insane show, and nowhere else.
{
  equal(SHOW_WEAPONS.missile.name, 'Missile', 'its name');
  equal(SHOW_WEAPONS.missile.line, 'Look through the sight with the mouse, put a truck in the cross hairs and fire.', 'its line');
  for (let night = 1; night <= 5; night++) for (const insane of [false, true]) {
    if (!SHOW_NIGHTS[night - 1].events.includes('lastTruckRolling')) continue;
    const duel = new Duel({seed: 1989});
    duel.featureFlags = {enabled: name => name === 'titan-bowl' || name === 'bowl-insane'};
    duel.startBowlNight({night, eventIndex: SHOW_NIGHTS[night - 1].events.indexOf('lastTruckRolling'), seed: 1989, insane});
    equal(duel.state.bowlNight.event.weaponChoices.includes('missile'), insane && night === 5,
      `night ${night}, insane ${insane}`);
  }
  const plain = fight({insane: false, weapon: 'launcher'});
  for (let i = 0; i < 120; i++) { plain.duel.setInput({sight: true, sightYaw: .2, sightPitch: .1, shots: 3}); plain.duel.step(dt); }
  ok(!('bowlMissile' in plain.state) || plain.state.bowlMissile == null, 'no missile with insane mode off');
  ok(['sight', 'sightYaw', 'sightPitch', 'shots'].every(key => !(key in plain.state.input)), 'and no new input');
}

// The lock: the rival must be in the ring, and a harder level takes longer.
{
  const times = {};
  for (const level of ['easy', 'medium', 'hard']) {
    const run = range({level});
    times[level] = lock(run);
    ok(Math.abs(times[level] - MISSILE_RULES.lockSeconds[level]) < .02, `${level}: locks in ${times[level]?.toFixed(2)} s`);
  }
  const run = range();
  const off = lookAt(run, run.rival);
  for (let i = 0; i < 240; i++) tick(run, {...off, sightYaw: off.sightYaw + 6 * DEG, shots: 0});
  equal([run.state.bowlMissile.target, run.state.bowlMissile.locked], [null, false], 'outside the ring, no lock starts');
  lock(run);
  tick(run, {...off, sightYaw: off.sightYaw + 6 * DEG, shots: 0});
  ok(run.state.bowlMissile.locked, 'a lock holds within 8 degrees');
  tick(run, {...off, sightYaw: off.sightYaw + 10 * DEG, shots: 0});
  ok(!run.state.bowlMissile.locked, 'and drops outside it');
  // Two places on the floor 150 m apart in a straight line; a hundred metres along the oval is only fifty across it.
  const far = range();
  stand(far, far.state, 104, 18);
  stand(far, far.rival, 248, 18);
  const here = truckPoint(far.course, far.state), there = truckPoint(far.course, far.rival);
  ok(Math.hypot(there.x - here.x, there.z - here.z) > MISSILE_RULES.range + 20, 'the rival is well past 90 m');
  for (let i = 0; i < 240; i++) tick(far, aimed(far));
  equal(far.state.bowlMissile.target, null, 'nothing locks past 90 m');
  equal(run.events.filter(event => event.phase === 'sight').length, 1, 'the sight coming up is told once');
}

// A locked missile fired across the floor hits a rival that does not dodge, on every seed.
for (let seed = 1; seed <= 12; seed++) {
  const run = range({seed});
  lock(run);
  const {rival, state} = run, before = rival.armor;
  tick(run, aimed(run, {shots: 1}));
  ok(state.bowlMissile.flight, `seed ${seed}: it leaves the tube`);
  flyOut(run, aimed(run, {shots: 1}));
  ok(rival.armor < before, `seed ${seed}: it hits`);
  ok(Math.abs((before - rival.armor) - rival.maxArmor * MISSILE_RULES.damage) < rival.maxArmor * .02 || rival.armor <= 0,
    `seed ${seed}: a quarter of full health`);
  ok(rival.bowlFlight?.height === 2 && Math.abs(rival.bowlFlight.turn) === Math.PI / 2, `seed ${seed}: thrown up and turned`);
  ok(rival.bowlSmoke > 1.9, `seed ${seed}: it smokes`);
  const hit = run.events.find(event => event.phase === 'hit'), shot = run.events.find(event => event.phase === 'fire');
  ok(hit && hit.target === state.bowlNight.event.rivals[0].id && hit.knockout === false && hit.distance > 25,
    `seed ${seed}: the hit names its truck, whether it knocked it out and how far it flew`);
  ok(shot.from && Number.isFinite(shot.at) && shot.to === hit.target, `seed ${seed}: the launch point and time`);
}

// Unlocked: straight to what is under the cross hairs, never turning, and a miss damages nobody.
{
  const run = range();
  const {state, rival} = run;
  const aim = {...lookAt(run, rival), sightYaw: lookAt(run, rival).sightYaw + 12 * DEG};
  tick(run, {...aim, shots: 1});
  const flight = state.bowlMissile.flight;
  ok(flight && flight.target === null, 'unlocked, it has no truck to turn to');
  const line = flight.line, from = flight.from;
  let widest = 0;
  while (state.bowlMissile.flight) {
    const f = state.bowlMissile.flight, x = f.x ?? from.x, z = f.z ?? from.z;
    widest = Math.max(widest, Math.abs((x - from.x) * line.z - (z - from.z) * line.x) / Math.hypot(line.x, line.z));
    tick(run, {...aim, sightYaw: aim.sightYaw - 20 * DEG, shots: 1});
  }
  ok(widest < .01, 'it keeps to its line, whatever the sight does after');
  equal([state.armor, ...state.opponents.map(t => t.armor)], [state.maxArmor, ...state.opponents.map(t => t.maxArmor)],
    'a miss damages nobody');
  ok(run.events.some(event => event.phase === 'miss' && event.to), 'and says where it burst');

  // One tube, 6 seconds to load the next.
  tick(run, {...aim, shots: 2});
  ok(!state.bowlMissile.flight, 'a click while it loads fires nothing');
  for (let i = 0; i < 720 && state.bowlMissile.load > 0; i++) tick(run, {...aim, shots: 2});
  const at = phase => run.events.find(event => event.phase === phase)?.at;
  ok(Math.abs(at('loaded') - at('fire') - MISSILE_RULES.loadSeconds) < .05,
    `loaded again after the load time (${(at('loaded') - at('fire')).toFixed(2)} s)`);
  tick(run, {...aim, shots: 3});
  ok(state.bowlMissile.flight, 'and fires');
}

// A blast pushes a truck close by, the driver's own included, and damages none.
{
  const run = range({}, 4);
  const {state, rival} = run;
  const down = {sight: true, sightYaw: 60 * DEG, sightPitch: MISSILE_RULES.down, shots: 1};
  tick(run, down);
  flyOut(run, down);
  equal([state.armor, rival.armor], [state.maxArmor, rival.maxArmor], 'no damage from a near burst');
}

// It stops at the Spine, whose face stands 22.5 m inside the lane and 2.6 m high.
{
  const run = range();
  const {state, course} = run;
  stand(run, state, SPOT, -12);
  state.opponents.forEach((truck, index) => stand(run, truck, course.phase(SPOT - 60 - index * 8), ACROSS));
  const left = {sight: true, sightYaw: MISSILE_RULES.yaw, sightPitch: MISSILE_RULES.down, shots: 1};
  const right = {...left, sightYaw: -MISSILE_RULES.yaw};
  // Whichever side looks towards the Spine (the more negative lateral).
  const sideOf = yaw => {
    const from = truckPoint(course, state), way = sightDirection(from.heading, yaw, 0);
    return course.nearest(from.x + way.x * 8, from.z + way.z * 8, state.s).lateral;
  };
  const aim = sideOf(left.sightYaw) < sideOf(right.sightYaw) ? left : right;
  tick(run, aim);
  flyOut(run, aim);
  const burst = state.bowlMissile.burst;
  ok(burst && !burst.hit && burst.y < 2.7 && course.nearest(burst.x, burst.z, SPOT).lateral < -21.5,
    `it bursts on the Spine (${course.nearest(burst.x, burst.z, SPOT).lateral.toFixed(1)} m)`);
  ok(missileBlocked(run.duel, {x: burst.x, y: burst.y, z: burst.z}, SPOT), 'which stops a missile');
}

// Rivals dodge a locked missile by level.
{
  const dodged = {};
  for (const level of ['easy', 'medium', 'hard']) {
    dodged[level] = 0;
    const run = range({level});
    for (let shot = 1; shot <= 40; shot++) {
      stand(run, run.rival, SPOT + 30, ACROSS);
      run.rival.armor = run.rival.maxArmor;
      run.state.bowlMissile && Object.assign(run.state.bowlMissile, {load: 0});
      for (let i = 0; i < 240 && !run.state.bowlMissile?.locked; i++) tick(run, aimed(run, {shots: shot - 1}));
      tick(run, aimed(run, {shots: shot}));
      let swerved = false;
      while (run.state.bowlMissile.flight) {
        swerved ||= run.state.bowlMissile.flight.dodged != null;
        tick(run, aimed(run, {shots: shot}));
      }
      if (swerved) dodged[level]++;
    }
  }
  equal(dodged.easy, 0, 'no rival dodges on Easy');
  ok(dodged.medium >= 4 && dodged.medium <= 18, `about one in four on Medium (${dodged.medium} of 40)`);
  ok(dodged.hard >= 12 && dodged.hard <= 28, `about one in two on Hard (${dodged.hard} of 40)`);
}

// Half speed while the sight is up, and the keys still drive.
{
  const run = fight();
  for (let i = 0; i < 360; i++) { run.duel.setInput({throttle: 1, steer: 0, sight: true, sightYaw: 0, sightPitch: 0, shots: 0}); run.duel.step(dt); }
  ok(run.state.speedMph <= MISSILE_RULES.topMph + 1 && run.state.speedMph > 10,
    `the truck drives at half speed (${run.state.speedMph.toFixed(0)} mph)`);
}

// The same seed and inputs, sight angles and clicks included, end the same.
{
  const script = run => {
    for (let i = 0; i < 1800 && run.state.status === 'racing'; i++) {
      run.duel.setInput({throttle: i % 400 < 300 ? 1 : 0, steer: Math.sin(i / 90) * .5, sight: i % 600 > 100,
        sightYaw: Math.sin(i / 130) * .8, sightPitch: .02, shots: Math.floor(i / 700)});
      run.duel.step(dt);
    }
    return JSON.stringify({missile: run.state.bowlMissile, trucks: [run.state, ...run.state.opponents]
      .map(t => [t.s, t.lateral, t.armor, t.speedMph]), events: run.events});
  };
  const one = script(fight({level: 'hard'})), two = script(fight({level: 'hard'}));
  equal(one, two, 'two runs of the same seed and inputs end the same');
  ok(JSON.parse(one).events.some(event => event.phase === 'fire'), 'and a missile was fired in them');
}

// The sight's camera eases in and out over 0.4 seconds and never cuts.
{
  const cam = createSightCamera(), truck = {x: 1, y: 2, z: 3, heading: .5};
  equal(stepSightCamera(cam, truck, {sight: false}, dt), null, 'nothing until the sight is raised');
  let last = 0, most = 0, steps = 0;
  while ((cam.share < 1) && steps < 200) {
    const shot = stepSightCamera(cam, truck, {sight: true, yaw: .3, pitch: .1}, dt);
    most = Math.max(most, shot.share - last); last = shot.share; steps++;
  }
  ok(Math.abs(steps * dt - SIGHT_CAMERA.seconds) < .03 && most < .05, 'in over 0.4 seconds, a little at a time');
  steps = 0; most = 0;
  for (let shot = stepSightCamera(cam, truck, {sight: false}, dt); shot && steps < 200;
    shot = stepSightCamera(cam, truck, {sight: false}, dt)) { most = Math.max(most, last - shot.share); last = shot.share; steps++; }
  ok(Math.abs(steps * dt - SIGHT_CAMERA.seconds) < .03 && most < .05, 'and out the same way');
}

// What the driver reads, and the ring's size on screen.
{
  const run = range();
  tick(run, aimed(run));
  equal(sightReadout(run.state).words, 'Hold it in the ring', 'a rival in the ring: hold it');
  lock(run);
  ok(sightReadout(run.state).locked && /click to fire/.test(sightReadout(run.state).words), 'locked: says how to fire');
  ok(/^\d+ m$/.test(sightReadout(run.state).range), 'the range in metres');
  tick(run, aimed(run, {shots: 1}));
  ok(sightReadout(run.state).loaded < .05, 'the gauge starts again after a shot');
  tick(run, aimed(run, {shots: 1, sight: false}));
  equal(sightReadout(run.state), null, 'nothing to read with the sight down');
  ok(SIGHT_RING_SHARE > .12 && SIGHT_RING_SHARE < .15, 'the 4 degree ring');
}

// A new fight starts with a fresh tube, and another floor has none.
{
  const run = range();
  tick(run, aimed(run, {shots: 1}));
  ok(run.state.bowlMissile.load > 0, 'fired, so loading');
  run.state.wastelandGateDiscovered = true;
  run.duel.featureFlags = {enabled: () => false};
  ok(run.duel.startArenaEvent({car: 'banshee_muscle', seed: 1989, opponents: [{car: 'dusthawk_rally'}]}), 'a Scrapdome fight');
  ok(!run.duel.state.bowlMissile, 'with no missile');
}

// The mouse: a right click raises and lowers, the mouse turns, a left click counts a shot, Esc lowers and frees.
{
  const run = range();
  const listeners = {}, add = (name, fn) => { listeners[name] = fn; };
  const canvas = {closest: () => canvas, requestPointerLock: () => { page.pointerLockElement = canvas; }};
  const page = {pointerLockElement: null, exitPointerLock() { page.pointerLockElement = null; }, addEventListener: add};
  const before = globalThis.document;
  globalThis.document = page;
  const sight = createBowlSight({duel: () => run.duel});
  sight.listen({addEventListener: add}, page, undefined);
  const event = (more = {}) => ({target: canvas, preventDefault() { this.stopped = true; }, stopImmediatePropagation() {}, ...more});
  ok(missileSightAvailable(run.state), 'the sight is there to use');
  listeners.mousedown(event({button: 0}));
  equal(sight.read(), {sight: false, sightYaw: 0, sightPitch: 0, shots: 0, skips: 0}, 'a left click with the sight down fires nothing');
  listeners.mousedown(event({button: 2}));
  ok(sight.up && page.pointerLockElement === canvas, 'a right click raises it and holds the mouse');
  listeners.mousemove(event({movementX: 100, movementY: -50}));
  listeners.mousedown(event({button: 0}));
  const read = sight.read();
  ok(read.sightYaw > .2 && read.sightPitch > .1 && read.shots === 1, 'right and up, and one shot');
  listeners.mousemove(event({movementX: 100000, movementY: 100000}));
  equal([sight.read().sightYaw, sight.read().sightPitch], [MISSILE_RULES.yaw, MISSILE_RULES.down], 'it stops at its limits');
  const escape = event({code: 'Escape'});
  listeners.keydown(escape);
  ok(!sight.up && escape.stopped && page.pointerLockElement === null, 'Esc lowers it and frees the mouse, without a pause');
  const again = event({code: 'Escape'});
  listeners.keydown(again);
  ok(!again.stopped, 'a second Esc is the pause screen\'s');
  listeners.mousedown(event({button: 2}));
  listeners.pointerlockchange?.();
  page.pointerLockElement = null;
  listeners.pointerlockchange();
  ok(!sight.up, 'a lost mouse lowers the sight');
  listeners.mousedown(event({button: 2}));
  run.state.paused = true;
  sight.read();
  ok(!sight.up, 'a pause lowers it');
  run.state.paused = false;
  // The weapon stays mounted after its fight; the next event has no sight.
  run.state.bowlNight.event.type = 'scrapasaurus';
  ok(!missileSightAvailable(run.state) && sight.read() === null, 'no sight in another event with the missile left mounted');
  listeners.mousedown(event({button: 2}));
  ok(!sight.up && page.pointerLockElement === null, 'a right click there does not take the mouse');
  globalThis.document = before;
}

// A knock-out hit still throws the truck, and the wreck comes down.
{
  const run = range();
  const {rival} = run;
  rival.armor = 1;
  lock(run);
  tick(run, aimed(run, {shots: 1}));
  flyOut(run, aimed(run, {shots: 1}));
  ok(rival.armor <= 0 && rival.bowlFlight, 'knocked out and thrown');
  let highest = 0;
  for (let i = 0; i < 240; i++) {
    run.duel.setInput({sight: false, sightYaw: 0, sightPitch: 0, shots: 1});
    run.duel.step(dt);
    highest = Math.max(highest, rival.airHeight || 0);
  }
  ok(rival.combatWrecking && highest > 1 && !rival.airborne && !rival.bowlFlight, `the wreck flew ${highest.toFixed(1)} m up and landed`);
}

console.log(`test-bowl-missile: ${checks} checks passed`);
