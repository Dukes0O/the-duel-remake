// BOWL-TOW: the tow hook of an insane night. Each kind of thing can be hooked, towed over a jump and up the crowd
// ramp, and delivered once; a rival still rolling cannot be hooked; the cable snaps behind a solid; the bonus is paid
// once a night, to the driver's own wallet, alone or in a Turn Show; a slow truck rolls back down the ramp. With insane
// mode off there is no hook, no ramp and no new field. Memory-only saves.
// test-reads: src/bowl/ src/game.js src/sim-contacts.js src/course.js src/car-drive-input.js src/input-contexts.js
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {SHOW_NIGHTS} from '../src/bowl/bowl-show.js';
import {chooseShowWeapon} from '../src/bowl/bowl-weapons.js';
import {TOW_RULES, inTheCrowd, towMark, towTargets} from '../src/bowl/bowl-tow.js';
import {BOWL_CROWD_RAMP} from '../src/bowl/bowl-crowd-ramp.js';
import {bowlHealthLoss} from '../src/bowl/bowl-weapons.js';
import {createBowlStadium} from '../src/bowl/bowl-stadium.js';
import {BIG_MO, BOWL_RESULTS} from '../src/bowl/bowl-lines.js';
import {bowlTowControlLine} from '../src/bowl/bowl-hud.js';
import {BOWL_TOW_BONUS, bowlTowBonusPaid, payBowlTowBonus} from '../src/bowl/bowl-save.js';
import {inputActions} from '../src/input-contexts.js';
import {createProfile, loadPlayers, savePlayers} from '../src/progression.js';

let checks = 0;
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const dt = 1 / 120;
const AT = BOWL_CROWD_RAMP.s;

function show({night = 1, eventIndex = 0, insane = true, cpuDifficulty = 'easy', ...rest} = {}) {
  const duel = new Duel({seed: 1989});
  duel.featureFlags = {enabled: name => name === 'titan-bowl' || name === 'bowl-insane'};
  ok(duel.startBowlNight({night, eventIndex, cpuDifficulty, seed: 1989, insane, ...rest}), `night ${night} starts`);
  if (duel.state.status === 'bowl_weapon_pick') ok(chooseShowWeapon(duel, 'hammer'), 'a weapon is chosen');
  while (duel.state.status === 'countdown') duel.step(dt);
  const events = [];
  duel.onChange((_, event) => events.push(event));
  return {duel, state: duel.state, course: duel.course, events};
}

// Puts the player's truck somewhere, still or already moving, pointed at another place on the course.
function place({state, course}, s, lateral, aim = [s + 20, lateral], speedMph = 0) {
  const y = course.groundAt(s, lateral).y;
  Object.assign(state, {s, prevS: s, lateral, prevLateral: lateral, speedMph, groundHeight: y, prevGroundHeight: y,
    airHeight: 0, prevAirHeight: 0, airborne: false, _jumpY: y, _verticalSpeed: 0, yawVelocity: 0, pushVelocity: 0});
  const from = course.worldAt(s, lateral), to = course.worldAt(...aim);
  state.headingError = Math.atan2(to.x - from.x, to.z - from.z) - course.at(s).heading;
}

function drive(run, aim, pace, input = {}) {
  const {duel, state, course} = run;
  const from = course.worldAt(state.s, state.lateral), to = course.worldAt(...aim);
  const turn = Math.atan2(to.x - from.x, to.z - from.z) - course.at(state.s).heading - (state.headingError || 0);
  const delta = Math.atan2(Math.sin(turn), Math.cos(turn));
  duel.setInput({steer: Math.max(-1, Math.min(1, -delta * 2)), throttle: state.speedMph < pace ? 1 : 0,
    brake: state.speedMph > pace + 3 ? 1 : 0, boost: false, ...input});
  duel.step(dt);
  run.keep?.();
}

const wait = (run, seconds) => {
  for (let i = 0; i < seconds / dt; i++) { run.duel.setInput({throttle: 0, brake: 0, steer: 0}); run.duel.step(dt); run.keep?.(); }
};
function press(run) {
  run.duel.setInput({tow: true, throttle: 0, brake: 0, steer: 0});
  run.duel.step(dt);
  run.duel.setInput({tow: false});
  run.duel.step(dt);
}

const move = (course, prop, s, off) => Object.assign(prop, course.groundAt(s, off), {s, off, lateral: off});

