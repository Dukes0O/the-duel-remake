// RADIO-GOODS: the radio's loads (docs/board/cards/RADIO-GOODS.md). Checks the goods' numbers, each vehicle's room,
// packing that only holds eggs and litres back, the shed and tank taps, a hard landing cracking a quarter of a crate,
// the splash on the windscreen, water's pull, a drum going up without hurting anybody, a box of parts drawing the
// Road Rats and no other group, the boxes off a won fight, the sounds, the switch, and the game itself end to end.
// Storage is memory only; no real save is read or written.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TRADE, TRADE_CUES, TRADE_GOODS, TRADE_ROOM, TRADE_WORDS} from '../src/world/open/content/trade-goods.js';
import {applyTap, besideVehicle, crackEggs, cracksEggs, drumShove, drumsHit, freeEggs, freeLitres, hasRoom, nextMode,
  partsAboard, ridingIn, splashes, tapAction, timberEggs, tradeLoadKg, tradePull, wreckBoxes, landYolk, washesOff} from '../src/world/open/trade-rule.js';
import {tradePart} from '../src/world/open/parts/trade.js';
import {OPEN_PARTS} from '../src/world/open/parts.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld} from '../src/world/open/open-record.js';
import {newHome, buildingDoor, buildInLand, readableHome} from '../src/world/open/home-rule.js';
import {arrivalChance, OPEN_CHECKPOINTS} from '../src/world/open/checkpoint-rule.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import * as RADIO_SOUNDS from '../src/world/radio/sounds/index.js';
import {GOODS_SOUNDS} from '../src/world/radio/sounds/goods.js';
import {FEATURE_STATES, createFeatureFlags} from '../src/feature-flags.js';
import {eggSplashFrame, bedSlot, carBack, CAR_BACK, CAN_ROW, CAN_SPOTS, createRidingLoads, createTradeLoadsView, createWindscreenSplash,
  shellFlight, windscreenSplashFor, WIPERS, yolkMarks} from '../src/world/open/looks/trade-loads-look.js';
import * as THREE from 'three';

let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const near = (a, b, message, within = 1e-9) => { assert.ok(Math.abs(a - b) <= within, `${message}: ${a} is not ${b}`); checks++; };

// ---- The goods and the room ---------------------------------------------------------------------------------------
equal([TRADE_ROOM.car, TRADE_ROOM.flatbed, TRADE_ROOM.pickup], [1, 10, 4], 'the car carries one, the flatbed ten, Dace\'s pickup four');
equal([TRADE_GOODS.eggs.kg, TRADE_GOODS.eggs.eggs], [80, 12], 'a crate of eggs is the Timber Road crate: 80 kg, twelve eggs');
equal([TRADE_GOODS.water.kg, TRADE_GOODS.water.cans, TRADE_GOODS.water.litres], [80, 4, 80], 'four 20-litre cans in an 80 kg crate');
equal(TRADE_GOODS.fuel.litres, 200, 'a drum holds 200 litres');
check(TRADE_GOODS.parts.kg > 0, 'a box of parts has a weight');
equal(Object.keys(TRADE_GOODS), ['eggs', 'water', 'fuel', 'parts'], 'four goods');
for (const [key, text] of Object.entries(TRADE_WORDS)) check(!/—|load-bearing/.test(text), 'the words keep the house style: ' + key);

const box = (id, x, z) => ({id, good: 'parts', from: 'wreck', riding: null, at: {x, z, yaw: 0}});
let loads = [box('a', 2, 0), box('b', -2, 0)];
let action = tapAction({loads, vehicle: 'car', at: {x: 0, z: 0}});
equal(action.kind, 'take', 'a load within reach is taken');
loads = applyTap(loads, action, {vehicle: 'car', at: {x: 0, z: 0}, heading: 0}).loads;
equal(ridingIn(loads, 'car').length, 1, 'the car carries the box');
action = tapAction({loads, vehicle: 'car', at: {x: 0, z: 0}});
equal(action.kind, 'full', 'the car has room for one load only');
equal(tapAction({loads, vehicle: null, at: {x: 0, z: 0}}), null, 'a machine with no room is offered nothing');
let bed = Array.from({length: 12}, (_, n) => box('f' + n, Math.cos(n) * 2, Math.sin(n) * 2));
for (let n = 0; n < 12; n++) {
  const step = tapAction({loads: bed, vehicle: 'flatbed', at: {x: 0, z: 0}});
  if (step.kind !== 'take') break;
  bed = applyTap(bed, step, {vehicle: 'flatbed', at: {x: 0, z: 0}, heading: 0}).loads;
}
equal(ridingIn(bed, 'flatbed').length, 10, 'the flatbed carries ten');
check(!hasRoom(bed, 'flatbed'), 'the eleventh is refused');
equal(tradeLoadKg(bed, 'flatbed'), 10 * TRADE_GOODS.parts.kg, 'the bed\'s weight is its loads\' weight');
equal(tapAction({loads: bed, vehicle: 'flatbed', at: {x: 30, z: 0}}).kind, 'setDown', 'away from any load, the tap sets the last one down');
const down = applyTap(bed, {kind: 'setDown', load: ridingIn(bed, 'flatbed').at(-1)}, {vehicle: 'flatbed', at: {x: 30, z: 0}, heading: 0}).loads;
const laid = down.find(load => load.riding === null && load.at.x > 20);
check(laid && Math.abs(Math.hypot(laid.at.x - 30, laid.at.z) - Math.hypot(TRADE.setDownSide, 2.2)) < .01, 'the load lies beside the vehicle');
const spot = besideVehicle({x: 0, z: 0}, 0, 2);
near(spot.x, TRADE.setDownSide, 'heading north, the right side is +x');

// ---- Packing holds back, never takes --------------------------------------------------------------------------------
const shed = {kind: 'shed', i: 2, j: 8, turn: 0, stage: 4};
const tank = {kind: 'tank', i: 15, j: 15, turn: 0, stage: 4, litres: 200, filled: 0};
const home = {...newHome('Trade check', 1000), eggs: 30, builds: [shed, tank]};
check(readableHome(home), 'the check\'s home is a readable record');
const door = buildingDoor(shed), tankAt = buildInLand(tank);
equal(freeEggs(home, []), 30, 'every egg is free before packing');
let packed = [];
for (const expected of ['pack', 'back']) {
  const step = tapAction({loads: packed, vehicle: 'car', at: door, home});
  equal(step.kind, expected, 'the car at the shed: ' + expected);
  packed = applyTap(packed, step, {vehicle: 'car', at: door, heading: 0, serial: 0}).loads;
  if (expected === 'pack') {
    equal(freeEggs(home, packed), 18, 'a packed crate holds twelve eggs back');
    equal(home.eggs, 30, 'and takes none from the store');
  }
}
equal(packed.length, 0, 'put back, the crate is gone and the eggs free again');
equal(freeEggs(home, []), 30, 'the end of an outing leaves the store as it was');
equal(freeEggs(home, [], 12), 18, 'eggs the Timber Road holds back are not free');
equal(timberEggs({timberRun: {cargo: [{kind: 'food', store: 'eggs', count: 12}, {kind: 'timber', bundles: 2, tender: {store: 'eggs', count: 12}},
  {kind: 'food', store: 'vegetables', food: 'beans', count: 8}]}}), 24, 'a timber crate keeps its eggs as tender');
equal(timberEggs({apprenticeLoad: {cargo: [{kind: 'food', store: 'eggs', count: 12}]}}), 12, 'the load being packed for Wren holds its eggs back');
equal(timberEggs({}), 0, 'once Wren has gone her crates are not counted: sending her spent their eggs from the store');

// The flatbed packs until the store has no twelve to spare, then puts them back one a tap.
let flat = [], mode = 'pack';
const steps = [];
for (let n = 0; n < 6; n++) {
  const step = tapAction({loads: flat, vehicle: 'flatbed', at: door, home, mode});
  steps.push(step.kind);
  flat = applyTap(flat, step, {vehicle: 'flatbed', at: door, heading: 0, serial: n}).loads;
  mode = nextMode(step, flat, 'flatbed', home);
}
equal(steps, ['pack', 'pack', 'back', 'back', 'pack', 'pack'], 'packing goes until the store runs short, then back until none rides');
equal(home.eggs, 30, 'the store never changes');

// Water from the tank: four cans of 80 litres; two from 200 litres, and the third refused.
let cans = [];
for (let n = 0; n < 2; n++) {
  const step = tapAction({loads: cans, vehicle: 'flatbed', at: tankAt, home});
  equal(step.kind, 'fill', 'the tank fills four cans');
  cans = applyTap(cans, step, {vehicle: 'flatbed', at: tankAt, heading: 0, serial: n}).loads;
}
equal(freeLitres(tank, cans), 40, 'two crates of cans hold 160 litres back');
equal(tank.litres, 200, 'and take none from the tank');
equal(tapAction({loads: cans, vehicle: 'flatbed', at: tankAt, home}).kind, 'back', 'with forty litres left the tap puts cans back');
equal(tapAction({loads: [], vehicle: 'car', at: tankAt, home: {...home, builds: [{...tank, litres: 50}]}}).kind, 'noWater',
  'a tank with no eighty litres to spare says so');
equal(tapAction({loads: [], vehicle: 'car', at: door, home: {...home, eggs: 11}}).kind, 'noEggs', 'a store with no twelve eggs says so');
equal(tapAction({loads: [], vehicle: 'car', at: door, home: {...home, builds: [{...shed, stage: 3}]}}), null, 'an unfinished shed packs nothing');

// ---- Manners --------------------------------------------------------------------------------------------------------
const crate = {id: 'e', good: 'eggs', from: 'store', riding: 'car', at: null, eggs: 12, stained: 0};
check(cracksEggs({landedDrop: 1.2}), 'a landing from more than a metre cracks');
check(!cracksEggs({landedDrop: 1}), 'a metre does not');
check(cracksEggs({hitKmh: 26}), 'a knock above 25 km/h cracks');
check(!cracksEggs({hitKmh: 25, landedDrop: .4}), 'a smaller knock does not');
const cracked = crackEggs([crate, {...crate, id: 'lying', riding: null, at: {x: 0, z: 0}}], 'car');
equal(cracked.cracked, 3, 'a quarter of a crate cracks');
equal([cracked.loads[0].eggs, cracked.loads[0].stained], [9, 1], 'the crate keeps nine and is stained');
equal(cracked.loads[1].eggs, 12, 'a crate on the ground does not crack');
check(splashes([crate], 'car', 3.4), 'a big jump with eggs aboard splashes the windscreen');
check(!splashes([crate], 'car', 2.5), 'a smaller one does not');
check(!splashes([], 'car', 6), 'nor a big jump with no eggs');
// Round 2 (the director's verdict on round 1): the screen splash is the hood view's only, three or four eggs that never
// cover more than a third of the view, smeared by three sweeps of the wipers, whose blades show only while they sweep.
const frame = eggSplashFrame({left: 3, seconds: 4, seed: 99});
check([3, 4].includes(frame.blobs.length) && frame.blobs.every(blob => blob.x > 0 && blob.x < 1 && blob.y > 0 && blob.y < 1),
  'three or four eggs land on the glass');
