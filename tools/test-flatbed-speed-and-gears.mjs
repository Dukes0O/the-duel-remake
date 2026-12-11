// FLATBED-SPEED-AND-GEARS: Tin Town's flatbed tops out at 110 km/h on five gears, Odessa fits one more gear at a time up to
// nine (150 km/h), each fitted gear is a ledger mark paid for in scrap at her rate, and Day 4's girders slide off a hard
// landing or a hard corner while they are not tied down (docs/board/cards/FLATBED-SPEED-AND-GEARS.md, "Claude answers").
import assert from 'node:assert/strict';
import test from 'node:test';
import {Duel} from '../src/game.js';
import {createTown} from '../src/town/town-state.js';
import {createTownWorld} from '../src/town/town-world.js';
import {setScablandsTownLayout, clearScablandsTownLayout} from '../src/world/scablands-ground.js';
import {arenaFloorSpeed} from '../src/arena/venues.js';
import {SCABLANDS_LAYOUT} from '../src/world/scablands.js';
import {cleanupWorldJobLoan} from '../src/arena/modes/world-job.js';
import {FLATBED_GEAR_MARK, fitWorkVehicleGears, flatbedGearsFromMarks, startWorkVehicle, workVehicleDefinition,
  workVehicleTopKmh} from '../src/vehicles/work-vehicles.js';
import {FLATBED_GEAR_PRICES, GEAR_WORDS, nextFlatbedGear} from '../src/world/open/flatbed-gear-rule.js';
import {servicePrice} from '../src/world/open/service-rule.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {pointInBuilding} from '../src/world/open/building-rule.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {forgePosts} from '../src/world/open/content/people-forge.js';
import {buildingsPart} from '../src/world/open/parts/buildings.js';
import {forgeLine} from '../src/world/open/content/talk-forge.js';
import {day4GirdersStep, day4HaulLine, GIRDER_CORNER_TEXT, GIRDER_LANDING_TEXT, GIRDERS_TIED_TEXT, LOOSE_GIRDERS,
  stepDay4Girders} from '../src/world/jobs/day-4-outing.js';

const KMH_PER_MPH = 1.609344, dt = 1 / 120;
const kmh = mph => mph * KMH_PER_MPH;
const near = (actual, expected, within, message) =>
  assert(Math.abs(actual - expected) <= within, `${message}: ${actual.toFixed(2)}, expected ${expected} within ${within}`);

test('the flatbed starts with five gears and 110 km/h, and each fitted gear adds one more and 10 km/h, up to nine', () => {
  const flatbed = workVehicleDefinition('flatbed');
  assert.deepEqual({...flatbed.gearbox}, {firstKmh: 24, gears: 5, mostGears: 9, perGearKmh: 10});
  for (const [gears, top] of [[5, 110], [6, 120], [7, 130], [8, 140], [9, 150]]) {
    const truck = startWorkVehicle('flatbed', {enabled: true, gears});
    assert.equal(truck.gears, gears);
    assert.equal(truck.car.gears.length, gears, gears + ' gears in the box');
    assert.equal(workVehicleTopKmh(flatbed, gears), top);
    near(kmh(truck.car.gears.at(-1)), top, .01, `top gear with ${gears} gears`);
    near(kmh(truck.car.gears[0]), 24, .01, `first gear with ${gears} gears`);
    // The land holds a fast car under its own top speed; the flatbed's top is set so that the land's speed is the gear's.
    near(kmh(arenaFloorSpeed(SCABLANDS_LAYOUT, truck.car.topSpeed)), top, .01, `the Scablands speed with ${gears} gears`);
    for (let i = 1; i < gears; i++) {
      const share = truck.car.gears[i - 1] / truck.car.gears[i];
      assert(share > .6, `gear ${i} is ${share.toFixed(3)} of gear ${i + 1}: the automatic box would hunt below 0.573`);
    }
  }
  // Out of range asks are held to the box: never fewer than five, never more than nine.
  assert.equal(startWorkVehicle('flatbed', {enabled: true, gears: 12}).car.gears.length, 9);
  assert.equal(startWorkVehicle('flatbed', {enabled: true, gears: 2}).car.gears.length, 5);
  assert.equal(startWorkVehicle('flatbed', {enabled: true}).car.gears.length, 5);
  // A full bed still tops out 12% lower, with every gear.
  const full = startWorkVehicle({id: 'flatbed', loadKg: 9000}, {enabled: true, gears: 9});
  near(kmh(full.car.gears.at(-1)), 150 * .88, .01, 'a full bed with nine gears');
  // Fitting a gear keeps the load on the bed.
  const fitted = fitWorkVehicleGears(startWorkVehicle({id: 'flatbed', loadKg: 360}, {enabled: true}), 7);
  assert.equal(fitted.loadKg, 360);
  assert.equal(fitted.car.gears.length, 7);
});