// The thing stands at the ramp's foot and the truck just inside it: hook it, climb, stop, and see it delivered.
function haul(run, {pace = 30} = {}) {
  const {state} = run;
  place(run, AT, -2, [AT, 30]);
  press(run);
  wait(run, .5);
  equal(state.bowlTow.phase, 'towing', 'the hook bites');
  for (let i = 0; i < 20 / dt && state.lateral < 44; i++) drive(run, [AT, 56], pace);
  ok(state.lateral >= 44, 'the truck climbs the ramp onto the terraces with the weight behind it');
  for (let i = 0; i < 6 / dt && state.bowlTow.phase !== 'idle'; i++) {
    run.duel.setInput({steer: 0, throttle: 0, brake: state.speedMph > 1 ? 1 : 0});
    run.duel.step(dt);
    run.keep?.();
  }
}
const delivered = run => run.events.filter(event => event.bowlDelivered).map(event => event.bowlDelivered);
const said = (run, id) => run.events.some(event => event.bowlCaption?.id === id);

// Insane mode off, and the Scrapasaurus: no hook, no ramp, nothing new.
{
  const plain = show({insane: false});
  ok(!plain.state.bowlTow && !plain.course.features.bowl.crowdRamp, 'an ordinary night has no hook and no ramp');
  equal(plain.course.groundAt(AT, 19).y, 0, 'and its floor is flat where the ramp would be');
  plain.duel.setInput({tow: true});
  ok(!plain.state.input.tow && !('towBonusPaid' in plain.state.bowlNight), 'G is not read and the night carries nothing new');
  const wild = show();
  ok(wild.state.bowlTow && wild.course.features.bowl.crowdRamp, 'an insane night has both');
  ok(wild.course.groundAt(AT, 22).y > 2, 'the ramp is ground');
  const night = SHOW_NIGHTS.find(entry => entry.events.includes('scrapasaurus'));
  const rex = show({night: night.night, eventIndex: night.events.indexOf('scrapasaurus')});
  ok(!rex.state.bowlTow && !rex.course.features.bowl.crowdRamp, 'the Scrapasaurus keeps its own hook');
  equal([inputActions('car')['tow-hook'].keyboard, inputActions('car')['tow-hook'].gamepad.button], [['KeyG'], 10],
    'the hook is a driving job on G and a controller button');
  equal(Object.entries(inputActions('car')).filter(([, binding]) => binding.keyboard.includes('KeyG')).map(([id]) => id),
    ['tow-hook'], 'which no other driving job uses');
  const line = bowlTowControlLine({});
  equal(line, 'The tow hook: G pulls a car or a knocked-out truck behind you.', 'the trick card names the key');
  ok(!/crowd|stand|ramp|bonus/i.test(line), 'and keeps the secret');
}

// A car and a bus: hooked, up the ramp, delivered once.
for (const [kind, sourceKind] of [['car', 'junkCar'], ['bus', 'bowlBus']]) {
  const run = show(), {state, course} = run;
  const prop = course.features.crushables.find(entry => entry.sourceKind === sourceKind && !entry.bowlCrushGroup);
  move(course, prop, AT, 8);
  place(run, AT, -2, [AT, 30]);
  equal(towMark(run.duel)?.id, prop.id, `the nearest ${kind} ahead is marked`);
  const before = state.bowlNight.event.score;
  haul(run);
  equal(delivered(run).map(entry => entry.what), [kind], `the ${kind} is delivered to the crowd`);
  ok(delivered(run)[0].points >= TOW_RULES.points[kind], 'its points go through the crowd');
  ok(state.bowlNight.event.score >= before + TOW_RULES.points[kind], 'and onto the score');
  ok(inTheCrowd(course, state.bowlTow.things[prop.id]), 'it stays up there');
  ok(!towTargets(run.duel).some(entry => entry.id === prop.id), 'and cannot be hooked and paid again');
  equal(state.bowlNight.event.trickPopups[0].notice, 'INTO THE CROWD!', 'the pop-up says where it went');
  ok(said(run, `tow.${kind}`) && !state.bowlNight.towBonus, 'Big Mo remarks on it in its own words, and there is no bonus');
}