check(frame.smear > 0 && frame.wipers.length === 2, 'a second in, the wipers are sweeping and smearing');
equal(eggSplashFrame({left: 0, seconds: 4, seed: 99}), null, 'the splash is gone at the end');
equal(eggSplashFrame({left: 4, seconds: 4, seed: 99}).smear, 0, 'the wipers start after the splash');
equal(eggSplashFrame({left: 4, seconds: 4, seed: 99}).wipers, [], 'and no blade shows until they sweep');
check(eggSplashFrame({left: .3, seconds: 4, seed: 99}).fade < 1, 'it fades as it ends');
{
  let most = 0, sweepsSeen = 0;
  for (const aspect of [4 / 3, 16 / 10, 16 / 9, 21 / 9]) for (let seed = 1; seed <= 120; seed++) for (let age = 0; age < 4; age += .1) {
    most = Math.max(most, eggSplashFrame({left: 4 - age, seconds: 4, seed}, aspect).cover);
  }
  check(most > 0 && most <= WIPERS.maxCover, `the splashes never cover more than a third of the view (at most ${most.toFixed(3)})`);
  let sweeping = false;
  for (let age = 0; age < 4; age += .02) {
    const now = eggSplashFrame({left: 4 - age, seconds: 4, seed: 5}).wipers.length > 0;
    if (now && !sweeping) sweepsSeen++;
    sweeping = now;
  }
  equal(sweepsSeen, 3, 'the wipers sweep three times');
  equal(eggSplashFrame({left: .2, seconds: 4, seed: 5}).sweeps, 3, 'and by the end all three have passed');
  check(eggSplashFrame({left: 2.2, seconds: 4, seed: 5}).wipers.every(wiper => wiper.reach < .5), 'the blades are short');
}
{
  const trade = {on: true, driving: 'car', vehicle: 'car', splash: {left: 2, seconds: 4, seed: 9}};
  const racing = {status: 'racing', settled: false, onFoot: false};
  check(windscreenSplashFor(trade, {...racing, cameraMode: 'hood'}) !== null, 'the hood view shows the splash on the windscreen');
  for (const cameraMode of ['chase', 'wide', 'back'])
    equal(windscreenSplashFor(trade, {...racing, cameraMode}), null, 'no screen splash in the ' + cameraMode + ' view');
  equal(windscreenSplashFor(trade, {...racing, cameraMode: 'hood', onFoot: true}), null, 'nor on foot');
  equal(windscreenSplashFor(trade, {...racing, cameraMode: 'hood', settled: true}), null, 'nor once the outing is over');
  equal(windscreenSplashFor(trade, {...racing, cameraMode: 'hood', status: 'arena_result'}), null, 'nor on the result screen');
  equal(windscreenSplashFor({...trade, vehicle: 'flatbed', driving: 'flatbed'}, {...racing, cameraMode: 'hood'}), null, 'nor in the truck');
}
// The shells: out of the crate for the first second, up and back, then gone.
{
  const from = {x: 0, y: 1, z: -1};
  const early = shellFlight({left: 3.8, seconds: 4, seed: 11}, from), later = shellFlight({left: 3.6, seconds: 4, seed: 11}, from);
  equal(early.length, TRADE.shells, 'a burst throws eight bits of shell and yolk');
  check(early.some(bit => bit.yolk) && early.filter(bit => !bit.yolk).length > early.length / 2, 'mostly shell, with a few drops of yolk');
  check(early.every(shell => shell.y > from.y), 'they fly up out of the crate');
  check(later.reduce((sum, shell) => sum + shell.z, 0) / later.length < from.z, 'and back');
  equal(shellFlight({left: 2.9, seconds: 4, seed: 11}, from), [], 'after a second they are gone');
  equal(shellFlight(null, from), [], 'with no burst there are none');
}
// The yolk: a burst at a time, up to three, until a wash.
{
  let yolk = landYolk(null, 41, 'car');
  equal(yolk, {seed: 41, bursts: 1, vehicle: 'car'}, 'a big jump leaves yolk on the car');
  yolk = landYolk(landYolk(landYolk(yolk, 99, 'car'), 7, 'car'), 8, 'car');
  equal(yolk, {seed: 41, bursts: TRADE.yolkBursts, vehicle: 'car'}, 'more jumps add more, up to three bursts, where the first landed');
  check(washesOff(yolk, .3) && !washesOff(yolk, .2) && !washesOff(null, 1), 'water a quarter deep washes it off, shallower water does not');
}

equal(tradePull([{...crate, good: 'water', from: 'tank'}], 'car'), TRADE.waterPull, 'water in the car pulls it back');
equal(tradePull([crate], 'car'), 1, 'eggs do not');
equal(tradePull([{...crate, good: 'water', riding: 'flatbed'}], 'flatbed'), 1, 'on the flatbed water is weight, not pull');

const drum = {id: 'd', good: 'fuel', from: 'given', riding: 'car', at: null};
equal(drumsHit([drum], {vehicle: 'car', at: {x: 0, z: 0}, burning: true}), [drum], 'a burning car sets its drum off');
equal(drumsHit([drum], {vehicle: 'car', at: {x: 0, z: 0}, blasts: [{x: 5.9, z: 0}]}), [drum], 'so does a blast within six metres');
equal(drumsHit([drum], {vehicle: 'car', at: {x: 0, z: 0}, blasts: [{x: 6.5, z: 0}]}), [], 'not one farther off');
const lyingDrum = {...drum, riding: null, at: {x: 20, z: 0}};
equal(drumsHit([lyingDrum], {vehicle: 'car', at: {x: 0, z: 0}, burning: true, blasts: [{x: 21, z: 0}]}), [lyingDrum], 'a drum on the ground goes up in a blast');
equal(drumsHit([lyingDrum], {vehicle: 'car', at: {x: 0, z: 0}, burning: true}), [], 'but not because the car burns');
const shove = drumShove({x: 0, z: 0}, 0, {x: -3, z: 0});
equal([shove.x, shove.z, shove.metresPerSecond], [1, -0, TRADE.shoveMps], 'the car is shoved sideways, away from the blast');

// ---- Parts draw the Road Rats, and only them -----------------------------------------------------------------------
check(partsAboard([{...box('p', 0, 0), riding: 'car'}], 'car'), 'a box rides');
const rats = OPEN_CHECKPOINTS.find(row => row.feud === 'road-rats');
const ash = OPEN_CHECKPOINTS.find(row => row.feud === 'ash-men');
const world = newWorld({seed: 41, night: 3});
near(arrivalChance(rats, world, [], {partsAboard: true}), Math.min(.75, arrivalChance(rats, world, []) * 1.1), 'a box makes the Road Rats a tenth likelier');
check(arrivalChance(rats, world, [], {partsAboard: true}) > arrivalChance(rats, world, []), 'and it is likelier');
equal(arrivalChance(ash, world, [], {partsAboard: true}), arrivalChance(ash, world, []), 'the Ash Men do not care');
for (const row of OPEN_CHECKPOINTS.filter(row => row.feud !== 'road-rats'))
  equal(arrivalChance(row, world, [], {partsAboard: true}), arrivalChance(row, world, []), 'no other group\'s chance moves: ' + row.id);
const raised = structuredClone(world); raised.ledger.roadWord = 20;
equal(arrivalChance(rats, raised, [], {partsAboard: true}), .75, 'the chance stays within its bounds');

const boxes = wreckBoxes([{x: 10, z: 10, heading: 0, wrecked: true}, {x: 40, z: 0, wrecked: false}, {x: -5, z: 3, heading: 1, wrecked: true}], 'fight-1', 4);
equal(boxes.map(row => [row.id, row.good, row.riding]), [['load-5', 'parts', null], ['load-6', 'parts', null]], 'a box beside each wreck');
near(Math.hypot(boxes[0].at.x - 10, boxes[0].at.z - 10), TRADE.wreckSide, 'beside it');

// ---- Sounds ----------------------------------------------------------------------------------------------------------
check(Object.values(RADIO_SOUNDS).includes(GOODS_SOUNDS), 'the radio\'s sounds index lists the goods\' table');
for (const [id, [source, volume, bus]] of Object.entries(GOODS_SOUNDS)) {
  check(id.startsWith('radio.trade.'), 'a radio cue: ' + id);
  check(Object.hasOwn(SOUND_BANK, source) && !SOUND_BANK[source].aliasOf, 'its source is a sound the game has: ' + source);
  check(volume > 0 && ['impacts', 'vehicle', 'interface', 'ambience'].includes(bus), 'its volume and bus: ' + id);
}
for (const id of [TRADE_CUES.crack, TRADE_CUES.splat, TRADE_CUES.drumBurst]) check(Object.hasOwn(GOODS_SOUNDS, id), 'each radio cue is written: ' + id);
for (const id of [TRADE_CUES.loadOn, TRADE_CUES.loadOff]) check(Object.hasOwn(SOUND_BANK, id), 'loading uses a cue the land has: ' + id);
check(!readFileSync(new URL('../src/sound-bank.js', import.meta.url), 'utf8').includes("'radio.trade."), 'the goods\' sounds are written in their own file, not the bank');

// ---- The switch -----------------------------------------------------------------------------------------------------
equal(FEATURE_STATES['scablands-radio'], 'dev', 'the radio is a development switch');
check(!createFeatureFlags({storage: null, qa: false}).enabled('scablands-radio'), 'off in the released game');
check(readFileSync(new URL('../start-preview.bat', import.meta.url), 'utf8').includes(',scablands-radio'), 'Preview turns it on');
const order = OPEN_PARTS.map(part => part.id);
check(order.indexOf('trade') > order.indexOf('home') && order.at(-1) === 'arcade', 'the part runs after Home Ground\'s and before the arcade, which stays last');

// ---- The part on its own ----------------------------------------------------------------------------------------------
const roamWorld = {...newWorld({seed: 7, night: 2}), open: {...newWorld({seed: 7}).open, home}};
let land = beginOpenLand({open: {world: roamWorld}, steps: [{kind: 'roam'}]});
const before = JSON.stringify(land.world);
const viewAt = (at, extra = {}, trade = {}) => ({openRoam: true, onFoot: false, carPosition: at, speedKmh: 0, hitKmh: 0, interact: false,
  homeGround: true, jobEvents: [], ...extra, trade: {vehicle: 'car', heading: 0, landedDrop: 0, burning: false, blasts: [], ...trade}});
