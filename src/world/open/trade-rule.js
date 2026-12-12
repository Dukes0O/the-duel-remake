// RADIO-GOODS: what the radio's loads do (docs/board/cards/RADIO-GOODS.md, "Design"). Plain functions of plain data:
// nothing here reads a clock, a key or the screen, and nothing changes the world or Home Ground's record. The part
// (parts/trade.js) keeps the loads in its own state, which is never saved.
//
// A LOAD is {id, good, from, riding, at, eggs, stained}:
//   good     a key of TRADE_GOODS: 'eggs', 'water', 'fuel' or 'parts'
//   from     'store' (eggs packed from Home Ground's store), 'tank' (cans filled from a tank), 'wreck' (a box off a
//            wrecked buggy), or 'given' (a drum, once RADIO-WANTS sells one)
//   riding   'car' or 'flatbed' while it rides, or null while it lies on the ground at `at` {x, z, yaw}
//   eggs     the eggs left whole in a crate of eggs; a crack takes a quarter of the crate's twelve
//   stained  how many cracks have stained the crate's side
import {TRADE, TRADE_GOODS, TRADE_ROOM} from './content/trade-goods.js';
import {HOME_TANK} from './content/home-ground.js';
import {goodwillEffects} from './goodwill-rule.js';
import {visitNeed} from './site-rule.js';
import {landSite} from './content/sites.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {buildingDoor, buildInLand} from './home-rule.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export const roomOf = vehicle => TRADE_ROOM[vehicle] ?? 0;
export const ridingIn = (loads, vehicle) => vehicle ? loads.filter(load => load.riding === vehicle) : [];
export const lying = loads => loads.filter(load => load.riding === null);
export const hasRoom = (loads, vehicle) => ridingIn(loads, vehicle).length < roomOf(vehicle);

// The weight the loads put on a vehicle, in kilograms.
export const tradeLoadKg = (loads, vehicle) => ridingIn(loads, vehicle).reduce((sum, load) => sum + TRADE_GOODS[load.good].kg, 0);

// The car's pull off the line while cans of water ride in it: a share of its own, or 1.
export const tradePull = (loads, vehicle) =>
  vehicle === 'car' && ridingIn(loads, 'car').some(load => load.good === 'water') ? TRADE.waterPull : 1;

// Whether a box of parts rides in the vehicle being driven: the Road Rats smell it (checkpoint-rule.js, arrivalChance).
export const partsAboard = (loads, vehicle) => ridingIn(loads, vehicle).some(load => load.good === 'parts');

// Yolk on the vehicle after a big jump: the first burst's seed (so earlier marks stay where they landed) and a count of
// bursts, up to TRADE.yolkBursts. It stays until a wash: water at least TRADE.washDepth deep under the vehicle.
export const landYolk = (yolk, seed, vehicle) =>
  ({seed: yolk?.seed ?? seed, bursts: Math.min(TRADE.yolkBursts, (yolk?.bursts ?? 0) + 1), vehicle: yolk?.vehicle ?? vehicle});
export const washesOff = (yolk, waterDepth) => !!yolk && Number.isFinite(waterDepth) && waterDepth >= TRADE.washDepth;

// The eggs the Timber Road has packed from the store and not yet spent, from Home Ground's own state: the run's cargo
// and the load being packed for Wren. A timber crate traded at the Sawpit carries its food as its tender until home, so
// the tender counts. Wren's crates once she has gone are not counted: sending her spends their food from the store.
export function timberEggs(homeState) {
  const crates = [...(homeState?.timberRun?.cargo ?? []), ...(homeState?.apprenticeLoad?.cargo ?? [])];
  return crates.map(row => row.tender ?? row).filter(row => row?.store === 'eggs')
    .reduce((sum, row) => sum + (row.count ?? 0), 0);
}