// The weight on the cable.
{
  const top = sourceKind => {
    const run = show(), {state, course} = run;
    if (sourceKind) {
      const prop = course.features.crushables.find(entry => entry.sourceKind === sourceKind && !entry.bowlCrushGroup);
      move(course, prop, 32, 0);
      place(run, 20, 0, [40, 0]);
      press(run);
      wait(run, .4);
      equal(state.bowlTow.phase, 'towing', 'hooked');
    } else place(run, 20, 0, [40, 0]);
    let most = 0;
    for (let i = 0; i < 9 / dt; i++) {
      drive(run, [state.s + 18, 0], 99);
      if (i > 5 / dt) most = Math.max(most, state.speedMph);
    }
    return most;
  };
  const free = top(null), car = top('junkCar'), bus = top('bowlBus');
  console.log(`bowl tow: top speeds ${free.toFixed(1)} mph free, ${car.toFixed(1)} with a car, ${bus.toFixed(1)} with a bus`);
  ok(car <= TOW_RULES.topMph * TOW_RULES.share.car + 1, `with a car the truck holds ${car.toFixed(1)} mph`);
  ok(bus <= TOW_RULES.topMph * TOW_RULES.share.bus + 1, `with a bus ${bus.toFixed(1)} mph`);
  ok(free > bus + 5, `and ${free.toFixed(1)} mph with nothing behind it`);
}

// Over a jump it flies after the truck, and G lets go.
{
  const run = show(), {state, course} = run;
  const kicker = course.features.ramps.find(ramp => ramp.id === 'jump-kicker');
  const prop = course.features.crushables.find(entry => entry.sourceKind === 'junkCar');
  move(course, prop, kicker.start - 8, 0);
  place(run, kicker.start - 18, 0, [kicker.start, 0]);
  press(run);
  wait(run, .4);
  let high = 0;
  for (let i = 0; i < 5 / dt && state.s < kicker.end + 30; i++) {
    drive(run, [state.s + 14, 0], 36);
    high = Math.max(high, state.bowlTow.things[prop.id]?.y ?? 0);
  }
  ok(state.bowlTow.phase === 'towing' && high > 1, `the car follows over the jump, ${high.toFixed(1)} m up`);
  const behind = state.bowlTow.things[prop.id];
  ok(Math.hypot(behind.x - state.bowlTow.origin.x, behind.z - state.bowlTow.origin.z) < TOW_RULES.snagStretch + 15, 'close behind');
  press(run);
  equal(state.bowlTow.phase, 'idle', 'G again lets go');
  ok(!prop.bowlHooked && run.events.some(event => event.bowlTow?.phase === 'letgo'), 'and the car is solid again where it lies');
  equal(delivered(run), [], 'letting go on the floor delivers nothing');
}

// Let go in the air, by G or by a go reset, the car comes down.
{
  const run = show(), {state, course} = run;
  const prop = course.features.crushables.find(entry => entry.sourceKind === 'junkCar');
  const kicker = course.features.ramps.find(ramp => ramp.id === 'jump-kicker');
  move(course, prop, kicker.start - 8, 0);
  place(run, kicker.start - 18, 0, [kicker.start, 0]);
  press(run);
  wait(run, .4);
  const floor = () => course.groundAt(state.bowlTow.things[prop.id].s, state.bowlTow.things[prop.id].lateral).y;
  Object.assign(state.bowlTow.things[prop.id], {y: floor() + 6});
  prop.y = state.bowlTow.things[prop.id].y;
  press(run);
  ok(state.bowlTow.phase === 'idle' && Math.abs(prop.y - floor()) < .1, `it comes down (${prop.y.toFixed(2)} m up)`);
}

// Left lying on the deck over a gate's tunnel, it stays on the deck.
{
  const run = show(), {state, course} = run, outside = course.features.bowl.outside;
  const prop = course.features.crushables.find(entry => entry.sourceKind === 'junkCar');
  move(course, prop, AT, 8);
  place(run, AT, -2, [AT, 30]);
  press(run);
  wait(run, .5);
  const gate = outside.gates[0].s, lateral = outside.wall + 5, deck = course.groundAt(gate - 10, lateral).y;
  const at = course.worldAt(gate, lateral);
  Object.assign(state.bowlTow.things[prop.id], {x: at.x, y: deck, z: at.z, s: gate, lateral});
  place(run, gate - 10, lateral, [gate, lateral]);
  state.bowlTow.trail = [];
  wait(run, 1);
  // The truck is in the stands too, so the car may be delivered by now; either way it must not sink through the deck.
  ok(state.bowlTow.things[prop.id].y > deck - .5,
    `the car stays up there (${state.bowlTow.things[prop.id].y.toFixed(1)} m up)`);
}