const tick = (view, dt = 1 / 60) => { const out = stepOpenLand(land, view, dt, [tradePart]); land = out.open; return out; };
tick({...viewAt(door), trade: undefined});
equal(land.parts.trade, {}, 'with the switch off the part keeps nothing');
tick(viewAt(door));
check(land.parts.trade.on, 'with it on the part starts');
check(/pack a crate of eggs/.test(land.parts.trade.prompt), 'at the shed the HUD offers a crate of eggs');
// A long hold (stepping out) does nothing; a short tap packs.
tick(viewAt(door, {interact: true}));
for (let n = 0; n < 40; n++) tick(viewAt(door, {interact: true}));
tick(viewAt(door));
equal(land.parts.trade.loads.length, 0, 'a held F is not a tap');
tick(viewAt(door, {interact: true})); tick(viewAt(door, {interact: true}));
let out = tick(viewAt(door));
equal(land.parts.trade.loads.map(load => [load.good, load.riding, load.eggs]), [['eggs', 'car', 12]], 'a short tap packs a crate into the car');
check(out.events.some(event => event.cue === TRADE_CUES.loadOn), 'with the loading cue');
equal(JSON.stringify(land.world), before, 'packing changes nothing in the world or the record');
// A press begun on foot is not a tap once he is in the seat.
tick(viewAt(door, {onFoot: true, interact: true})); tick(viewAt(door, {interact: true}));
tick(viewAt(door));
equal(land.parts.trade.loads.length, 1, 'getting in with F is not a tap');
// Moving: no tap.
tick(viewAt(door, {interact: true, speedKmh: 20})); tick(viewAt(door, {speedKmh: 20}));
equal(land.parts.trade.loads.length, 1, 'no tap while moving');
// Home Ground's own tap, a raid, a hail or a mission takes the key.
for (const busy of [{homeBusy: true}, {homeRun: true}, {hail: true}, {mission: true}]) {
  tick(viewAt(door, {interact: true}, busy)); tick(viewAt(door, {}, busy));
  equal(land.parts.trade.loads.length, 1, 'the tap is left to its owner: ' + Object.keys(busy)[0]);
}
// A hard landing cracks; the next quiet step does not crack again.
out = tick(viewAt({x: 300, z: 300}, {}, {landedDrop: 1.6}));
equal(land.parts.trade.loads[0].eggs, 9, 'a hard landing cracks a quarter of the crate');
check(out.events.some(event => event.cue === TRADE_CUES.crack), 'with its cue');
check(out.requests.some(request => request.type === 'say' && /9 left/.test(request.text)), 'and its line');
tick(viewAt({x: 300, z: 300}));
equal(land.parts.trade.loads[0].eggs, 9, 'once');
out = tick(viewAt({x: 300, z: 300}, {}, {landedDrop: 3.5}));
check(land.parts.trade.splash?.left > 0 && out.events.some(event => event.cue === TRADE_CUES.splat), 'a big jump splashes the windscreen');
equal(land.parts.trade.yolk, {seed: land.parts.trade.splash.seed, bursts: 1, vehicle: 'car'}, 'and leaves yolk on the car');
for (let n = 0; n < 4 * 60 + 2; n++) tick(viewAt({x: 300, z: 300}));
equal(land.parts.trade.splash, null, 'the wipers clear the windscreen in four seconds');
check(land.parts.trade.yolk?.bursts === 1, 'the yolk on the car stays');
tick(viewAt({x: 300, z: 300}, {}, {waterDepth: .2}));
check(land.parts.trade.yolk?.bursts === 1, 'shallow water does not wash it');
out = tick(viewAt({x: 300, z: 300}, {}, {waterDepth: .4}));
equal(land.parts.trade.yolk, null, 'driving through water washes it off');
check(out.requests.some(request => request.type === 'say' && request.text === TRADE_WORDS.washed), 'and says so');
equal(JSON.stringify(land.world), before, 'cracked eggs change nothing saved');
// A drum in the car, set off by fire: the load is gone, the car is shoved, nothing else is asked.
land = {...land, parts: {...land.parts, trade: {...land.parts.trade, loads: [{id: 'drum', good: 'fuel', from: 'given', riding: 'car', at: null}]}}};
out = tick(viewAt({x: 300, z: 300}, {}, {burning: true}));
equal(land.parts.trade.loads, [], 'the drum is gone');
check(out.events.some(event => event.cue === TRADE_CUES.drumBurst), 'with its cue');
const shoves = out.requests.filter(request => request.type === 'tradeShove');
equal(shoves.length, 1, 'the car is shoved');
check(out.requests.every(request => ['tradeShove', 'say'].includes(request.type)) && out.changes.length === 0,
  'and nothing else: no repair, no damage, no change to the world');
// A won checkpoint fight leaves a box by each wreck; one fight's boxes come once.
const fight = {type: 'riderFight', id: 'checkpoint/x/crossing-2', outcome: 'won', wrecks: 2};
const road = {id: fight.id, cars: [{x: 320, z: 300, heading: 0, wrecked: true}, {x: 330, z: 290, heading: 0, wrecked: true}]};
tick(viewAt({x: 300, z: 300}, {jobEvents: [fight], road}));
tick(viewAt({x: 300, z: 300}, {jobEvents: [fight], road}));
equal(land.parts.trade.loads.filter(load => load.good === 'parts').length, 2, 'two wrecks, two boxes, once');
check(!land.parts.trade.partsAboard, 'a box on the ground draws nobody');
const boxAt = land.parts.trade.loads[0].at;
tick(viewAt(boxAt, {interact: true})); tick(viewAt(boxAt));
check(land.parts.trade.partsAboard, 'a box in the car does');
equal(JSON.stringify(land.world), before, 'the whole outing changed nothing in the world');

// ---- The look ---------------------------------------------------------------------------------------------------------
// Mounted on the player's model: a riding load is the model's child; set down, it leaves the model for the ground's view.
{
  // A car of two boxes, a body and a cabin, with a boost flame behind it that is not part of the car.
  const car = new THREE.Group(); car.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, .8, 4.4).translate(0, .4, 0)));
  car.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, .5, 1.6).translate(0, 1.05, .2)));
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.13, .95, 8).translate(0, 0, -2.9), new THREE.MeshBasicMaterial({transparent: true, blending: THREE.AdditiveBlending}));
  flame.visible = false; car.add(flame);
  const spot = carBack(car);
  check(Math.abs(spot.z - (-2.2 + CAR_BACK.fromRear)) < 1e-6 && Math.abs(spot.y - .8) < 1e-6,
    'the car\'s load stands on its back deck, measured from the body and not its boost flame');
  const riding = createRidingLoads(), onGround = createTradeLoadsView();
  const part = {on: true, vehicle: 'car', driving: true, pose: {x: 0, z: 0, yaw: 0}, splash: null,
    loads: [{id: 'r', good: 'eggs', riding: 'car', eggs: 12, stained: 0, at: null}, {id: 'g', good: 'parts', riding: null, at: {x: 3, z: 1, yaw: 0}}]};
  riding.update(car, part);
  onGround.update({open: {parts: {trade: part}}}, null, 0, null);
  check(riding.group.parent === car && riding.loads.children.length === 1, 'the crate of eggs rides on the car\'s model');
  check(Math.abs(riding.loads.children[0].position.z - spot.z) < 1e-6 && Math.abs(riding.loads.children[0].position.y - spot.y) < 1e-6, 'at its back');
  check(onGround.group.children.length === 1 && onGround.group.children[0].name === 'trade-box-of-parts', 'the box lies on the ground');
  riding.update(car, {...part, loads: [{...part.loads[0], eggs: 9, stained: 1}]});
  const stains = riding.loads.children[0]?.children.filter(mesh => mesh.material?.color?.getHex() === 0xe0a21c) ?? [];
  check(riding.loads.children.length === 1 && stains.length === 2 && stains.some(mesh => mesh.position.z < -.265) && stains.some(mesh => mesh.position.z > .265),
    'a cracked crate shows its stain on both long sides, outside the slats, so the chase camera sees it from behind');
  riding.update(car, {...part, loads: []});
  check(riding.group.parent === null, 'with nothing riding the model carries nothing');
  // The flatbed: the work vehicle's view hides the car's model and draws the truck, so its loads stand on the truck's deck.
  const truck = new THREE.Group(), deckBox = new THREE.Box3(new THREE.Vector3(-1.15, 1.2, -1.75), new THREE.Vector3(1.15, 1.7, 1.75));
  const onBed = {...part, vehicle: 'flatbed', loads: Array.from({length: 10}, (_, n) => ({id: 'f' + n, good: ['eggs', 'water', 'fuel', 'parts'][n % 4],
    riding: 'flatbed', eggs: 12, stained: 0, at: null}))};
  riding.update(car, onBed, null);
  check(riding.group.parent === null, 'while the truck is not drawn its loads are not drawn on the hidden car either');
  riding.update(car, onBed, {object: truck, box: deckBox});
  check(riding.group.parent === truck && riding.loads.children.length === 10, 'the flatbed\'s ten loads stand on the drawn truck');
  check(riding.loads.children.every(model => deckBox.containsPoint(model.position.clone().setY(1.5)) && model.position.y === 1.2),
    'each on the deck\'s floor, inside the deck');
  riding.update(car, part);
  check(riding.group.parent === car && riding.loads.children.length === 1, 'back in the car, the crate rides on the car again');
  riding.detach();
  check(riding.group.parent === null && car.children.every(child => child.name !== 'radio-trade-riding'),
    'taken off before the renderer throws the car model away');
  riding.dispose(); onGround.dispose();
  // A fresh car first met after a flatbed outing, with Cinder's ember pot standing over its back: the back is measured on
  // the body alone, not on the bed's crates still in the group nor on the pot.
  const later = createRidingLoads(), second = car.clone(false);
  for (const child of car.children) if (child.isMesh) second.add(child.clone());
  const pot = new THREE.Group(); pot.name = "Cinder's ember pot";
  pot.add(new THREE.Mesh(new THREE.BoxGeometry(.5, .6, .5).translate(0, 1.2, -1.3))); second.add(pot);
  later.update(car, onBed, {object: truck, box: deckBox});
  later.update(second, part);
  const crateAt = later.loads.children[0]?.position;
  check(later.group.parent === second && later.loads.children.length === 1 && Math.abs(crateAt.y - spot.y) < 1e-6 && Math.abs(crateAt.z - spot.z) < 1e-6,
    'the crate stands on the body\'s own back deck, measured before the bed\'s crates or the pot could count');
  later.dispose();

  // Round 2: a big jump with eggs aboard bursts them on the car. The yolk lies on the body's own surface around the crate,
  // the deck and the cabin's top here, flat and facing up, never on the pot or the hidden flame.
  const yolk = {seed: 3141, bursts: 1, vehicle: 'car'};
  const marks = yolkMarks(second, spot, yolk);
  equal(marks.length, TRADE.yolkMarks, 'one burst lays five marks of yolk');
  check(marks.every(mark => (Math.abs(mark.y - .8) < 1e-6 || Math.abs(mark.y - 1.3) < 1e-6) && mark.normal.y > .99),
    'each on the car\'s own deck or cabin top, facing up');
  check(marks.some(mark => mark.z > spot.z), 'some run on towards the cabin');
  equal(yolkMarks(second, spot, {...yolk, bursts: 3}).length, 3 * TRADE.yolkMarks, 'three bursts lay fifteen');
  equal(yolkMarks(second, spot, null), [], 'no yolk, no marks');
  const burst = createRidingLoads(), eggsAboard = {...part, loads: [part.loads[0]], yolk, splash: {left: 3.7, seconds: 4, seed: 3141}};
  burst.update(second, eggsAboard);
  equal(burst.yolk.children.length, TRADE.yolkMarks, 'the marks ride on the car');
  check(burst.yolk.children.every(mark => mark.children.every(mesh => mesh.material.roughness >= .95 && mesh.material.metalness === 0 &&
    !mesh.material.emissive?.getHex())), 'matte: nothing on them shines or glows');
  equal(burst.shells.children.filter(shell => shell.visible).length, TRADE.shells, 'bits of shell fly from the crate');
  const drops = burst.shells.children.filter(bit => bit.name === 'yolk-drop');
  check(drops.length > 0 && drops.every(drop => drop.material.roughness >= .9 && drop.material.metalness === 0 && !drop.material.emissive?.getHex()),
    'with matte drops of yolk among them');
  burst.update(second, {...eggsAboard, splash: {left: 2, seconds: 4, seed: 3141}});
  equal(burst.shells.children.filter(shell => shell.visible).length, 0, 'and are gone after a second');
  equal(burst.yolk.children.length, TRADE.yolkMarks, 'the yolk stays');
  burst.update(second, {...eggsAboard, loads: [], splash: null});
  check(burst.group.parent === second && burst.yolk.children.length === TRADE.yolkMarks, 'with the crate set down the yolk is still on the car');
  burst.update(second, {...eggsAboard, loads: [], splash: null, yolk: null});
  check(burst.group.parent === null, 'washed off, the car carries nothing of ours');
  // On the flatbed the marks lie on its flat deck.
  burst.update(car, {...onBed, yolk: {seed: 5, bursts: 1, vehicle: 'flatbed'}}, {object: truck, box: deckBox});
  check(burst.yolk.children.length > 0 && burst.yolk.children.every(mark => Math.abs(mark.position.y - 1.204) < 1e-6 &&
    deckBox.containsPoint(mark.position.clone().setY(1.5))), 'on the flatbed the yolk lies on its deck');
  burst.dispose();
}