// What the store and the tank can spare. Nothing is taken from either: a packed crate or a filled can only holds back
// its share while it is out, so at the outing's end every egg and litre is where it was.
export function freeEggs(home, loads, timber = 0) {
  const out = loads.filter(load => load.good === 'eggs' && load.from === 'store').length * TRADE_GOODS.eggs.eggs;
  return Math.max(0, (home?.eggs ?? 0) - (home?.darkEggs ?? 0) - timber - out);
}
export function freeLitres(tank, loads) {
  const out = loads.filter(load => load.good === 'water' && load.from === 'tank').length * TRADE_GOODS.water.litres;
  return Math.max(0, (tank?.litres ?? 0) - out);
}

// The finished shed whose door is within reach of `at`, and the finished tank within its own reach.
export function shedNear(home, at) {
  if (!home || !at) return null;
  return home.builds.find(row => row.kind === 'shed' && row.stage === 4 && distance(at, buildingDoor(row)) <= TRADE.shedReach) ?? null;
}
export function tankNear(home, at) {
  if (!home || !at) return null;
  return home.builds.find(row => row.kind === 'tank' && row.stage === 4 && distance(at, buildInLand(row)) <= HOME_TANK.reach) ?? null;
}

// The nearest load lying within reach of the vehicle.
export function loadNear(loads, at, reach = TRADE.pickReach) {
  if (!at) return null;
  let best = null, bestFar = Infinity;
  for (const load of lying(loads)) {
    const far = distance(load.at, at);
    if (far <= reach && far < bestFar) { best = load; bestFar = far; }
  }
  return best;
}

// What one short tap does, from the driver's seat of `vehicle` at `at`: the first of these that applies.
//   1. a load lying within reach goes in, if there is room ('take'; 'full' when there is none);
//   2. at a finished shed, crates of eggs are packed from the store until the vehicle is full or the store has no
//      twelve to spare, and then put back one a tap until none from the store rides ('pack', 'back'); the same at a
//      finished tank with four cans from its litres ('fill', 'back');
//   3. otherwise the last load in is set down beside the vehicle ('setDown').
// `mode` is the part's memory of which way the shed or tank is going ('pack' or 'back'). Returns null when the tap has
// nothing to do here.
export function tapAction({loads, vehicle, at, home, timber = 0, mode = 'pack'}) {
  if (!roomOf(vehicle) || !at) return null;
  const near = loadNear(loads, at);
  if (near) return hasRoom(loads, vehicle) ? {kind: 'take', load: near} : {kind: 'full', load: near};
  const room = hasRoom(loads, vehicle);
  const shed = shedNear(home, at), tank = shed ? null : tankNear(home, at);
  if (shed || tank) {
    const good = shed ? 'eggs' : 'water', from = shed ? 'store' : 'tank';
    const spare = shed ? freeEggs(home, loads, timber) >= TRADE_GOODS.eggs.eggs : freeLitres(tank, loads) >= TRADE_GOODS.water.litres;
    const back = ridingIn(loads, vehicle).findLast(load => load.good === good && load.from === from) ?? null;
    const canPack = room && spare;
    const packing = mode === 'back' ? !back && canPack : canPack || !back;
    if (packing && canPack) return {kind: shed ? 'pack' : 'fill', good, from, place: shed ?? tank};
    if (back) return {kind: 'back', load: back, place: shed ?? tank};
    if (!spare) return {kind: shed ? 'noEggs' : 'noWater', place: shed ?? tank};
  }
  const last = ridingIn(loads, vehicle).at(-1);
  return last ? {kind: 'setDown', load: last} : null;
}

// Which way the shed or tank goes after an action: packing until it cannot, then back until none rides.
export function nextMode(action, loadsAfter, vehicle, home, timber = 0) {
  if (!action || !['pack', 'fill', 'back'].includes(action.kind)) return 'pack';
  const good = action.kind === 'back' ? action.load.good : action.good;
  const from = good === 'eggs' ? 'store' : 'tank';
  if (action.kind === 'back') return ridingIn(loadsAfter, vehicle).some(load => load.good === good && load.from === from) ? 'back' : 'pack';
  const spare = good === 'eggs' ? freeEggs(home, loadsAfter, timber) >= TRADE_GOODS.eggs.eggs
    : freeLitres(action.place, loadsAfter) >= TRADE_GOODS.water.litres;
  return hasRoom(loadsAfter, vehicle) && spare ? 'pack' : 'back';
}