// Behind a solid the cable is caught and snaps.
{
  const run = show(), {state, course} = run;
  const prop = course.features.crushables.find(entry => entry.sourceKind === 'junkCar');
  move(course, prop, 40, 8);
  place(run, 40, 0, [40, 20]);
  press(run);
  wait(run, .4);
  equal(state.bowlTow.phase, 'towing', 'hooked');
  const outside = course.features.bowl.outside;
  for (let i = 0; i < 4 / dt && state.bowlTow.phase === 'towing'; i++) {
    place(run, 40, outside.back + 8);
    wait(run, dt);
  }
  ok(run.events.some(event => event.bowlTow?.phase === 'snap'), 'the cable snaps');
  ok(said(run, 'tow.snapped') && /fire the hook again/.test(BIG_MO['tow.snapped']), 'and Big Mo says how to fire it again');
  ok(prop.lateral < outside.wall && !prop.bowlHooked, 'the car never passes through the wall');
}

// Last Truck Rolling: knocked-out rivals, the bonus once a night, and a rolling rival left alone.
const rolling = SHOW_NIGHTS.find(entry => entry.events.includes('lastTruckRolling'));
function lastTrucks(options = {}) {
  const run = show({night: rolling.night, eventIndex: rolling.events.indexOf('lastTruckRolling'), ...options});
  const parked = new Set();
  // The rivals still rolling are held across the Bowl, so none of them rams the test.
  run.keep = () => run.state.opponents.forEach((truck, index) => {
    if (run.state.bowlNight.event.rivals[index].out || parked.has(index)) return;
    Object.assign(truck, {s: 60, prevS: 60, lateral: -4 + index * 4, prevLateral: -4 + index * 4, speedMph: 0, pushVelocity: 0});
  });
  run.standAtRamp = index => {
    const truck = run.state.opponents[index], y = run.course.groundAt(AT, 8).y;
    parked.add(index);
    Object.assign(truck, {s: AT, prevS: AT, lateral: 8, prevLateral: 8, groundHeight: y, airHeight: 0, speedMph: 0,
      pushVelocity: 0, combatWreckTimer: 600});
  };
  run.keep();
  return run;
}
{
  const run = lastTrucks(), {state} = run, event = state.bowlNight.event;
  run.standAtRamp(0);
  place(run, AT, -2, [AT, 30]);
  ok(!towTargets(run.duel).some(entry => entry.id.startsWith('rival-')), 'a rival still rolling cannot be hooked');
  event.rivals[0].out = true;
  equal(towMark(run.duel)?.id, 'rival-0', 'knocked out, it can');
  haul(run);
  const rival = event.rivals[0].id;
  equal(delivered(run), [{what: 'truck', points: delivered(run)[0]?.points, rival}], 'the rival is dragged into the crowd');
  ok(delivered(run)[0].points >= TOW_RULES.points.truck, 'for a truck\'s points');
  equal(state.bowlNight.towBonus, {rival, scrap: BOWL_TOW_BONUS}, 'Big Mo pays the bonus');
  equal(run.events.filter(entry => entry.bowlTowBonus).length, 1, 'once');
  ok(said(run, `tow.truck.${rival}`), 'and says whose truck it was');
  ok(BIG_MO[`tow.truck.${rival}`].includes('bonus'), 'in a line that asks for the bonus');
  run.standAtRamp(1);
  event.rivals[1].out = true;
  haul(run);
  equal(delivered(run).length, 2, 'a second truck is delivered');
  equal(run.events.filter(entry => entry.bowlTowBonus).length, 1, 'and pays no second bonus');
  ok(said(run, 'tow.again'), 'Big Mo says something else about it');
  event.rivals.forEach(entry => { entry.out = true; });
  wait(run, .5);
  equal(state.bowlNight.lastResult?.towBonus, {rival, scrap: BOWL_TOW_BONUS}, 'the result carries the bonus for its card');
  ok(BOWL_RESULTS.towBonus('Rust Rhino', BOWL_TOW_BONUS).includes('300 scrap'), 'which says what was paid');
}
{
  const run = lastTrucks({towBonusPaid: true});
  run.standAtRamp(0);
  run.state.bowlNight.event.rivals[0].out = true;
  haul(run);
  ok(delivered(run).length === 1 && !run.state.bowlNight.towBonus && !run.events.some(entry => entry.bowlTowBonus),
    'a night already paid pays no bonus again');
  ok(said(run, 'tow.again'), 'and says nothing about one');
}