test('the other trucks keep their own speed and five evenly spread gears', () => {
  for (const id of ['supply-truck', 'water-tanker', 'fire-truck', 'tow-rig']) {
    const truck = startWorkVehicle(id, {enabled: true, gears: 9});
    const top = truck.car.topSpeed;
    assert.equal(truck.gears, undefined, id + ' has no gearbox row');
    assert.deepEqual(truck.car.gears, [.22, .4, .6, .8, 1].map(share => share * top), id);
    assert.equal(fitWorkVehicleGears(truck, 9), truck, id + ' is not refitted');
  }
  near(kmh(startWorkVehicle({id: 'supply-truck', loadKg: 0}, {enabled: true}).car.topSpeed), 80, .01, 'the supply truck, empty');
});

test('the gears come from the ledger marks, counted upward from the sixth without a gap', () => {
  assert.equal(flatbedGearsFromMarks(undefined), 5);
  assert.equal(flatbedGearsFromMarks([]), 5);
  assert.equal(flatbedGearsFromMarks(['flatbed-gear-6']), 6);
  assert.equal(flatbedGearsFromMarks(['flatbed-gear-7']), 5, 'a seventh gear without a sixth is not a box anyone fitted');
  assert.equal(flatbedGearsFromMarks(['flatbed-gear-6', 'flatbed-gear-7', 'flatbed-gear-8']), 8);
  assert.equal(flatbedGearsFromMarks([6, 7, 8, 9, 10].map(FLATBED_GEAR_MARK)), 9, 'a tenth is never counted');
  assert.equal(FLATBED_GEAR_MARK(6), 'flatbed-gear-6');
});

test('a gear costs its own price at Odessa\'s rate by Tin Town\'s word', () => {
  assert.deepEqual({...FLATBED_GEAR_PRICES}, {6: 150, 7: 250, 8: 400, 9: 600});
  assert.deepEqual(['Wary', 'Strangers', 'Friendly', 'Sworn', 'Cold'].map(word => servicePrice('gears', word, {nextGear: 6})),
    [188, 150, 113, 75, null]);
  assert.equal(servicePrice('gears', 'Strangers', {nextGear: 9, armour: 10, maxArmour: 100}), 600);
  const flatbed = {car: {workVehicle: 'flatbed'}};
  assert.equal(nextFlatbedGear({ledger: {marks: []}}, flatbed), 6);
  assert.equal(nextFlatbedGear({ledger: {marks: ['flatbed-gear-6']}}, flatbed), 7);
  assert.equal(nextFlatbedGear({ledger: {marks: [6, 7, 8, 9].map(FLATBED_GEAR_MARK)}}, flatbed), null);
  assert.equal(nextFlatbedGear({ledger: {marks: []}}, {car: {workVehicle: null}}), null);
  assert.equal(nextFlatbedGear({ledger: {marks: []}}, {car: {workVehicle: 'supply-truck'}}), null);
});

const forge = BUILDINGS.find(row => row.id === 'forge-shed');
const posts = forgePosts('day', () => 0);
const flatbedCar = {armour: 100, maxArmour: 100, workVehicle: 'flatbed'};
const withScrap = (world, scrap) => applyEffects(world, {id: 'test/scrap', effects: [{type: 'scrap', by: scrap - world.scrap}]}).world;
const atForge = (world, car = flatbedCar) => {
  let land = beginOpenLand({open: {world}, steps: [{kind: 'roam'}]});
  const view = {serviceSheds: true, onFoot: true, player: {position: pointInBuilding(forge)}, people: posts, car,
    carPosition: pointInBuilding(forge, forge.carBay.at)};
  const step = (input = {}) => {
    const out = stepOpenLand(land, {...view, ...input}, 1 / 60, [buildingsPart]);
    land = out.open;
    return out;
  };
  const reply = (id, yes = true) => step({jobEvents: [{type: 'talkChoice', id: id + (yes ? '/yes' : '/no')}]});
  return {step, reply, get world() { return land.world; }};
};
const said = out => out.requests.filter(r => r.type === 'talk').flatMap(r => r.scene.lines.map(line => line.words)).join(' ');