// Round 2: four separate jerry cans, and a crate of parts with nothing standing upright out of it.
{
  const view = createTradeLoadsView();
  view.update({open: {parts: {trade: {on: true, loads: [{id: 'w', good: 'water', riding: null, at: {x: 0, z: 0, yaw: 0}},
    {id: 'p', good: 'parts', riding: null, at: {x: 5, z: 0, yaw: 0}}]}}}}, null, 0, null);
  const [cans, crate] = view.group.children;
  cans.updateMatrixWorld(true); crate.updateMatrixWorld(true);
  const each = cans.children.filter(child => child.name === 'jerry-can');
  equal(each.length, 4, 'the crate of water is four jerry cans');
  check(each.every(can => can.children.length >= 8), 'each with its body, its pressed cross, its handle and its cap');
  const boxes = each.map(can => new THREE.Box3().setFromObject(can.children[0]));
  let gap = Infinity;
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    const one = boxes[a], two = boxes[b];
    const apart = Math.max(one.min.x - two.max.x, two.min.x - one.max.x, one.min.z - two.max.z, two.min.z - one.max.z);
    gap = Math.min(gap, apart);
  }
  check(gap > .04, `with gaps between them (at least ${(gap * 100).toFixed(1)} cm)`);
  check(new Set(CAN_SPOTS.map(spot => spot[2])).size === 4 && new Set(CAN_ROW.map(spot => spot[2])).size === 4, 'each turned a little');
  const across = each.map(can => can.position.x), deep = each.map(can => can.position.z);
  check(Math.max(...across) - Math.min(...across) > .6 && Math.max(...deep) - Math.min(...deep) < .1, 'set down, they stand in a row');
  const car = new THREE.Group(); car.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, .8, 4.4).translate(0, .4, 0)));
  const riding = createRidingLoads();
  riding.update(car, {on: true, vehicle: 'car', loads: [{id: 'w', good: 'water', riding: 'car'}]});
  const aboard = riding.loads.children[0].children.filter(child => child.name === 'jerry-can').map(can => can.position);
  check(aboard.length === 4 && Math.max(...aboard.map(at => at.x)) - Math.min(...aboard.map(at => at.x)) < .3, 'riding, two by two, to fit the deck');
  riding.dispose();
  const names = []; crate.traverse(node => names.push(node.name));
  check(['gear', 'coil-spring', 'pipe'].every(name => names.includes(name)), 'the crate of parts holds a gear, a coil spring and a pipe');
  const upright = [], quat = new THREE.Quaternion(), axis = new THREE.Vector3();
  crate.traverse(node => {
    if (!node.isMesh || !['CylinderGeometry', 'TubeGeometry'].includes(node.geometry.type)) return;
    node.getWorldQuaternion(quat); axis.set(0, 1, 0).applyQuaternion(quat);
    if (Math.abs(axis.y) > .75) upright.push(node.name || node.geometry.type);
  });
  equal(upright, [], 'nothing round stands upright out of it');
  const pipe = crate.getObjectByName('pipe'), pipeBox = new THREE.Box3().setFromObject(pipe), crateBox = new THREE.Box3().setFromObject(crate.children[0]);
  check(pipeBox.max.x > crateBox.max.x + .05 || pipeBox.min.x < crateBox.min.x - .05, 'the pipe lies out over the rim');
  view.dispose();
}

// The windscreen splash: a layer over the 3D view, made only when a splash is first drawn, hidden whenever it is not.
{
  const made = [], host = {clientWidth: 800, clientHeight: 500, appendChild: node => { node.parent = host; made.push(node); }};
  const brush = new Proxy({}, {get: (_, key) => key === 'canvas' ? null : () => ({addColorStop() {}})});
  const before = globalThis.document;
  globalThis.document = {getElementById: id => id === 'view3d' ? host : null,
    createElement: () => ({style: {}, width: 0, height: 0, getContext: () => brush, remove() { made.splice(made.indexOf(this), 1); }})};
  try {
    const splash = createWindscreenSplash(), ground = createTradeLoadsView();
    ground.update({open: {parts: {trade: {on: true, driving: true, loads: [], splash: {left: 2, seconds: 4, seed: 7}}}}}, null, 0, null);
    splash.update(null); splash.hide();
    equal(made.length, 0, 'no layer is made until a splash is drawn, and the open land\'s view makes none');
    splash.update(eggSplashFrame({left: 2, seconds: 4, seed: 7}));
    check(made.length === 1 && splash.canvas.style.display === 'block' && splash.canvas.width === 800, 'a splash makes the layer and shows it');
    splash.hide();
    equal(splash.canvas.style.display, 'none', 'each frame starts with it hidden, so a frame that ends early never leaves it up');
    splash.update(null);
    equal(splash.canvas.style.display, 'none', 'and with no splash it stays hidden');
    splash.dispose(); ground.dispose();
    equal(made.length, 0, 'the layer is removed with the renderer');
  } finally { globalThis.document = before; }
}
{
  const box = {min: {x: -1.15, y: 1.2, z: -1.75}, max: {x: 1.15, y: 1.7, z: 1.75}}, slots = Array.from({length: 10}, (_, n) => bedSlot(n, box));
  check(new Set(slots.map(slot => slot.x + '/' + slot.z)).size === 10 && slots.every(slot => Math.abs(slot.x) + .3 < box.max.x &&
    slot.z - .3 > box.min.z && slot.z + .3 < box.max.z && slot.y === box.min.y), 'ten places on the flatbed\'s deck, a crate\'s half clear of its edges');
}

// ---- The game, end to end ----------------------------------------------------------------------------------------------
const memory = new Map();
globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)),
  removeItem: key => memory.delete(key)};
globalThis.cancelAnimationFrame = () => {};
const {App} = await import('../src/app.js');
const {beginLedger} = await import('../src/story/ledger-save.js');
const {worldForProfile} = await import('../src/world/open/open-world.js');
const {settleOpenWorld} = await import('../src/world/open/open-save.js');
const base = ['hidden-road', 'story-choices', 'crew-gear', 'warlord-cards', 'home-ground'];
const flags = list => ({enabled: id => list.includes(id)});

function readyApp() {
  memory.clear();
  const app = new App();
  app.audio.unlock = () => {};
  const begun = beginLedger({...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true, scrap: 120}},
    {seed: app.seed, night: 1, embers: 4});
  assert(begun.ok);
  app.profile = begun.profile;
  const start = worldForProfile(app.profile, app.seed);
  const kept = settleOpenWorld(app.profile, {...start, open: {...start.open, home}}, {atStart: start});
  assert(kept.ok);
  app.profile = kept.profile;
  assert(app._saveProfile());
  app.duel.featureFlags = flags(base);
  assert(app.visitWasteland());
  app.advance(8);
  return app;
}
function place(app, point, heading = 0) {
  const state = app.duel.state, pose = app.duel.course.nearest(point.x, point.z);
  Object.assign(state, {s: pose.s, prevS: pose.s, lateral: pose.lateral, prevLateral: pose.lateral, speedMph: 0, yawVelocity: 0,
    pushVelocity: 0, onFoot: false, headingError: heading - app.duel.course.at(pose.s).heading});
}
const tap = app => { app.keys.KeyF = true; app.advance(1 / 60); app.keys.KeyF = false; app.advance(1 / 60); };

// The switch off: no trade view, no state, no prompt.
let app = readyApp();
assert(app.startOpenRoam('flatbed'));
app.advance(5);
let job = app.duel.state.arena.worldJob;
place(app, door, .3);
app.advance(1 / 60);
equal(job.open.parts.trade ?? {}, {}, 'with scablands-radio off the trade part does nothing in the game');
app.leaveWorldJob();

// The switch on: the flatbed packs eggs at the shed, the truck grows heavier, and the save is untouched.
app = readyApp();
app.duel.featureFlags = flags([...base, 'scablands-radio']);
const saved = JSON.stringify(app.profile), savedStorage = JSON.stringify([...memory]);
assert(app.startOpenRoam('flatbed'));
app.advance(5);
job = app.duel.state.arena.worldJob;
const empty = job.vehicle.massKg;
place(app, door, .3);
app.advance(1 / 60);
equal(job.open.parts.home.prompt, '', 'Home Ground has nothing of its own to move here');
check(/pack a crate of eggs/.test(job.open.parts.trade.prompt), 'the shed offers a crate of eggs');
tap(app); tap(app);
equal(job.open.parts.trade.loads.filter(load => load.riding === 'flatbed').length, 2, 'two taps, two crates on the bed');
app.advance(1 / 60);
equal(job.vehicle.massKg, empty + 2 * TRADE_GOODS.eggs.kg, 'the crates\' weight is on the truck');
equal(job.open.world.open.home.eggs, 30, 'the store keeps its eggs');
check(Math.abs(job.open.parts.trade.pose.yaw - .3) < .02, 'the loads ride with the truck\'s heading');
equal(JSON.stringify(app.profile), saved, 'the outing has not touched the saved profile');
equal(JSON.stringify([...memory]), savedStorage, 'nor anything in storage');
app.leaveWorldJob();