// Knocked out for real (the checks above only mark a rival out): the arena leaves the wreck where the driver pulls it.
{
  const run = lastTrucks(), {state, course} = run, outside = course.features.bowl.outside, truck = state.opponents[0];
  run.standAtRamp(0);
  truck.combatWreckTimer = 0;
  bowlHealthLoss(run.duel, truck, 2, 'player');
  wait(run, .5);
  ok(truck.combatWrecking && state.bowlNight.event.rivals[0].out, "knocked out by the arena's own rule");
  haul(run);
  wait(run, 1);
  ok(truck.lateral > outside.wall + .5 && inTheCrowd(course, state.bowlTow.things['rival-0']),
    `the wreck lies up in the stands (${truck.lateral.toFixed(1)} m out)`);
  equal([delivered(run).length, state.bowlNight.towBonus?.rival], [1, state.bowlNight.event.rivals[0].id], 'delivered and paid');

  // A bus has its own line.
  const bus = lastTrucks();
  const prop = bus.course.features.crushables.find(entry => entry.sourceKind === 'bowlBus' && !entry.bowlCrushGroup) ??
    bus.course.features.crushables.find(entry => entry.sourceKind === 'junkCar');
  ok(BIG_MO['tow.bus'].includes('bus') && BIG_MO['tow.rv'].includes('camper') && prop, 'a bus and a camper are named as they are');
}

// Knocked out up in the stands: its own points, it stays there, and the hook cannot sell it to the crowd.
{
  const run = lastTrucks(), {state, course} = run, outside = course.features.bowl.outside, truck = state.opponents[0];
  const lateral = outside.wall + 5, y = course.groundAt(AT, lateral).y;
  run.standAtRamp(0);
  Object.assign(truck, {lateral, prevLateral: lateral, groundHeight: y, _jumpY: y, combatWreckTimer: 0});
  const before = state.bowlNight.event.score;
  bowlHealthLoss(run.duel, truck, 2, 'player');
  wait(run, 1);
  ok(truck.lateral > outside.wall + .5, `it stays in the stands (${truck.lateral.toFixed(1)} m out)`);
  ok(state.bowlNight.event.score >= before + 200, 'and pays its 200 points');
  place(run, AT - 9, lateral, [AT, lateral]);
  press(run);
  wait(run, 1.5);
  equal(state.bowlTow.phase, 'towing', 'the driver can still hook it');
  press(run);
  equal([delivered(run).length, state.bowlNight.towBonus ?? null], [0, null], 'but nothing was pulled into the crowd');
}

// A rival knocked out in a gate's tunnel is under the stands, not up in them.
{
  const run = lastTrucks(), {state, course} = run, outside = course.features.bowl.outside, truck = state.opponents[0];
  const s = outside.gates[0].s, lateral = outside.wall + 5, y = course.groundAt(s, lateral).y;
  run.standAtRamp(0);
  Object.assign(truck, {s, prevS: s, lateral, prevLateral: lateral, groundHeight: y, _jumpY: y, combatWreckTimer: 0});
  bowlHealthLoss(run.duel, truck, 2, 'player');
  wait(run, .5);
  ok(y < 1 && state.bowlNight.event.rivals[0].out && !state.bowlNight.event.rivals[0].downedInStands,
    'no stands points down there, and the bonus is still to be won');
}

// A rival thrown up there with the driver on the floor drives back to the ramp and down.
{
  const run = lastTrucks({cpuDifficulty: 'hard'}), {state, course} = run, outside = course.features.bowl.outside;
  const truck = state.opponents[0], lateral = outside.wall + 6, s = AT - 30, y = course.groundAt(s, lateral).y;
  Object.assign(truck, {s, prevS: s, lateral, prevLateral: lateral, groundHeight: y, _jumpY: y, speedMph: 0});
  place(run, 40, 0);
  let down = null;
  for (let i = 0; i < 30 / dt && state.status === 'racing' && down === null; i++) {
    state.armor = state.maxArmor;
    run.duel.setInput({throttle: 0, steer: 0, brake: 0});
    run.duel.step(dt);
    if (truck.lateral <= BOWL_CROWD_RAMP.from) down = i * dt;
  }
  ok(down !== null, `it comes down (${down === null ? `still ${truck.lateral.toFixed(1)} m out` : `after ${down.toFixed(1)} s`})`);
}