test('with the flatbed in her bay, Odessa offers the next gear, fits it once it is paid for, and marks it', () => {
  const shop = atForge(withScrap(sampleWorld('first-night'), 1500));
  let offer = shop.step({interact: true});
  const first = offer.open.parts.buildings.offer;
  assert.equal(first.gear, 6);
  assert.equal(first.price, 150);
  assert.match(said(offer), /sixth gear .*150 scrap/);
  assert.deepEqual(offer.requests.at(-1).scene.choices.map(choice => choice.words), ['Yes, please fit the gear.', forgeLine('odessa', 'no').words]);
  // No, thank you: nothing is spent and nothing is fitted.
  shop.reply(first.id, false);
  assert.equal(shop.world.scrap, 1500);
  assert(!shop.world.ledger.marks.includes('flatbed-gear-6'));
  let spent = 0;
  for (const gear of [6, 7, 8, 9]) {
    offer = shop.step({interact: true});
    const sale = offer.open.parts.buildings.offer;
    assert.equal(sale.gear, gear);
    assert.match(said(offer), new RegExp(`${GEAR_WORDS[gear]} gear`));
    shop.reply(sale.id);
    spent += FLATBED_GEAR_PRICES[gear];
    assert.equal(shop.world.scrap, 1500 - spent);
    const fitted = shop.step();
    const asks = fitted.requests.filter(r => r.type === 'flatbedGears' || r.type === 'shedCue');
    assert.deepEqual(fitted.requests.find(r => r.type === 'flatbedGears'), {type: 'flatbedGears', gears: gear});
    assert(asks.some(r => r.cue === 'repair.start') && asks.some(r => r.cue === 'repair.complete'), 'the repair cues play');
    assert.match(said(fitted), new RegExp(`That's the ${GEAR_WORDS[gear]} gear in`));
    assert(shop.world.ledger.marks.includes(FLATBED_GEAR_MARK(gear)));
    assert(!fitted.requests.some(r => r.type === 'repair'), 'a gear is not a repair');
  }
  assert.equal(spent, 1400);
  assert.equal(flatbedGearsFromMarks(shop.world.ledger.marks), 9);
  // A full box: no more gears, and Odessa says there is nothing to mend.
  const full = shop.step({interact: true});
  assert.equal(full.open.parts.buildings.offer?.gear, undefined);
  assert.equal(shop.world.scrap, 100);
});

