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
  return Math.max(0, (home?.eggs ?? 0) - timber - out);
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
  if (action.kind === 'take') return {loads: [...loads.filter(load => load !== action.load), {...action.load, riding: vehicle, at: null}], serial};
  if (action.kind === 'pack' || action.kind === 'fill') {
    const good = TRADE_GOODS[action.good];
    const load = {id: 'load-' + (serial + 1), good: action.good, from: action.from, riding: vehicle, at: null,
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