// The ramp: 25 mph at its foot goes up, slower rolls back.
for (const [mph, up] of [[19, false], [32, true]]) {
  const run = show(), {state, course} = run;
  place(run, AT, 13, [AT, 40], mph);
  let farthest = 0;
  for (let i = 0; i < 3 / dt; i++) {
    drive(run, [AT, 56], mph);
    farthest = Math.max(farthest, state.lateral);
  }
  equal(farthest > course.features.bowl.outside.wall + 1, up, `at ${mph} mph the truck ${up ? 'goes up' : 'rolls back'} (${farthest.toFixed(1)} m out)`);
}

// Drawn from the same state: the ramp, the mark over what the hook would take, the cable, and a moved bus.
{
  const run = show(), {state, course} = run;
  const stadium = createBowlStadium(course);
  const part = name => stadium.getObjectByName(name);
  ok(part('Bowl crowd ramp') && part('Bowl tow cable') && part('Bowl tow mark'), 'an insane stadium has the ramp, cable and mark');
  const prop = course.features.crushables.find(entry => entry.sourceKind === 'junkCar');
  move(course, prop, AT, 8);
  place(run, AT, -2, [AT, 30]);
  stadium.userData.update(0, .35, state);
  ok(part('Bowl tow mark').visible && !part('Bowl tow cable').visible, 'a thing in reach is marked');
  press(run);
  wait(run, .5);
  stadium.userData.update(16, .35, state);
  ok(part('Bowl tow cable').visible && part('Bowl tow hook').visible && !part('Bowl tow mark').visible, 'hooked, the cable is drawn');
  const ordinary = createBowlStadium(show({insane: false}).course);
  ok(!ordinary.getObjectByName('Bowl crowd ramp') && !ordinary.getObjectByName('Bowl tow cable'), 'an ordinary stadium has none of it');
}

// The save: the wallet the purse goes into, once a night, and nothing else touched.
{
  const profile = createProfile(), scrap = profile.wasteland?.scrap ?? 0;
  const paid = payBowlTowBonus(profile, 3);
  ok(paid.ok && paid.changed && bowlTowBonusPaid(paid.profile, 3), 'night 3 pays');
  equal(paid.profile.wasteland.scrap, scrap + BOWL_TOW_BONUS, 'into the scrap wallet');
  equal({...paid.profile, wasteland: undefined, bowl: undefined}, {...profile, wasteland: undefined, bowl: undefined},
    'and nothing else in the save changes');
  const again = payBowlTowBonus(paid.profile, 3);
  ok(again.ok && !again.changed && again.profile.wasteland.scrap === scrap + BOWL_TOW_BONUS, 'never twice');
  equal(payBowlTowBonus(paid.profile, 4).profile.bowl.towBonusNights, [3, 4], 'another night has its own');
  for (const [bad, night] of [[{...profile, bowl: {version: 99}}, 3], [{...profile, bowl: {towBonusNights: 'x'}}, 3], [profile, 0], [profile, 6]]) {
    const refused = payBowlTowBonus(bad, night);
    ok(!refused.ok && !refused.changed && refused.profile === bad, 'a newer or damaged record is left alone');
  }
}