// The car: water slows it off the line; a hard landing cracks eggs; a drum on fire shoves it and hurts nobody.
app = readyApp();
app.duel.featureFlags = flags([...base, 'scablands-radio']);
assert(app.startOpenRoam());
app.advance(5);
job = app.duel.state.arena.worldJob;
const state = app.duel.state;
const open = {x: 2600, z: -1400};
const launch = withWater => {
  place(app, open, 0);
  job.open.parts.trade = {...job.open.parts.trade, loads: withWater ? [{id: 'w', good: 'water', from: 'tank', riding: 'car', at: null}] : []};
  app.advance(1 / 60);
  place(app, open, 0);
  app.keys.ArrowUp = true;
  app.advance(1.5);
  app.keys.ArrowUp = false;
  return Math.abs(state.speedMph);
};
const plain = launch(false), wet = launch(true);
check(wet < plain * .95, `the car with water aboard is slower off the line (${wet.toFixed(1)} against ${plain.toFixed(1)} mph)`);
equal(state.tradePull, TRADE.waterPull, 'the driving reads the water\'s share');
// Stopped dead by the placing, the car reads a knock on its next step; it settles before the eggs go in.
place(app, open, 0);
app.advance(.1);
job.open.parts.trade = {...job.open.parts.trade, loads: [{id: 'e', good: 'eggs', from: 'store', riding: 'car', at: null, eggs: 12, stained: 0}]};
app.advance(1 / 60);
equal(job.open.parts.trade.loads[0].eggs, 12, 'standing still cracks nothing');
check(!Object.hasOwn(state, 'tradePull'), 'without water the car pulls as it always does');
job.landedDrop = 1.8;
app.advance(1 / 60);
equal(job.open.parts.trade.loads[0].eggs, 9, 'a landing from 1.8 m cracks a quarter of the crate');
check(!Object.hasOwn(job, 'landedDrop'), 'the drop is read once');
const armour = state.armor;
job.open.parts.trade = {...job.open.parts.trade, loads: [{id: 'd', good: 'fuel', from: 'given', riding: 'car', at: null}]};
const {setCarEffect} = await import('../src/arsenal/car-effects.js');
setCarEffect(state, 'burning', {duration: 1});
app.advance(1 / 60);
setCarEffect(state, 'burning', {duration: 0});
equal(job.open.parts.trade.loads, [], 'the drum went up');
check(!!state.knock, 'the car was shoved sideways');
equal(state.armor, armour, 'and nobody was hurt');
app.advance(2);
equal(JSON.stringify(app.profile.wasteland.scrap), JSON.stringify(120), 'nothing was paid or spent');
// Leaving with water aboard: the pull ends with the outing, and the next stage starts without it.
job.open.parts.trade = {...job.open.parts.trade, loads: [{id: 'w2', good: 'water', from: 'tank', riding: 'car', at: null}]};
app.advance(1 / 60);
equal(state.tradePull, TRADE.waterPull, 'water aboard as the outing ends');
app.leaveWorldJob();
app.advance(1);
check(!Object.hasOwn(app.duel.state, 'tradePull'), 'once the outing is over the car pulls as it always does');
app.duel.state.tradePull = TRADE.waterPull;
app.duel.startCampaign({mode: 'duel', car: app.duel.state.car});
check(!Object.hasOwn(app.duel.state, 'tradePull'), 'and a race never starts with the water\'s pull');

// The yolk is never saved: the next outing starts with a clean car.
app = readyApp();
app.duel.featureFlags = flags([...base, 'scablands-radio']);
assert(app.startOpenRoam());
app.advance(5);
job = app.duel.state.arena.worldJob;
job.open.parts.trade = {...job.open.parts.trade, yolk: {seed: 3, bursts: 2, vehicle: 'car'}};
app.leaveWorldJob();
app = readyApp();
app.duel.featureFlags = flags([...base, 'scablands-radio']);
assert(app.startOpenRoam());
app.advance(5);
equal(app.duel.state.arena.worldJob.open.parts.trade.yolk, null, 'the next outing starts with a clean car');
app.leaveWorldJob();

// RADIO-WANTS: prices, observations and paid cargo use only plain worlds and memory storage.
import {TRADE_PLACES, TRADE_STORY, SET_PRICES, tradePosition} from '../src/world/open/content/trade-places.js';
import {priceAtStep, tradeWeather, tradeBoard, tradeRecordAfter, readableTrade, emptyTrade, tradeDeal,
  tradeErrand, errandTerms, tradeObservation, knownTradeGoods, wellStopped} from '../src/world/open/trade-rule.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {compactOpenJournal, savedOpenRecord, settleOpenSavePoint, withReturnedTradeScrap} from '../src/world/open/open-save.js';