test('short of scrap, nothing is spent and no gear is marked; a dented flatbed is mended first', () => {
  const poor = atForge(withScrap(sampleWorld('first-night'), 100));
  const offer = poor.step({interact: true}).open.parts.buildings.offer;
  assert.equal(offer.gear, 6);
  const refused = poor.reply(offer.id);
  assert.match(said(refused), /50 scrap short, and I don't fit half a gear/);
  assert.equal(poor.world.scrap, 100);
  poor.step();
  assert(!poor.world.ledger.marks.includes('flatbed-gear-6'));
  const dented = atForge(withScrap(sampleWorld('first-night'), 500), {...flatbedCar, armour: 60});
  const mend = dented.step({interact: true}).open.parts.buildings.offer;
  assert.equal(mend.service, 'repair');
  assert.equal(mend.gear, undefined);
  // A garage car in the bay is offered a repair, never a gear.
  const garage = atForge(withScrap(sampleWorld('first-night'), 500), {armour: 60, maxArmour: 100, workVehicle: null});
  assert.equal(garage.step({interact: true}).open.parts.buildings.offer.service, 'repair');
  const sworn = applyEffects(withScrap(sampleWorld('first-night'), 500),
    {id: 'test/sworn', effects: [{type: 'word', person: 'tin-town', set: 'Sworn'}]}).world;
  assert.equal(atForge(sworn).step({interact: true}).open.parts.buildings.offer.price, 75);
});

const layout = createTownWorld(createTown(1405, 'Vehicle test town'));
function drive(job) {
  const duel = new Duel({seed: 1989, featureFlags: {'wasteland-town': true}});
  duel.state.wastelandGateDiscovered = true;
  setScablandsTownLayout(layout);
  assert.equal(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job',
    job: {id: 'town-drive', kind: 'town-drive', steps: [], seed: 1989, layout, vehicle: {id: 'flatbed'}, ...job}}), true);
  while (duel.state.status === 'countdown') duel.step(dt);
  // The town's test ground is not the open land: drive on even road, held to the Scablands speed.
  const surface = duel._drivingSurface.bind(duel);
  duel._drivingSurface = (...args) => ({...surface(...args), traction: .95, roughness: .05,
    speedLimit: Math.min(duel.car.topSpeed, arenaFloorSpeed(SCABLANDS_LAYOUT, duel.car.topSpeed))});
  return duel;
}
const finish = duel => { cleanupWorldJobLoan(duel); clearScablandsTownLayout(); };
function pull(duel, seconds) {
  duel.setInput({throttle: 1, brake: 0, steer: 0, boost: false});
  const gearsHeard = new Set(), top = duel.car.gears.at(-1);
  let t = 0, best = 0, toNinetyFive = null;
  while (t < seconds) {
    duel.step(dt);
    t += dt;
    best = Math.max(best, duel.state.speedMph);
    gearsHeard.add(duel.state.gear);
    if (toNinetyFive === null && duel.state.speedMph >= .95 * top) toNinetyFive = t;
  }
  return {best, toNinetyFive, gearsHeard};
}

test('a job starts the flatbed with the saved gears, and it reaches its top on the road in good time', () => {
  for (const [gears, topKmh, within] of [[undefined, 110, 20], [9, 150, 35]]) {
    const duel = drive(gears ? {flatbedGears: gears} : {});
    try {
      assert.equal(duel.car.gears.length, gears ?? 5);
      const {best, toNinetyFive, gearsHeard} = pull(duel, within + 5);
      assert(toNinetyFive !== null && toNinetyFive < within,
        `with ${gears ?? 5} gears, 95% of ${topKmh} km/h took ${toNinetyFive?.toFixed(1)} s (under ${within} s)`);
      near(kmh(best), topKmh, 2, `the best speed with ${gears ?? 5} gears`);
      assert.equal(gearsHeard.size, gears ?? 5, 'the automatic box goes through every gear, one at a time');
    } finally { finish(duel); }
  }
});

test('a gear Odessa fits mid-drive goes on the running truck', () => {
  const duel = drive({});
  try {
    const job = duel.state.arena.worldJob;
    job.vehicle = fitWorkVehicleGears(job.vehicle, 6);
    assert.equal(duel.car.gears.length, 6);
    near(kmh(duel.car.gears.at(-1)), 120, .01, 'the sixth gear\'s top');
  } finally { finish(duel); }
});

// Day 4's girders: loaded at the pile, then tied by standing still, or driven off loose.
const step = day4GirdersStep();
const away = step.path[Math.floor(step.path.length / 2)].position;
function loadedAtPile() {
  let result = {state: {}};
  for (let i = 0; i < 4; i++) result = stepDay4Girders(step, result.state, {carPosition: step.pile.position, speedKmh: 0}, 3.01);
  assert.equal(result.state.loaded, 4);
  assert.equal(result.state.tied, false);
  return result;
}
const moving = (extra = {}) => ({carPosition: away, speedKmh: 60, safeKmh: 90, roughness: 0, hitKmh: 0, ...extra});
function run(state, view, seconds, tick = 1 / 60) {
  const events = [];
  for (let t = 0; t < seconds - 1e-9; t += tick) {
    const result = stepDay4Girders(step, state, view, tick);
    state = result.state;
    events.push(...result.events);
  }
  return {state, events};
}
const dropTexts = events => events.filter(event => event.type === 'day4GirderDropped').map(event => event.text);

