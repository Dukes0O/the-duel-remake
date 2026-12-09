// RADIO-GOODS: the radio's loads (docs/board/cards/RADIO-GOODS.md). Checks the goods' numbers, each vehicle's room,
// packing that only holds eggs and litres back, the shed and tank taps, a hard landing cracking a quarter of a crate,
// the splash on the windscreen, water's pull, a drum going up without hurting anybody, a box of parts drawing the
// Road Rats and no other group, the boxes off a won fight, the sounds, the switch, and the game itself end to end.
// Storage is memory only; no real save is read or written.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TRADE, TRADE_CUES, TRADE_GOODS, TRADE_ROOM, TRADE_WORDS} from '../src/world/open/content/trade-goods.js';
import {applyTap, besideVehicle, crackEggs, cracksEggs, drumShove, drumsHit, freeEggs, freeLitres, hasRoom, nextMode,
  partsAboard, ridingIn, splashes, tapAction, timberEggs, tradeLoadKg, tradePull, wreckBoxes} from '../src/world/open/trade-rule.js';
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
import {eggSplashFrame, bedSlot, carBack, CAR_BACK, createRidingLoads, createTradeLoadsView, createWindscreenSplash}
  from '../src/world/open/looks/trade-loads-look.js';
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
const frame = eggSplashFrame({left: 3, seconds: 4, seed: 99});
check(frame.blobs.length === 7 && frame.blobs.every(blob => blob.x > 0 && blob.x < 1 && blob.y > 0 && blob.y < 1), 'the yolks land on the glass');
check(frame.smear > 0 && frame.wipers.length === 2, 'the wipers are sweeping and smearing');
equal(eggSplashFrame({left: 0, seconds: 4, seed: 99}), null, 'the splash is gone at the end');
equal(eggSplashFrame({left: 4, seconds: 4, seed: 99}).smear, 0, 'the wipers start after the splash');
check(eggSplashFrame({left: .3, seconds: 4, seed: 99}).fade < 1, 'it fades as it ends');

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
for (let n = 0; n < 4 * 60 + 2; n++) tick(viewAt({x: 300, z: 300}));
equal(land.parts.trade.splash, null, 'the wipers clear it in four seconds');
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
  check(riding.group.parent === car && riding.group.children.length === 1, 'the crate of eggs rides on the car\'s model');
  check(Math.abs(riding.group.children[0].position.z - spot.z) < 1e-6 && Math.abs(riding.group.children[0].position.y - spot.y) < 1e-6, 'at its back');
  check(onGround.group.children.length === 1 && onGround.group.children[0].name === 'trade-box-of-parts', 'the box lies on the ground');
  riding.update(car, {...part, loads: [{...part.loads[0], eggs: 9, stained: 1}]});
  const stains = riding.group.children[0]?.children.filter(mesh => mesh.material?.color?.getHex() === 0xe0a21c) ?? [];
  check(riding.group.children.length === 1 && stains.length === 2 && stains.some(mesh => mesh.position.z < -.265) && stains.some(mesh => mesh.position.z > .265),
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
  check(riding.group.parent === truck && riding.group.children.length === 10, 'the flatbed\'s ten loads stand on the drawn truck');
  check(riding.group.children.every(model => deckBox.containsPoint(model.position.clone().setY(1.5)) && model.position.y === 1.2),
    'each on the deck\'s floor, inside the deck');
  riding.update(car, part);
  check(riding.group.parent === car && riding.group.children.length === 1, 'back in the car, the crate rides on the car again');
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
  const crateAt = later.group.children[0]?.position;
  check(later.group.parent === second && later.group.children.length === 1 && Math.abs(crateAt.y - spot.y) < 1e-6 && Math.abs(crateAt.z - spot.z) < 1e-6,
    'the crate stands on the body\'s own back deck, measured before the bed\'s crates or the pot could count');
  later.dispose();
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

console.log(`radio trade: ${checks} checks passed`);