// Where a load set down beside a vehicle at `at` facing `heading` lies: to the vehicle's right, spaced along it so that
// several set down in one place do not stand inside each other.
export function besideVehicle(at, heading, index = 0) {
  const right = {x: Math.cos(heading), z: -Math.sin(heading)}, ahead = {x: Math.sin(heading), z: Math.cos(heading)};
  const along = ((index % 5) - 2) * 1.1, out = TRADE.setDownSide + Math.floor(index / 5) * 1.1;
  return {x: at.x + right.x * out + ahead.x * along, z: at.z + right.z * out + ahead.z * along, yaw: heading};
}

// Carry out a tap's action on the loads. `serial` numbers new loads. Returns {loads, serial}.
export function applyTap(loads, action, {vehicle, at, heading, serial = 0}) {
  if (!action) return {loads, serial};
  if (action.kind === 'take') return {loads: [...loads.filter(load => load !== action.load), {...action.load, owned: true, riding: vehicle, at: null}], serial};
  if (action.kind === 'pack' || action.kind === 'fill') {
    const good = TRADE_GOODS[action.good];
    const source = action.place && [action.place.kind, action.place.i, action.place.j].join('/');
    const load = {id: 'load-' + (serial + 1), good: action.good, from: action.from, source, riding: vehicle, at: null,
      ...(action.good === 'eggs' ? {eggs: good.eggs, stained: 0} : {})};
    return {loads: [...loads, load], serial: serial + 1};
  }
  if (action.kind === 'back') return {loads: loads.filter(load => load !== action.load), serial};
  if (action.kind === 'setDown') {
    const index = lying(loads).filter(load => distance(load.at, at) <= TRADE.pickReach + TRADE.setDownSide + 6).length;
    return {loads: [...loads.filter(load => load !== action.load), {...action.load, riding: null, at: besideVehicle(at, heading, index)}], serial};
  }
  return {loads, serial};
}

// Whether this step's landing or knock cracks eggs: a landing from more than a metre (the land's own free drop) or a
// knock above 25 km/h.
export const cracksEggs = ({landedDrop = 0, hitKmh = 0}) => landedDrop > TRADE.crackDrop || hitKmh > TRADE.crackKmh;

// Crack a quarter of every crate of eggs riding in the vehicle, once. Returns {loads, cracked}: the eggs lost.
export function crackEggs(loads, vehicle) {
  const lost = Math.round(TRADE_GOODS.eggs.eggs * TRADE.crackShare);
  let cracked = 0;
  const next = loads.map(load => {
    if (load.riding !== vehicle || load.good !== 'eggs' || !(load.eggs > 0)) return load;
    const eggs = Math.max(0, load.eggs - lost);
    cracked += load.eggs - eggs;
    return {...load, eggs, stained: (load.stained ?? 0) + 1};
  });
  return {loads: cracked ? next : loads, cracked};
}

// Whether a big jump splashes the windscreen: a landing from more than three metres with whole eggs riding.
export const splashes = (loads, vehicle, landedDrop) =>
  landedDrop > TRADE.splashDrop && ridingIn(loads, vehicle).some(load => load.good === 'eggs' && load.eggs > 0);

// The drums a fire or a blast sets off: one riding in a burning vehicle, or riding or lying within reach of a blast.
// `blasts` are [{x, z}] new this step.
export function drumsHit(loads, {vehicle, at, burning = false, blasts = []}) {
  return loads.filter(load => {
    if (load.good !== 'fuel') return false;
    if (load.riding !== null && load.riding !== vehicle) return false;
    const where = load.riding ? at : load.at;
    if (!where) return false;
    return load.riding && burning || blasts.some(blast => distance(blast, where) <= TRADE.blastReach);
  });
}

// The shove a drum going up gives the car: sideways, away from the blast when there is one, else to the right.
export function drumShove(at, heading, blast) {
  const right = {x: Math.cos(heading), z: -Math.sin(heading)};
  const side = blast ? Math.sign((at.x - blast.x) * right.x + (at.z - blast.z) * right.z) || 1 : 1;
  return {x: right.x * side, z: right.z * side, metresPerSecond: TRADE.shoveMps};
}