import {errandScene} from '../src/world/open/content/talk-trade.js';
import {validateTalkScene} from '../src/story/talk.js';
import {tradeBoardSolids} from '../src/world/open/trade-rule.js';
import {tradeReturnEffects} from '../src/world/open/trade-rule.js';
import {tradeOutingId, wellMendable} from '../src/world/open/trade-rule.js';
import {dealLine} from '../src/world/open/content/talk-trade.js';
import {sweepObstacle} from '../src/collision.js';
import {siteSpot} from '../src/world/open/site-rule.js';
{
const calm = {dry: [], wells: [], runouts: []};
const allFound = (seed = 19, night = 10) => {
  const w = newWorld({seed, night, scrap: 500}); w.open.found = ['glasshouse', 'radio-hill', 'bus-ring'];
  w.ledger.marks.push('glasshouse/pump-mended'); return w;
};
let dealNumber = 0;
const change = (w, effects) => applyEffects(w, {id: 'trade/test/' + (++dealNumber), effects}).world;
for (const [good, prices] of Object.entries({eggs: [12,18,24,30,36], water: [8,12,16,20,24], fuel: [13,19,25,31,38], parts: [10,15,20,25,30]}))
  for (let step = -2; step <= 2; step++) equal(priceAtStep(good, step), prices[step + 2], good + ' quarter-step rounding');
equal(TRADE_PLACES.length, 7, 'seven boards');
for (const place of TRADE_PLACES) check(!place.buys.some(r => r.good === place.sells.good), 'no good bought and sold at ' + place.id);
equal(tradeBoard(newWorld(), 'diner').buys[0].price, 36, 'first morning eggs at Dot are 36');
equal(tradeWeather(allFound(5)), tradeWeather(allFound(5)), 'draws repeat by seed');
check(JSON.stringify(tradeWeather(allFound(5))) !== JSON.stringify(tradeWeather(allFound(6))), 'two lands have different draws');
for (let n = 1; n <= 40; n++) for (const p of TRADE_PLACES) {
  const w = allFound(31, n);
  w.open.trade = emptyTrade(); w.open.trade.delivered[p.id] = Object.fromEntries(Object.keys(SET_PRICES).map(g => [g, [n,n,n]]));
  const board = tradeBoard(w, p.id);
  for (const row of [...board.buys, board.sells]) check(row.step >= -2 && row.step <= 2 && row.price === priceAtStep(row.good, row.step), 'all mixed causes stay bounded');
}
let w = allFound();
const baseBoard = tradeBoard(w, 'diner', {weather: calm});
const dryBoard = tradeBoard(w, 'diner', {weather: {...calm, dry: [9]}});
equal(dryBoard.buys.map(r => r.step), [1,0,1], 'a dry spell changes only water');
const wellBoard = tradeBoard(w, 'diner', {weather: {...calm, wells: [{place: 'diner', night: 9}]}});
equal(wellBoard.buys.map(r => r.step), [2,0,2], 'a stopped well changes eggs and water');
for (let n = 1; n <= 3; n++) w = change(w, [{type: 'trade', action: 'delivered', place: 'diner', good: 'eggs'}]);
equal(tradeBoard(w, 'diner', {weather: calm}).buys[0].step, -1, 'three loads give two glut steps');
w.ledger.night = 11; equal(tradeBoard(w, 'diner', {weather: calm}).buys[0].step, -1, 'glut lasts through the next night');
w.ledger.night = 12; equal(tradeBoard(w, 'diner', {weather: calm}).buys[0].step, 1, 'glut ends at two nights');
// Each named draw expires at its exclusive boundary. Search for isolated draws rather than pinning a seed.
for (const [kind, duration] of [['dry', 3], ['wells', 5], ['runouts', 2]]) {
  let sample;
  for (let seed = 1; seed < 200 && !sample; seed++) {
    const world = allFound(seed, 8), rows = tradeWeather(world)[kind];
    if (rows.length) sample = {world, start: kind === 'dry' ? rows.at(-1) : rows.at(-1).night};
  }
  check(!!sample, kind + ' draw is reachable');
  sample.world.ledger.night = sample.start + duration;
  check(!tradeWeather(sample.world)[kind].some(row => (typeof row === 'number' ? row : row.night) === sample.start), kind + ' expires on time');
}
for (const story of TRADE_STORY.filter(row => !row.castWell)) {
  let world = allFound();
  const fact = story.when.any?.[0] ?? story.when;
  const before = TRADE_PLACES.map(p => tradeBoard(world, p.id, {weather: calm, partOfDay: 'dusk'}));
  if (story.when.not) { world.ledger.marks = []; }
  else world = change(world, [{type: fact.fact, id: fact.id}]);
  const after = TRADE_PLACES.map(p => tradeBoard(world, p.id, {weather: calm, partOfDay: 'dusk'}));
  check(JSON.stringify(before) !== JSON.stringify(after), 'story fact changes its board: ' + story.reason);
  for (let i = 0; i < TRADE_PLACES.length; i++) {
    const p = TRADE_PLACES[i];
    if (story.place && story.place !== p.id || story.west && tradePosition(p, world.open.landSeed).x >= tradePosition(TRADE_PLACES[1]).x)
      equal(after[i], before[i], 'story leaves other places alone: ' + story.reason);
  }
}
w = allFound();
let cargo = [], serial = 0;
const startingWallet = w.scrap;
for (let i = 0; i < 2; i++) {
  const deal = tradeDeal(w, 'tin-town', cargo, 'car', serial, {weather: calm});
  w = change(w, deal.effects); cargo = deal.loads; serial = deal.serial;
  const refunded = withReturnedTradeScrap(w, {on: true, loads: cargo, serial, returnId: `trade/return/${w.ledger.night}/${serial}`});
  equal(refunded.scrap, startingWallet, 'Moss refunds actual drum cost');
  equal(withReturnedTradeScrap(refunded, {on: true, loads: cargo, serial, returnId: `trade/return/${w.ledger.night}/${serial}`}), refunded, 'refund retry cannot pay twice');
  w = refunded; cargo = [];
}
equal(tradeDeal(w, 'tin-town', [], 'car', serial, {weather: calm}).reason, "I'm sold out till tomorrow.", 'third purchase refused');
// An actual trading loop runs out of stock before it can mint unbounded scrap.
w = allFound(); let previousProfit = Infinity;
for (let i = 0; i < 3; i++) {
  const start = w.scrap, buy = tradeDeal(w, 'diner', [], 'car', i, {weather: calm});
  if (i === 2) { check(!!buy.reason, 'loop stops within the banked night'); break; }
  w = change(w, buy.effects);
  const sell = tradeDeal(w, 'tin-town', buy.loads, 'car', buy.serial, {weather: calm});
  w = change(w, sell.effects); const profit = w.scrap - start;
  check(profit < previousProfit, 'each round of the loop earns less'); previousProfit = profit;
}
w = newWorld({scrap: 50});
const offer = tradeErrand(w, 'diner'); validateTalkScene(errandScene(TRADE_PLACES[0], offer));
w = change(w, [{type: 'promise', ...offer}]);
w = change(w, [{type: 'trade', action: 'delivered', place: 'diner', good: 'eggs'}]);
equal(errandTerms(w.ledger.obligations[0]).price, 36, 'errand keeps its asking price');
const whole = [{id: 'test-eggs', good: 'eggs', eggs: 12, from: 'bought', riding: 'car', at: null}];
const delivered = tradeDeal(w, 'diner', whole, 'car', 1, {weather: calm});
equal(delivered.price, 36, 'promise pays fixed price after board falls');
w = change(w, delivered.effects);
equal(w.open.favours['tin-town'], 1, 'keeping errand owes a favour');
equal(w.ledger.obligations.length, 0, 'promise settled');
const paid = w.scrap; w = change(w, delivered.effects.filter(e => e.type === 'settle'));
equal(w.scrap, paid, 'settling again never pays');
w = change(w, [{type: 'word', person: 'tin-town', set: 'Cold'}]);
equal(tradeDeal(w, 'diner', whole, 'car', 1).effects, [], 'Cold people cannot trade');
w = allFound(); w = change(w, [{type: 'mark', id: 'radio/raid/diner/fuel/10'}]);
equal(tradeBoard(w, 'diner', {weather: calm}).buys.map(r => r.step), [1,1,0], 'raid changes taken fuel only among diner buys');
w.ledger.night = 13; equal(tradeBoard(w, 'diner', {weather: calm}), baseBoard, 'raid expires after three nights');
w = allFound(); let repairSeed = 1;
while (!tradeWeather(w).wells.some(r => r.place === 'diner')) { w = allFound(++repairSeed); }
check(wellStopped(w, TRADE_PLACES[0]), 'well is stopped before mend');
w = change(w, [{type: 'trade', action: 'mended', place: 'diner'}]);
check(!wellStopped(w, TRADE_PLACES[0]), 'well prices fall immediately after mend');
const observed = tradeBoard(w, 'diner', {weather: calm});
w = change(w, tradeObservation(w, observed));
equal(knownTradeGoods(w, 'diner'), ['eggs'], 'map learns dear eggs');
w = change(w, [{type: 'trade', action: 'delivered', place: 'diner', good: 'eggs'}]);
equal(knownTradeGoods(w, 'diner'), ['eggs'], 'map does not learn an unseen change');
w = change(w, tradeObservation(w, tradeBoard(w, 'diner', {weather: calm})));
equal(knownTradeGoods(w, 'diner'), [], 'seeing cheaper board clears map picture');
w.ledger.night += 2; equal(knownTradeGoods(w, 'diner'), [], 'map expires after two nights');
check(readableTrade(tradeRecordAfter(null, {action: 'seen', place: 'diner', night: 1})), 'new trade shape readable');
check(!readableTrade({...emptyTrade(), seen: {diner: -1}}), 'negative night rejected');
const profile = {wasteland: {scrap: 500}};
const oldWorld = newWorld({scrap: 500});
const oldSave = settleOpenWorld(profile, oldWorld);
check(oldSave.ok && !Object.hasOwn(savedOpenRecord(oldSave.profile), 'trade'), 'old save stays unchanged');
const newWorldTrade = change(oldWorld, [{type: 'trade', action: 'delivered', place: 'diner', good: 'eggs'}]);
const saved = settleOpenWorld(profile, newWorldTrade);
check(saved.ok, 'trade save accepted');
equal(savedOpenRecord(saved.profile).trade, newWorldTrade.open.trade, 'trade history round trips');
// Drive the actual part through reading, dealing, promising, breaking and wrench work.
let openTrade = beginOpenLand({id: 'trade-check', steps: [{kind: 'roam'}], open: {world: allFound()}});
const boardAt = tradePosition(TRADE_PLACES[0], 19);
let tradeView = {openRoam: true, onFoot: false, carPosition: boardAt, speedKmh: 0, trade: {vehicle: 'car'}, interact: false};
const stepTrade = (patch = {}, dt = .1) => {
  tradeView = {...tradeView, ...patch};
  const result = stepOpenLand(openTrade, tradeView, dt, [tradePart]);
  openTrade = result.open; return result;
};
const tapBoard = () => { stepTrade({interact: true}); return stepTrade({interact: false}); };
tapBoard(); equal(openTrade.world.scrap, 500, 'first F only reads board');
tapBoard(); check(openTrade.parts.trade.loads.some(l => l.good === 'parts'), 'second F buys actual cargo');
check(openTrade.world.scrap < 500, 'second F spends scrap through effects');
stepTrade({carPosition: {x: boardAt.x + 40, z: boardAt.z}});
equal(openTrade.parts.trade.boardOpen, null, 'walking away closes the board');
w = newWorld({scrap: 100});
const errand = tradeErrand(w, 'diner');
w = change(w, [{type: 'promise', ...errand}, {type: 'word', person: 'tin-town', set: 'Friendly'}]);
w.ledger.night = errand.due + 1;
openTrade = beginOpenLand({id: 'broken-check', steps: [{kind: 'roam'}], open: {world: w}});
tradeView = {openRoam: true, onFoot: false, carPosition: boardAt, speedKmh: 0, trade: {vehicle: 'car'}, interact: false};
stepTrade(); equal(openTrade.world.ledger.words['tin-town'], 'Strangers', 'overdue errand costs one word to the face');
stepTrade(); equal(openTrade.world.ledger.words['tin-town'], 'Strangers', 'broken promise costs only once');
equal(openTrade.world.ledger.obligations.length, 0, 'broken promise settled');
// Find a naturally stopped well, then hold the wrench with real parts aboard.
w = allFound(repairSeed);
openTrade = beginOpenLand({id: 'mend-check', steps: [{kind: 'roam'}], open: {world: w}});
tradeView = {openRoam: true, onFoot: false, carPosition: boardAt, speedKmh: 0, trade: {vehicle: 'car'}, interact: false};
stepTrade();
openTrade.parts.trade = {...openTrade.parts.trade, loads: [{id: 'mend-box', good: 'parts', from: 'wreck', riding: 'car', at: null}]};
const pumpAt = {...boardAt, x: boardAt.x + 2};
stepTrade({onFoot: true, fighter: {position: pumpAt}, interact: true}, 9.9);
check(wellStopped(openTrade.world, TRADE_PLACES[0]), 'under ten seconds does not mend');
stepTrade({}, .1);
check(!wellStopped(openTrade.world, TRADE_PLACES[0]), 'ten seconds mends the real well');
equal(openTrade.world.scrap, w.scrap + 30, 'mending pays the spoken thirty');
equal(openTrade.parts.trade.loads.length, 0, 'mending consumes one box');
stepTrade({}, 11); equal(openTrade.world.scrap, w.scrap + 30, 'holding after repair never pays twice');
const townAt = tradePosition(TRADE_PLACES[1]);
openTrade = beginOpenLand({id: 'radio-prices', steps: [{kind: 'roam'}], open: {world: newWorld()}});
tradeView = {openRoam: true, onFoot: false, carPosition: townAt, speedKmh: 0, trade: {vehicle: 'car', daySeconds: 0}, interact: false};
let radioPrices = stepTrade();
check(radioPrices.requests.some(r => r.text?.startsWith('Moss:')), 'Moss reads the first morning prices');
check(radioPrices.events.some(e => e.cue === 'open.radio.voice'), 'morning prices use the existing radio cue');
equal(knownTradeGoods(openTrade.world, 'diner'), ['eggs'], 'hearing the first bulletin teaches dear eggs');
openTrade = beginOpenLand({id: 'out-of-range', steps: [{kind: 'roam'}], open: {world: newWorld()}});
tradeView = {...tradeView, carPosition: {x: townAt.x + 4001, z: townAt.z}};
radioPrices = stepTrade();
check(!radioPrices.requests.some(r => r.text?.startsWith('Moss:')), 'morning prices do not reach beyond four kilometres');
w = change(allFound(), [{type: 'word', person: 'radio-hill', set: 'Friendly'}, {type: 'mark', id: 'radio-hill-voice/two-voices'}]);
openTrade = beginOpenLand({id: 'dusk-prices', steps: [{kind: 'roam'}], open: {world: w}});
tradeView = {...tradeView, partOfDay: 'dusk', trade: {vehicle: 'car', daySeconds: 965}};
radioPrices = stepTrade();
check(radioPrices.requests.some(r => r.text?.startsWith('Hetty:')), 'Friendly sisters relay prices across the land');
check(radioPrices.events.some(e => e.cue === 'open.news.evening'), 'dusk prices follow the evening news cue');
const duskRequests = [...radioPrices.requests];
for (let i = 0; i < 4; i++) duskRequests.push(...stepTrade({}, 6).requests);
equal(duskRequests.filter(r => r.text === 'Parrot here. I hope somebody is writing all this down.').length, 1, 'two voices adds Parrot once');
w = allFound(); w.open.home = newHome('Trade home'); w.open.home.eggs = 24;
const homeSale = tradeDeal(w, 'diner', [{...whole[0], from: 'store'}], 'car', 1, {weather: calm});
w = change(w, homeSale.effects);
equal(w.open.home.eggs, 12, 'selling a home crate debits twelve reserved eggs');
const boughtSale = tradeDeal(w, 'diner', whole, 'car', 1, {weather: calm});
w = change(w, boughtSale.effects);
equal(w.open.home.eggs, 12, 'selling bought eggs never debits the home store');
const spareParts = {on: true, serial: 9, returnId: `trade/return/${w.ledger.night}/9`, loads: [{id: 'spare', good: 'parts', from: 'wreck', riding: 'car', at: null}]};
const returnedParts = withReturnedTradeScrap(w, spareParts);
equal(returnedParts.open.home.scrap, w.open.home.scrap + 10, 'spare parts go into the home store as ten scrap');
equal(withReturnedTradeScrap(returnedParts, spareParts), returnedParts, 'parts snapshot refund is idempotent too');
const oldHome = {version: 1, name: 'Old trade home', pieces: [], marks: []};
check(readableHome(oldHome), 'pre-v6 home fixture is readable without Home Ground upgrading it');
const oldHomeWorld = {...w, open: {...w.open, home: oldHome}};
const oldHomeReturn = withReturnedTradeScrap(oldHomeWorld, spareParts);
equal(oldHomeReturn.open.home, {...oldHome, scrap: 10}, 'old home receives finite scrap without changing its version');
equal(oldHomeWorld.open.home, oldHome, 'return leaves the live old home untouched');
const oldHomeSaved = settleOpenWorld(profile, oldHomeReturn);
check(oldHomeSaved.ok, 'old home with returned parts can save');
equal(savedOpenRecord(JSON.parse(JSON.stringify(oldHomeSaved.profile))).home, {...oldHome, scrap: 10}, 'old home scrap survives JSON save and load');
// Old per-tap receipts fold; the last banked night and current reader inputs stay exact.
let journalWorld = allFound();
const recentRows = [9, 10].flatMap(night => [
  {type: 'trade', action: 'seen', key: 'diner', night, choiceId: `trade/outing/${night}/7/look/diner/${night}/100/1`},
  {type: 'scrap', night, choiceId: `trade/return/${night}/7`, before: 0, after: 10},
]);
const olderRows = Array.from({length: 2000}, (_, i) => {
  const night = 1 + i % 8, choiceId = `trade/outing/${night}/${i + 1}/deal/diner/${night}/${i * 100}/${i + 1}`;
  return [{type: 'trade', action: 'delivered', key: 'diner', good: 'eggs', night, choiceId},
    {type: 'scrap', night, choiceId, before: 0, after: 30},
    {type: 'scrap', night, choiceId: `trade/return/${night}/${i + 1}`, before: 0, after: 10}];
}).flat();
const legacySummary = {type: 'summary', choicePrefix: 'trade/outing/1/2/deal/diner/1/100', fromNight: 1, toNight: 1, entries: 2};
journalWorld.open.journal = [...olderRows, legacySummary, ...recentRows];
const journalBefore = structuredClone(journalWorld);
const foldedJournal = compactOpenJournal(journalWorld.open, 9, {atBank: true}).record;
equal(foldedJournal.journal.filter(row => row.type !== 'summary'), recentRows, 'recent trade receipts and their order stay exact');
equal(foldedJournal.journal.length, recentRows.length + 2, 'thousands of trade taps fold to deal and return summaries');
equal(foldedJournal.journal.filter(row => row.type === 'summary').reduce((sum, row) => sum + row.entries, 0), 6002, 'folding keeps the full audit entry count including old summaries');
equal(compactOpenJournal(foldedJournal, 9, {atBank: true}).record, foldedJournal, 'trade folding is stable on retry');
const foldedWorld = {...journalWorld, open: foldedJournal};
equal(tradeOutingId(foldedWorld), tradeOutingId(journalWorld), 'folding keeps the next outing number');
equal(tradeObservation(foldedWorld, tradeBoard(foldedWorld, 'diner', {weather: calm})),
  tradeObservation(journalWorld, tradeBoard(journalWorld, 'diner', {weather: calm})), 'folding keeps observation ids');
equal(tradeBoard(foldedWorld, 'diner'), tradeBoard(journalWorld, 'diner'), 'folding keeps prices');
const retryChoice = {id: recentRows[2].choiceId, effects: [{type: 'scrap', by: 30}]};
equal(applyEffects(foldedWorld, retryChoice).world.scrap, foldedWorld.scrap, 'folding keeps current trade retry protection');
equal(journalWorld, journalBefore, 'journal folding leaves its source world unchanged');
equal(tradeReturnEffects(w, [{id: 'uncollected', good: 'parts', from: 'wreck', riding: null, at: boardAt}]), [], 'uncollected wreck boxes stay at the wreck');
const onceCarried = {...spareParts.loads[0], owned: true, riding: null, at: boardAt};
check(tradeReturnEffects(w, [onceCarried]).some(e => e.type === 'home'), 'a collected box set down again returns home');
const foodHome = {...w, open: {...w.open, home: {...w.open.home, builds: [{kind: 'tank', i: 15, j: 15, turn: 0, stage: 4, litres: 900, filled: 0}]}}};
const returnedFood = change(foodHome, tradeReturnEffects(foodHome, [whole[0], {good: 'water', from: 'bought', paid: 12, riding: 'car'}]));
equal(returnedFood.open.home.eggs, foodHome.open.home.eggs + 12, 'bought eggs return to the store');
equal(returnedFood.open.home.builds[0].litres, 980, 'bought water returns to the tank');
const fullTank = {...foodHome, open: {...foodHome.open, home: {...foodHome.open.home, builds: [{...foodHome.open.home.builds[0], litres: 1000}]}}};
const spareWater = change(fullTank, tradeReturnEffects(fullTank, [{good: 'water', from: 'bought', paid: 12, riding: 'car'}]));
equal(spareWater.scrap, fullTank.scrap + 12, 'full tanks refund water instead of losing it');
equal(freeEggs({...w.open.home, eggs: 20, darkEggs: 9}, []), 11, 'ordinary trade reserves dark eggs for special orders');
const noCommon = {...w, open: {...w.open, home: {...w.open.home, eggs: 20, darkEggs: 9}}};
equal(tradeDeal(noCommon, 'diner', [{...whole[0], from: 'store'}], 'car', 1).effects, [], 'a sale cannot take reserved dark eggs');
const timberHeld = timberEggs({timberRun: {cargo: [{tender: {store: 'eggs', count: 6}}]},
  apprenticeLoad: {cargo: [{store: 'eggs', count: 6}]}});
const timberHome = {...w, open: {...w.open, home: {...w.open.home, eggs: 28, darkEggs: 5}}};
const storeCrate = [{...whole[0], from: 'store'}];
const heldSale = tradeDeal(timberHome, 'diner', storeCrate, 'car', 1, {weather: calm, timberEggs: timberHeld});
equal(heldSale.effects, [], 'a sale cannot spend Timber Road tender or apprentice eggs');
equal(heldSale.loads, storeCrate, 'refused reserved-egg sale keeps its load');
const enoughHome = {...timberHome, open: {...timberHome.open, home: {...timberHome.open.home, eggs: 29}}};
const enoughSale = tradeDeal(enoughHome, 'diner', storeCrate, 'car', 1, {weather: calm, timberEggs: timberHeld});
check(enoughSale.effects.some(e => e.type === 'home' && e.record.eggs === 17), 'sale can spend exactly twelve eggs above all reservations');
openTrade = beginOpenLand({id: 'timber-reservation', steps: [{kind: 'roam'}], open: {world: timberHome}});
tradeView = {openRoam: true, onFoot: false, carPosition: boardAt, speedKmh: 0,
  trade: {vehicle: 'car', timberEggs: timberHeld}, interact: false};
stepTrade(); openTrade.parts.trade.loads = storeCrate;
tapBoard(); tapBoard();
equal(openTrade.world.scrap, timberHome.scrap, 'the trading part passes the reservation and earns nothing on refusal');
equal(openTrade.world.open.home.eggs, 28, 'refused part sale leaves every stored egg');
equal(openTrade.parts.trade.loads, storeCrate, 'refused part sale leaves the crate aboard');
for (const place of TRADE_PLACES) {
  const solids = tradeBoardSolids([{place: place.id, at: tradePosition(place, 19)}]);
  equal(solids.length, place.well ? 2 : 1, 'every drawn board and pump has a physical shape');
  for (const solid of solids) check(sweepObstacle({x: solid.x, z: solid.z - 10}, {x: solid.x, z: solid.z + 10}, solid), 'a car cannot pass through ' + solid.id);
}
for (const [id, fromSpot, toSpot] of [['glasshouse', 'car-stop', 'marigold'], ['radio-hill', 'lookout', 'door'], ['bus-ring', 'car-stop', 'gate']]) {
  const p = TRADE_PLACES.find(p => p.id === id), start = siteSpot(id, 19, fromSpot), end = siteSpot(id, 19, toSpot);
  const solids = tradeBoardSolids([{place: id, at: tradePosition(p, 19)}]);
  check(solids.every(s => !sweepObstacle(start, end, s, 0, {halfWidth: .35, halfLength: .35})), 'board and pump leave ' + id + ' entrance open');
}
openTrade = beginOpenLand({id: 'foot-trade', steps: [{kind: 'roam'}], open: {world: newWorld({scrap: 100})}});
tradeView = {openRoam: true, onFoot: true, fighter: {position: boardAt}, carPosition: boardAt,
  speedKmh: 0, trade: {vehicle: 'car'}, interact: false};
tapBoard(); tapBoard();
check(openTrade.parts.trade.loads.some(load => load.good === 'parts'), 'second F trades the parked car load on foot too');
stepTrade({interact: true});
const faceOffer = stepTrade({}, .5);
check(faceOffer.requests.some(r => r.type === 'talk' && r.scene.choices.some(c => c.words === "I'll bring it.")), 'an on-foot hold offers an errand face to face');
const asked = openTrade.parts.trade.offer;
stepTrade({interact: false, jobEvents: [{type: 'talkChoice', id: asked.id + '/accept'}]});
check(openTrade.world.ledger.obligations.some(p => p.id === asked.id), 'accepting the face-to-face offer writes the promise');
const againWorld = change(openTrade.world, [{type: 'settle', id: asked.id}]);
const nextErrand = tradeErrand(againWorld, 'diner', {buys: [{good: 'eggs', step: 2}]});
check(nextErrand.id !== asked.id, 'a second errand the same night has its own promise id');
equal(errandTerms(nextErrand), {good: 'eggs', price: 36}, 'repeat ids keep the fixed price readable');
const roadShut = change(allFound(), [{type: 'mark', id: 'rolling-roadblock/road-shut-at-dusk'}]);
const roadOpen = change(roadShut, [{type: 'mark', id: 'rolling-roadblock/road-open-at-dusk'}]);
equal(tradeBoard(roadOpen, 'tin-town', {weather: calm, partOfDay: 'dusk'}).sells.step, 0, 'opening the road suspends the dusk rise');
roadOpen.ledger.night = 16;
equal(tradeBoard(roadOpen, 'tin-town', {weather: calm, partOfDay: 'dusk'}).sells.step, 0, 'the existing opening lasts seven nights');
roadOpen.ledger.night = 17;
equal(tradeBoard(roadOpen, 'tin-town', {weather: calm, partOfDay: 'dusk'}).sells.step, 1, 'dusk rise returns after the opening expires');
equal(tradeBoard(roadShut, 'radio-hill', {weather: calm, partOfDay: 'dusk'}), tradeBoard(allFound(), 'radio-hill', {weather: calm, partOfDay: 'dusk'}), 'places with other supplies ignore the Mall Road closure');
equal(tradeBoard(roadShut, 'tin-town', {weather: calm, partOfDay: 'dark'}).sells.step, 1, 'the dusk closure still matters after dark');
const valveWorld = allFound();
valveWorld.open.threads['dry-pump'] = {beat: 'asking', began: 9, end: null, cast: {camp: 'glasshouse'}};
check(wellStopped(valveWorld, TRADE_PLACES[2], calm), 'the authored valve need raises water prices');
check(!wellMendable(valveWorld, TRADE_PLACES[2], {...calm, wells: [{place: 'glasshouse', night: 10}]}), 'a generic box cannot bypass the authored valve job');
const genericMend = change(valveWorld, [{type: 'trade', action: 'mended', place: 'glasshouse'}]);
check(wellStopped(genericMend, TRADE_PLACES[2], calm), 'a weather mend never clears the authored valve need');
const valveBack = change(genericMend, [{type: 'mark', id: 'dry-pump/water-back'}]);
check(!wellStopped(valveBack, TRADE_PLACES[2], calm), 'bringing the authored valve clears that price cause');
let severalDearRows = null;
for (let seed = 0; seed < 100 && !severalDearRows; seed++) {
  const candidate = newWorld({seed});
  if (tradeBoard(candidate, 'diner').buys.filter(row => row.step > 0).length > 1) severalDearRows = candidate;
}
check(!!severalDearRows, 'a morning with several dear rows at one board is reachable');
openTrade = beginOpenLand({id: 'one-price-heard', steps: [{kind: 'roam'}], open: {world: severalDearRows}});
tradeView = {openRoam: true, onFoot: false, carPosition: townAt, speedKmh: 0, trade: {vehicle: 'car', daySeconds: 0}, interact: false};
stepTrade();
equal(knownTradeGoods(openTrade.world, 'diner'), ['eggs'], 'the first radio sentence teaches only the good actually heard');
openTrade.world = change(openTrade.world, [{type: 'word', person: 'tin-town', set: 'Cold'}]);
stepTrade({}, 6);
equal(knownTradeGoods(openTrade.world, 'diner'), [], 'a board that closes while prices are queued cannot crash or reveal unseen rows');
equal(tradeBoard(valveWorld, 'glasshouse', {weather: {...calm, dry: [8]}}).buys[0].reason, 'The well has stopped.', 'a newer valve failure explains the price instead of an older dry spell');
let oldWary = allFound(19, 7);
oldWary = change(oldWary, [{type: 'word', person: 'glasshouse', set: 'Wary'}]);
oldWary.ledger.night = 10;
equal(tradeBoard(oldWary, 'glasshouse', {weather: {...calm, dry: [9]}}).buys[0].reason, 'We are in a dry spell, with no rain.', 'an old Wary price cannot hide a newer dry spell');
let repeatedOuting = allFound();
for (let trip = 0; trip < 2; trip++) {
  openTrade = beginOpenLand({id: 'repeat-outing', steps: [{kind: 'roam'}], open: {world: repeatedOuting}});
  tradeView = {openRoam: true, onFoot: false, carPosition: townAt, speedKmh: 0, trade: {vehicle: 'car'}, interact: false};
  tapBoard(); tapBoard();
  equal(openTrade.parts.trade.serial, 1, 'each new outing starts its own cargo serial');
  equal(openTrade.world.scrap, 475, 'a repeated outing still pays for its drum');
  repeatedOuting = withReturnedTradeScrap(openTrade.world, openTrade.parts.trade);
  equal(repeatedOuting.scrap, 500, 'each repeated outing refunds exactly its own drum');
}
openTrade = beginOpenLand({id: 'stopped-clock-deals', steps: [{kind: 'roam'}], open: {world: allFound()}});
tradeView = {openRoam: true, onFoot: false, carPosition: townAt, speedKmh: 0, trade: {vehicle: 'car'}, interact: false};
const zeroTimeTap = () => { stepTrade({interact: true}, 0); stepTrade({interact: false}, 0); };
zeroTimeTap(); zeroTimeTap();
stepTrade({carPosition: tradePosition(TRADE_PLACES[3], 19)}, 0);
zeroTimeTap(); zeroTimeTap();
stepTrade({carPosition: townAt}, 0);
const beforeSecondDrum = openTrade.world.scrap, secondDrumPrice = tradeBoard(openTrade.world, 'tin-town').sells.price;
zeroTimeTap(); zeroTimeTap();
equal(openTrade.world.scrap, beforeSecondDrum - secondDrumPrice, 'distinct choices still charge when the clock has not advanced');
const leaveWorld = allFound(); leaveWorld.open.home = newHome('Return replay');
const leaveView = {openRoam: true, onFoot: false, carPosition: townAt, speedKmh: 0, trade: {vehicle: 'car'}, interact: false};
const leaveState = {...tradePart.step({}, {world: leaveWorld, view: leaveView, seconds: 1}, .1).state,
  loads: [{id: 'returned-box', good: 'parts', from: 'wreck', riding: 'car', at: null}]};
const leaveContext = {world: leaveWorld, view: leaveView, seconds: 2, leave: {to: 'hearth-bank'}};
const firstReturn = tradePart.step(leaveState, leaveContext, .1);
let returnedWorld = leaveWorld;
for (const choice of firstReturn.choices) returnedWorld = applyEffects(returnedWorld, choice).world;
const replayedReturn = tradePart.step(leaveState, {...leaveContext, world: returnedWorld}, .1);
for (const choice of replayedReturn.choices) returnedWorld = applyEffects(returnedWorld, choice).world;
equal(returnedWorld.open.home.scrap, 10, 'replaying an outing leave cannot return a box twice');
for (const sellAfterSave of [false, true]) {
  const initial = allFound();
  initial.open.home = {...newHome('Save point cargo'), builds: [
    {kind: 'tank', i: 15, j: 15, turn: 0, stage: 4, litres: 0, filled: 0},
  ]};
  const begun = settleOpenWorld({wasteland: {scrap: 500}}, initial);
  check(begun.ok, 'cargo outing starts with a saved profile');
  let keptProfile = begun.profile, atStart = initial;
  let savedAtStart = {ledger: keptProfile.story.ledger, open: savedOpenRecord(keptProfile)};
  let live = change(initial, [{type: 'scrap', by: -65}]);
  let part = {...tradePart.step({}, {world: live, view: leaveView, seconds: 1}, .1).state, loads: [
    {id: 'fuel', good: 'fuel', from: 'bought', paid: 25, riding: 'car', at: null},
    {id: 'parts', good: 'parts', from: 'wreck', riding: 'flatbed', at: null},
    {id: 'eggs', good: 'eggs', from: 'bought', paid: 24, eggs: 12, riding: 'flatbed', at: null},
    {id: 'water', good: 'water', from: 'bought', paid: 16, riding: 'flatbed', at: null},
  ]};
  const liveBefore = structuredClone(live), partBefore = structuredClone(part);
  const saveOptions = {pointId: 'glasshouse', daySeconds: 12, atStart, savedAtStart,
    flags: {enabled: id => id === 'save-points'}};
  const candidate = withReturnedTradeScrap(live, part);
  const refused = settleOpenSavePoint(keptProfile, candidate, {...saveOptions, daySeconds: -1});
  check(!refused.ok && refused.profile === keptProfile, 'refused cargo save leaves the saved profile alone');
  const checkpoint = settleOpenSavePoint(keptProfile, candidate, saveOptions);
  check(checkpoint.ok, 'save point accepts returned cargo on retry');
  equal(checkpoint.profile.wasteland.scrap, 460, 'save point returns only the paid fuel to the wallet');
  equal([checkpoint.savedAtStart.open.home.scrap, checkpoint.savedAtStart.open.home.eggs,
    checkpoint.savedAtStart.open.home.builds[0].litres], [10, 12, 80], 'save point keeps owned parts, eggs and water');
  equal(live, liveBefore, 'save point leaves the live world untouched');
  equal(part, partBefore, 'save point leaves live cargo aboard');
  keptProfile = JSON.parse(JSON.stringify(checkpoint.profile));
  atStart = checkpoint.atStart; savedAtStart = checkpoint.savedAtStart;
  equal(savedOpenRecord(keptProfile).home, checkpoint.savedAtStart.open.home, 'cargo save reload keeps home goods');
  const second = settleOpenSavePoint(keptProfile, withReturnedTradeScrap(live, part),
    {...saveOptions, daySeconds: 13, atStart, savedAtStart});
  check(second.ok, 'a second save point with the same cargo succeeds');
  equal(second.profile.wasteland.scrap, 460, 'a second save point cannot refund fuel twice');
  keptProfile = second.profile; atStart = second.atStart; savedAtStart = second.savedAtStart;
  let expectedWallet = 460;
  if (sellAfterSave) {
    const sold = tradeDeal(live, 'radio-hill', part.loads, 'car', 4, {weather: calm});
    check(!sold.reason, 'fuel can be sold after a save point');
    live = change(live, sold.effects); part = {...part, loads: sold.loads};
    expectedWallet = 435 + sold.price;
  }
  const exit = tradePart.step(part, {world: live, view: leaveView, seconds: 2, leave: {to: 'yard'}}, .1);
  for (const choice of exit.choices) live = applyEffects(live, choice).world;
  equal(exit.state.loads, [], 'real exit consumes the returned live cargo');
  live = withReturnedTradeScrap(live, exit.state);
  const finished = settleOpenWorld(keptProfile, live, {atStart, savedAtStart});
  check(finished.ok, 'exit settlement accepts the save-point baseline');
  equal(finished.profile.wasteland.scrap, expectedWallet, 'save point then exit accounts for each fuel drum once');
  const loadedHome = savedOpenRecord(JSON.parse(JSON.stringify(finished.profile))).home;
  equal([loadedHome.scrap, loadedHome.eggs, loadedHome.builds[0].litres], [10, 12, 80], 'save point then exit returns home goods exactly once');
  const retry = settleOpenWorld(keptProfile, live, {atStart, savedAtStart});
  equal(retry.profile, finished.profile, 'retrying exit against the same durable baseline produces the same save');
}
const brokenCrate = tradeDeal(allFound(), 'diner', [{...whole[0], eggs: 6}], 'car', 1, {weather: calm});
equal(brokenCrate.price, 15, 'a half crate pays half of this board\'s thirty');
equal(dealLine(TRADE_PLACES[0], brokenCrate), 'Dot: That is 15 scrap for the 6 whole eggs.', 'the partial-crate line explains the amount actually paid');
equal(dealLine(TRADE_PLACES[0], delivered), 'Dot: That is 36 scrap, as I promised.', 'a kept errand quotes the promise instead of a board that has changed');
// No existing assertion changed: new checks extend the original RADIO-GOODS suite.
}
console.log(`radio trade: ${checks} checks passed`);