// In the game: saved to the driver's own wallet as it is earned, alone and in a Turn Show.
{
  const values = new Map();
  const store = globalThis.localStorage = {get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key)};
  globalThis.window = new EventTarget(); window.location = {search: ''};
  globalThis.Element ??= class {};
  globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {};
  const {App} = await import('../src/app.js');
  const app = new App();
  app.audio.unlock = app.audio.setPaused = () => {};
  const released = app.duel.featureFlags.base || app.duel.featureFlags;
  const flags = {...released, enabled: name => ['titan-bowl', 'bowl-insane'].includes(name) || released.enabled(name)};
  flags.base = flags;
  app.duel.featureFlags = flags;
  const saved = name => loadPlayers(store).players.find(player => player.name === name).profile;
  const scrap = name => saved(name).wasteland?.scrap ?? 0;
  const earn = () => {
    const night = app.duel.state.bowlNight;
    night.towBonus = {rival: 'old-bess', scrap: BOWL_TOW_BONUS};
    app.duel.emit({bowlTowBonus: {...night.towBonus}});
  };
  ok(app.addPlayer('Gratian').ok, 'a player');
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
  ok(app._saveProfile() && app.setShowNightInsane(true), 'a player with insane mode on (the Wasteland gate open)');
  const before = scrap('Gratian');
  ok(app.startShowNight(1, {cpuDifficulty: 'easy'}) && app.duel.state.bowlNight.towBonusPaid === false, 'the night has its bonus to pay');
  earn();
  equal([scrap('Gratian'), saved('Gratian').bowl.towBonusNights], [before + BOWL_TOW_BONUS, [1]], 'it is saved at once');
  earn();
  equal(scrap('Gratian'), before + BOWL_TOW_BONUS, 'and once');
  app.leaveShowNight('menu');
  ok(!app.duel.state.bowlTow && !app.duel.state.bowlNight, 'leaving the night takes the hook with it');
  ok(app.startShowNight(1, {cpuDifficulty: 'easy'}) && app.duel.state.bowlNight.towBonusPaid === true, 'played again, the night knows it was paid');
  app.leaveShowNight('menu');

  // A bonus that could not be saved waits, and is saved the next time the game passes by.
  // Night two opens when night one is won, so the saved player has won it.
  {
    const registry = loadPlayers(store), gratian = registry.players.find(player => player.name === 'Gratian');
    gratian.profile = {...gratian.profile, bowl: {...gratian.profile.bowl, nightsWon: [1]}};
    ok(savePlayers(registry), 'night one is saved as won');
  }
  ok(app.startShowNight(2, {cpuDifficulty: 'easy'}), 'the second night');
  const write = store.setItem, held = scrap('Gratian');
  store.setItem = () => { throw new Error('quota'); };
  earn();
  ok(app.showNightRun().towBonusUnsaved && app.towBonusPending(app.player.id), 'the card says it is waiting');
  store.setItem = write;
  app.leaveShowNight('menu');
  ok(!app.towBonusPending(app.player.id) && scrap('Gratian') === held + BOWL_TOW_BONUS, 'leaving the night saves it');

  // With other changes still waiting to be saved, the list that switching players writes keeps the bonus too.
  app.profileSaved = false;
  app._saveBowlProgress({registry: loadPlayers(store), changed: false,
    mergeUnsaved: profile => payBowlTowBonus(profile, 5).profile});
  ok(bowlTowBonusPaid(app.players.players.find(player => player.id === app.player.id).profile, 5) &&
    bowlTowBonusPaid(app.profile, 5), 'the session and its list of players agree');
  app.profileSaved = app._saveProfile();

  ok(app.addPlayer('Kyle').ok, 'a second player');
  const kyle = app.player.id, gratian = app.players.players.find(player => player.name === 'Gratian').id;
  ok(app.selectPlayer(gratian) && app.startTurnShow(1, [kyle, gratian]), 'a Turn Show');
  const kyleBefore = scrap('Kyle'), gratianBefore = scrap('Gratian');
  ok(app.beginTurn() && app.player.id === kyle && app.duel.state.bowlNight.towBonusPaid === false, 'Kyle\'s go has its own bonus');
  earn();
  equal([scrap('Kyle'), scrap('Gratian')], [kyleBefore + BOWL_TOW_BONUS, gratianBefore], 'which goes to Kyle alone');
  app.leaveTurnShow();
  app.dispose?.();
}

// Another floor after an insane night: nothing of the stands comes with it.
{
  const run = show(), {duel} = run;
  duel.state.wastelandGateDiscovered = true;
  duel.featureFlags = {enabled: () => false};
  ok(duel.startArenaEvent({car: 'banshee_muscle', seed: 1989, opponents: [{car: 'dusthawk_rally'}]}), 'a Scrapdome fight starts');
  ok(!duel.state.bowlTow && !duel.state.bowlNight, 'with no hook');
  for (let i = 0; i < 6 / dt; i++) { duel.setInput({throttle: 1, steer: .4}); duel.step(dt); }
  ok(duel.state.arena && Number.isFinite(duel.state.lateral), 'and runs');
}

console.log(`bowl tow: ${checks} checks passed`);