// The boxes of parts a won checkpoint fight leaves: one beside each wrecked buggy the road still shows.
export function wreckBoxes(cars, fightId, serial = 0) {
  const wrecks = (cars ?? []).filter(car => car.wrecked && Number.isFinite(car.x) && Number.isFinite(car.z));
  return wrecks.map((car, index) => {
    const heading = Number.isFinite(car.heading) ? car.heading : 0;
    const right = {x: Math.cos(heading), z: -Math.sin(heading)};
    return {id: 'load-' + (serial + index + 1), good: 'parts', from: 'wreck', riding: null, fight: fightId,
      at: {x: car.x + right.x * TRADE.wreckSide, z: car.z + right.z * TRADE.wreckSide, yaw: heading + .6}};
  });
}
import {namedThrow} from '../../story/ledger.js';
import {isTrue} from './facts.js';
import {wordOf, stageOf} from './open-record.js';
import {SET_PRICES, TRADE_PLACES, TRADE_STORY, tradePlace, tradePosition} from './content/trade-places.js';

export const priceAtStep = (good, step) => Math.round(SET_PRICES[good] * (1 + Math.max(-2, Math.min(2, step)) / 4));
export {emptyTrade, readableTrade, tradeRecordAfter} from './open-record.js';
export function tradeOutingId(world) {
  const night = world.ledger.night;
  const prefixes = [`trade/outing/${night}/`, `trade/return/${night}/`];
  let latest = 0;
  const read = id => {
    if (typeof id !== 'string') return;
    const prefix = prefixes.find(prefix => id.startsWith(prefix));
    if (!prefix) return;
    const count = Number(id.slice(prefix.length).split('/')[0]);
    if (Number.isSafeInteger(count) && count >= 0) latest = Math.max(latest, count);
  };
  for (const row of world.ledger.history) read(row.choiceId);
  for (const row of world.open.journal) { read(row.choiceId); read(row.choicePrefix); }
  for (const id of world.ledger.marks) read(id);
  return `trade/outing/${night}/${latest + 1}`;
}
const markAt = (world, id) => world.ledger.history.findLast(row => ['mark', 'made'].includes(row.type) && row.key === id)?.night ?? 1;
const recent = (night, start, duration) => start <= night && night - start < duration;
const draw = (world, name, night, chance) => namedThrow({seed: world.seed}, `trade/${name}/night-${night}`, chance);
const choose = (world, name, night, rows) => rows.find((_, i) => draw(world, name, night, (i + 1) / rows.length));
export function tradeWeather(world) {
  const night = world.ledger.night, dry = [], wells = [], runouts = [];
  for (let n = Math.max(1, night - 4); n <= night; n++) {
    if (recent(night, n, 3) && draw(world, 'dry', n, 1 / 6)) dry.push(n);
    if (draw(world, 'well', n, 1 / 8)) {
      const place = choose(world, 'well-place', n, TRADE_PLACES.filter(p => p.well));
      if ((world.open.trade?.mended[place.id] ?? 0) < n) wells.push({place: place.id, night: n});
    }
    if (recent(night, n, 2)) {
      const place = n === 1 ? tradePlace('diner') : choose(world, 'run-place', n, TRADE_PLACES);
      const good = n === 1 ? 'eggs' : choose(world, 'run-good', n, place.buys).good;
      runouts.push({place: place.id, good, night: n});
    }
  }
  return {dry, wells, runouts};
}
export function boardAvailable(world, place) {
  return !!place && (!place.site || world.open.found.includes(place.id)) &&
    !['burned', 'empty'].includes(stageOf(world, place.id)) && wordOf(world, place.people) !== 'Cold';
}
function storyWellStopped(world, place) {
  return world.open.threads['dry-pump']?.cast?.camp === place.id &&
      !world.open.threads['dry-pump'].end && !world.ledger.marks.includes('dry-pump/water-back') &&
      !world.ledger.marks.includes('dry-pump/fetched-it-themselves');
}
export function wellStopped(world, place, weather = tradeWeather(world)) {
  return weather.wells.some(row => row.place === place.id) || storyWellStopped(world, place);
}
export function wellMendable(world, place, weather = tradeWeather(world)) {
  return !storyWellStopped(world, place) && weather.wells.some(row => row.place === place.id);
}
export function tradeBoard(world, placeId, {partOfDay = 'day', weather = tradeWeather(world)} = {}) {
  const place = tradePlace(placeId);
  if (!boardAvailable(world, place)) return null;
  const night = world.ledger.night;
  const market = place.id === 'tin-town' && isTrue({fact: 'made', id: 'market-day/market'}, world);
  const buys = market && !place.buys.some(r => r.good === 'water') ? [...place.buys, {good: 'water', step: 0, reason: ''}] : place.buys;
  const row = (base, buying) => {
    const causes = [{step: base.step, reason: base.reason, night: 0}];
    const add = (step, reason, since = night) => causes.push({step, reason, night: since});
    if (base.good === 'water') for (const n of weather.dry) add(1, 'We are in a dry spell, with no rain.', n);
    // Repeated dry draws renew a spell rather than doubling its strength.
    if (base.good === 'water' && weather.dry.length > 1) causes.splice(1, weather.dry.length - 1);
    if (wellStopped(world, place, weather) && ['water', 'eggs'].includes(base.good))
      add(base.good === 'water' ? 2 : 1, 'The well has stopped.', Math.max(1,
        storyWellStopped(world, place) ? world.open.threads['dry-pump'].began ?? night : 0,
        ...weather.wells.filter(r => r.place === place.id).map(r => r.night)));
    for (const run of weather.runouts) if (run.place === place.id && run.good === base.good) add(1, 'We have run out of ' + base.good + '.', run.night);
    for (const mark of world.ledger.marks) {
      const prefix = 'radio/raid/' + place.id + '/';
      if (!mark.startsWith(prefix)) continue;
      const [, taken, stamp] = mark.slice(prefix.length).match(/^([a-z]+)\/(\d+)$/) ?? [];
      if (recent(night, Number(stamp), 3) && (base.good === 'parts' || base.good === taken)) add(1, 'Raiders broke the gate.', Number(stamp));
    }
    const deliveries = (world.open.trade?.delivered[place.id]?.[base.good] ?? []).filter(n => recent(night, n, 2));
    if (deliveries.length) add(-Math.min(2, deliveries.length), 'We have plenty of ' + base.good + ' this week.', Math.max(...deliveries));
    for (const story of TRADE_STORY) {
      if (story.market || story.castWell || story.good && story.good !== base.good || story.place && story.place !== place.id) continue;
      if (story.west && tradePosition(place, world.open.landSeed).x >= tradePosition(tradePlace('tin-town')).x) continue;
      if (story.dusk && !['dusk', 'dark'].includes(partOfDay) || story.mall && place.supplyRoad !== 'mall-road') continue;
      if (!isTrue(story.when, world)) continue;
      if (story.roadMarks) {
        const last = world.ledger.history.findLast(change => change.type === 'mark' && story.roadMarks.includes(change.key))?.key ??
          world.ledger.marks.findLast(id => story.roadMarks.includes(id));
        const open = story.roadMarks[1];
        if (last === open && recent(night, markAt(world, open), story.openNights)) continue;
      }
      if (story.need && visitNeed(landSite(place.id), world)?.id !== story.need) continue;
      const since = story.when.id ? markAt(world, story.when.id) : night;
      const ended = world.open.journal.findLast(r => r.type === 'thread' && r.key === story.when.id && r.after?.end)?.night ?? since;
      if (story.nights && !recent(night, ended, story.nights)) continue;
      add(story.step, story.reason, since);
    }
    if (buying && wordOf(world, place.people) === 'Wary') add(-1, 'We pay less to people we are wary of.',
      world.ledger.history.findLast(change => change.type === 'word' && change.key === place.people)?.night ?? 0);
    let step = Math.max(-2, Math.min(2, causes.reduce((sum, c) => sum + c.step, 0)));
    if (market && buying) step = Math.max(0, step);
    const reason = step ? causes.filter(c => c.step).sort((a, b) => a.night - b.night).at(-1)?.reason ?? '' : '';
    return {good: base.good, step, price: priceAtStep(base.good, step), reason,
      soldOut: !buying && world.open.trade?.bought[place.id]?.night === night && world.open.trade.bought[place.id].count >= 2};
  };
  return {place: place.id, name: place.name, buys: buys.map(r => row(r, true)), sells: row(place.sells, false)};
}