test('standing still three seconds after the last girder ties them down, and the screen says so', () => {
  let {state} = loadedAtPile();
  assert.match(day4HaulLine(step, state), /not tied down, so take the corners gently/);
  let out = run(state, {carPosition: step.pile.position, speedKmh: 0}, 1);
  assert.equal(out.state.tied, false);
  assert.match(day4HaulLine(step, out.state), /Hold still for a moment longer while you tie the girders down/);
  out = run(out.state, {carPosition: step.pile.position, speedKmh: 0}, LOOSE_GIRDERS.tieSeconds - 1 + .05);
  assert.equal(out.state.tied, true);
  assert.deepEqual(out.events.filter(e => e.type === 'day4GirdersTied'),
    [{type: 'day4GirdersTied', cue: 'world.bellows.load', text: GIRDERS_TIED_TEXT}]);
  assert.match(day4HaulLine(step, out.state), /Take all four girders to the forge\. Drive slowly over rough ground\./);
  // Tied, no landing and no corner slides a girder off.
  const rough = run(out.state, moving({landedDrop: 4, cornerG: 5}), 6);
  assert.equal(rough.state.loaded, 4);
  assert.deepEqual(dropTexts(rough.events), []);
});

test('untied, a hard landing bounces one girder off, and never two within two seconds', () => {
  let {state} = loadedAtPile();
  const soft = run(state, moving({landedDrop: LOOSE_GIRDERS.landingDropM}), .1);
  assert.equal(soft.state.loaded, 4, 'a landing from one metre or less keeps them on');
  let out = run(state, moving({landedDrop: 1.6}), 1 / 60);
  assert.equal(out.state.loaded, 3);
  assert.deepEqual(dropTexts(out.events), [GIRDER_LANDING_TEXT]);
  assert.equal(out.state.dropped.length, 1);
  out = run(out.state, moving({landedDrop: 3}), 1.9);
  assert.equal(out.state.loaded, 3, 'the next landing inside two seconds keeps the rest on');
  out = run(out.state, moving({landedDrop: 3}), .2);
  assert.equal(out.state.loaded, 2, 'a landing after two seconds bounces the next one');
  // The slid girders lie where they fell, and stopping beside each for three seconds puts it back on.
  out = run(out.state, {carPosition: away, speedKmh: 0}, 6.1, .05);
  assert.equal(out.state.loaded, 4);
  assert.equal(out.state.dropped.length, 0);
  assert.equal(out.state.tied, false, 'a girder put back on goes on loose');
});

test('untied, a hard corner held slides one girder off, once in each corner; Easy needs a harder one', () => {
  let {state} = loadedAtPile();
  const pull = LOOSE_GIRDERS.cornerG;
  // Short of the hold, or below the pull, or below 40 km/h: nothing moves.
  assert.equal(run(state, moving({cornerG: pull.medium + .2, difficulty: 'medium'}), LOOSE_GIRDERS.cornerSeconds - .05).state.loaded, 4);
  assert.equal(run(state, moving({cornerG: pull.medium - .05, difficulty: 'medium'}), 5).state.loaded, 4);
  assert.equal(run(state, moving({cornerG: 4, speedKmh: 35, difficulty: 'medium'}), 5).state.loaded, 4);
  const corner = run(state, moving({cornerG: pull.medium + .2, difficulty: 'medium'}), 8);
  assert.equal(corner.state.loaded, 3, 'one long corner slides one girder, not the bed');
  assert.deepEqual(dropTexts(corner.events), [GIRDER_CORNER_TEXT]);
  const straight = run(corner.state, moving({cornerG: 0, difficulty: 'medium'}), .5);
  const next = run(straight.state, moving({cornerG: pull.medium + .2, difficulty: 'medium'}), 1);
  assert.equal(next.state.loaded, 2, 'the next hard corner slides the next one');
  assert.equal(run(state, moving({cornerG: pull.medium + .2, difficulty: 'easy'}), 5).state.loaded, 4);
  assert.equal(run(state, moving({cornerG: pull.hard + .1, difficulty: 'hard'}), 1).state.loaded, 3);
  assert(pull.easy > pull.medium && pull.medium > pull.hard);
});

test('the sentences said for a loose load are full sentences', () => {
  for (const text of [GIRDERS_TIED_TEXT, GIRDER_CORNER_TEXT, GIRDER_LANDING_TEXT]) {
    assert.match(text, /^[A-Z].*\.$/);
    assert(!text.includes('—'), 'no long dashes');
  }
});