export function tradeObservation(world, board, {heard = null} = {}) {
  const night = world.ledger.night;
  const known = heard ? knownTradeGoods(world, board.place).filter(good => good !== heard) :
    board.buys.filter(row => row.step > 0).map(row => row.good);
  if (heard && board.buys.some(row => row.good === heard && row.step > 0)) known.push(heard);
  const goods = known.sort().join('-') || 'none';
  const prefix = `trade/seen/${board.place}/`;
  const last = world.ledger.history.findLast(row => row.type === 'mark' && row.key.startsWith(prefix));
  if (last?.night === night && last.key.endsWith('/' + goods)) return [];
  const serial = world.open.journal.filter(row => row.type === 'trade' && row.action === 'seen' && row.key === board.place && row.night === night).length + 1;
  return [{type: 'trade', action: 'seen', place: board.place}, {type: 'mark', id: `${prefix}${night}/${serial}/${goods}`}];
}
export function knownTradeGoods(world, place) {
  if (!boardAvailable(world, tradePlace(place))) return [];
  const night = world.open.trade?.seen[place];
  if (night === undefined || !recent(world.ledger.night, night, 2)) return [];
  const prefix = `trade/seen/${place}/`;
  const last = world.ledger.history.findLast(row => row.type === 'mark' && row.key.startsWith(prefix));
  const goods = last?.key.split('/').at(-1);
  return !goods || goods === 'none' ? [] : goods.split('-');
}
export function tradeErrand(world, placeId, board = tradeBoard(world, placeId)) {
  if (!board) return null;
  const pending = world.ledger.obligations.find(row => row.type === 'promise' && row.id.startsWith(`trade/errand/${placeId}/`));
  if (pending) return pending;
  const row = board.buys.find(row => row.step === 2);
  if (!row) return null;
  const place = tradePlace(placeId), price = priceAtStep(row.good, 2), night = world.ledger.night;
  const count = world.ledger.history.filter(change => change.type === 'promise' && change.night === night &&
    change.key.startsWith(`trade/errand/${placeId}/`)).length + 1;
  return {id: `trade/errand/${placeId}/${row.good}/${night}/${price}/${count}`, person: place.person, due: night + 2,
    good: row.good, price, text: `You told ${place.keeper} you would bring ${TRADE_GOODS[row.good].words} within two nights.`};
}
export function errandTerms(promise) {
  const [,,, good,, price] = promise.id.split('/');
  return {good, price: Number(price)};
}
export function tradeDeal(world, placeId, loads, vehicle, serial = 0, options = {}) {
  const place = tradePlace(placeId), board = tradeBoard(world, placeId, options);
  const no = reason => ({loads, serial, effects: [], reason});
  if (!board) return no('The board is turned to the wall.');
  const load = ridingIn(loads, vehicle).at(-1);
  if (!load) {
    if (board.sells.soldOut) return no("I'm sold out till tomorrow.");
    if (world.scrap < board.sells.price) return no('You have not enough scrap for this load.');
    const good = board.sells.good, price = board.sells.price;
    return {loads: [...loads, {id: 'load-' + (serial + 1), good, from: 'bought', paid: price, riding: vehicle, at: null,
      ...(good === 'eggs' ? {eggs: 12, stained: 0} : {})}], serial: serial + 1, good, price, bought: true,
      effects: [{type: 'scrap', by: -price}, {type: 'trade', action: 'bought', place: placeId}]};
  }
  const row = board.buys.find(row => row.good === load.good);
  if (!row) return no(`I've no use for ${load.good}, love.`);
  const pending = world.ledger.obligations.find(p => p.type === 'promise' && p.id.startsWith(`trade/errand/${placeId}/${load.good}/`) &&
    p.due >= world.ledger.night && (load.good !== 'eggs' || load.eggs === 12));
  const price = pending ? errandTerms(pending).price : Math.round(row.price * (load.good === 'eggs' ? (load.eggs ?? 12) / 12 : 1));
  const effects = [{type: 'scrap', by: price}, {type: 'trade', action: 'delivered', place: placeId, good: load.good}];
  if (pending) effects.push({type: 'settle', id: pending.id}, {type: 'favour', person: place.people, by: 1},
    ...goodwillEffects(world, place.people, 'kept'));
  if (load.good === 'fuel' && placeId === 'radio-hill') {
    const fuelPromise = world.ledger.obligations.find(p => p.id === 'radio-hill-voice/fuel');
    if (fuelPromise) effects.push({type: 'settle', id: fuelPromise.id});
  }
  const home = world.open.home;
  if (home && ['store', 'tank'].includes(load.from)) {
    const record = structuredClone(home);
    if (load.from === 'store') {
      if (freeEggs(record, [], options.timberEggs ?? 0) < 12) return no('The store has no twelve eggs to spare.');
      record.eggs -= 12;
    }
    else {
      const tank = record.builds.find(r => load.source && [r.kind, r.i, r.j].join('/') === load.source) ??
        record.builds.find(r => r.kind === 'tank' && r.stage === 4);
      if (!tank || tank.litres < 80) return no('There is not enough water left in the tank.');
      tank.litres -= 80;
    }
    effects.push({type: 'home', record});
  }
  return {loads: loads.filter(item => item !== load), serial, good: load.good, price, effects, kept: !!pending,
    ...(load.good === 'eggs' && (load.eggs ?? 12) < 12 ? {partialEggs: load.eggs} : {}),
    gift: ['Friendly', 'Sworn'].includes(wordOf(world, place.people)) ? place.gift : null};
}
export function returnTradeLoads(loads) {
  return loads.reduce((sum, load) => sum + (load.good === 'fuel' && load.from === 'bought' ? load.paid ?? 0 : 0), 0);
}
export function tradeReturnEffects(world, loads) {
  const owned = loads.filter(load => load.riding || load.owned || load.from === 'bought');
  let refund = returnTradeLoads(owned), changed = false;
  const parts = owned.filter(load => load.good === 'parts').length * 10;
  const record = world.open.home ? structuredClone(world.open.home) : null;
  if (record && parts) { record.scrap = (record.scrap ?? 0) + parts; changed = true; }
  else refund += parts;
  for (const load of owned.filter(load => load.from === 'bought')) {
    if (load.good === 'eggs') {
      const eggs = load.eggs ?? 12;
      if (record) { record.eggs += eggs; changed ||= eggs > 0; }
      else refund += Math.round((load.paid ?? 0) * eggs / 12);
    }
    if (load.good === 'water') {
      let litres = 80;
      for (const tank of record?.builds ?? []) {
        if (tank.kind !== 'tank' || tank.stage !== 4) continue;
        const filled = Math.min(litres, Math.max(0, HOME_TANK.litres - tank.litres));
        tank.litres += filled; litres -= filled; changed ||= filled > 0;
      }
      refund += Math.round((load.paid ?? 0) * litres / 80);
    }
  }
  return [...(refund ? [{type: 'scrap', by: refund}] : []), ...(changed ? [{type: 'home', record}] : [])];
}

export function tradeBoardSolids(boards, heightAt = scablandsSurfaceHeightAt) {
  return boards.flatMap(board => {
    const {x, z} = board.at, base = heightAt(x, z);
    const panel = {id: 'trade/board/' + board.place, kind: 'barricade', shape: 'box', x, z,
      halfX: 1.25, halfZ: .08, height: 2.8, base, heading: 0};
    const pump = tradePlace(board.place).well ? [{id: 'trade/pump/' + board.place, kind: 'prop', shape: 'box',
      x: x + 2, z, halfX: .32, halfZ: .65, height: 1.3, base: heightAt(x + 2, z), heading: 0}] : [];
    return [panel, ...pump];
  });
}
