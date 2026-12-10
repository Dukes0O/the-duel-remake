import {townClearLine} from './foot-reach.js';
import {TOWN_GATE_CHAIN, townGateChainRequest} from './wall-town-bell-rule.js';
import {TOWN_GATE_GAP} from './content/wall-town-way-in.js';
import {TOWN_ASK_WORDS} from './content/wall-town-asks.js';
import {townAskBandTime, townDunkOnDuty} from './wall-town-asks-rule.js';
import {KEPT_BUILDINGS, stepWallTownKept, townDressShelter} from './wall-town-kept-rule.js';
import {WALL_TOWN_PEOPLE, TOWN_PEOPLE_LIMIT, DISTRICT_SECONDS, LAST_SONG_SECONDS} from './content/wall-town-people.js';
import {DUSK_START, DARK_START} from './day-rule.js';
import {DUNK_LAMP, WALL_TOWN} from './content/wall-town.js';
import {routinePose, followRoutine, createRoutineRouteStep} from './routine-rule.js';
import {FOOT_GRADE} from '../scablands-movers.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';
import {stepWallTownNotice} from './wall-town-notice-rule.js';
import {stepWallTownTrade, townAskReady} from './wall-town-trade-rule.js';

export const WALL_TOWN_CUES = Object.freeze({greeting: 'open.talk.hail', tag: 'open.scrap.paid',
  returned: 'open.pen.chain', escort: 'open.encounter.leave', wait: 'open.routine.home',
  band: 'open.market.voices', bonnet: 'home.fence.hammer', works: 'home.fence.hammer'});
const near = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const isDay = part => part === 'day' || part === 'dawn';
// A post with no rise stands on what a walker on the ground there steps onto: Chain's hut floor sits a step
// above the old bank beneath it (WALL-PEOPLE-POSTS).
export const wallTownPostAt = (town, x, z, rise = 0) => {
  const at = {x: town.origin.x + x, z: town.origin.z + z};
  if (rise) return {...at, y: town.floor + rise};
  return {...at, y: scablandsActorHeightAt(at.x, at.z, scablandsActorHeightAt(at.x, at.z, town.floor))};
};
const local = wallTownPostAt;

// The route search checks a 2 m grid. The doors of the wash-house, Chain's hut and the counting house fall between
// its lines, and the walled Stores yard has one gate, which the search checks only after many failed tries
// (WALL-PEOPLE-POSTS). So a resident leaving a room or the yard makes for its door or gate first, and one bound for
// a room or the yard makes for its door or gate before going in: he leaves the innermost place first and enters the
// outermost first. The rooms stay as they are drawn. A walker bound for a room raised off the ground (the
// Rattlings' den, the House of Doors) walks as before.
const PLACES = new WeakMap();
function placesOf(town) {
  if (PLACES.has(town)) return PLACES.get(town);
  const s = WALL_TOWN.stores, gate = z => wallTownPostAt(town, s.gate, z);
  const yard = {id: 'stores', within: p => {
    const x = p.x - town.origin.x, z = p.z - town.origin.z;
    return x > s.west && x < s.east && z > s.north && z < s.south && p.y < town.floor + 3;
  }, doors: [{at: gate(s.north), outside: gate(s.north - 3), inside: gate(s.north + 3), width: s.width, normal: {x: 0, z: -1}}]};
  const rooms = town.rooms.filter(room => !room.rise).map(room => ({id: room.id, room: true,
    doors: town.ways.filter(way => way.building === room.id && way.kind === 'door')})).filter(room => room.doors.length);
  const places = [yard, ...rooms];
  PLACES.set(town, places);
  return places;
}
// The yard and the room a point is in, the yard first.
const around = (town, places, p) => {
  const room = town.roomAt(p)?.id;
  return places.filter(place => place.room ? place.id === room : place.within(p));
};
// Metres outside the door's wall (less than nought inside), and whether a walker there is in line with the gap.
// A walker heading through a doorway is clear of it when his straight line to the point 3 m beyond it stays half a metre
// inside both jambs where his shoulders pass them: a wall's end stops a walker as a square corner, as far out as his
// shoulder reaches (about half a metre either side of the wall). Close to the doorway that is stricter than being in line
// with it: half a metre off the middle, the back guard and worker 4 caught the Flat Tyre's street door jamb on their way
// out, backed off until they were in line again and caught it again (RATCHET-WALKS-LEFT). A walker on a clear line stays
// clear along it.
const doorway = (door, p) => {
  const dx = p.x - door.at.x, dz = p.z - door.at.z, half = door.width / 2;
  const out = dx * door.normal.x + dz * door.normal.z, across = Math.abs(dx * door.normal.z - dz * door.normal.x);
  return {out, inLine: across <= Math.max(.3, half - .3),
    clear: across <= Math.max(.3, Math.min(half - .3, (half - .5) * (3 + Math.abs(out)) / 3.5))};
};
const nearestDoor = (doors, cost) => doors.reduce((best, door) => cost(door) < cost(best) ? door : best);
const aimAt = (point, target) => ({x: point.x, y: point.y, z: point.z, yaw: target.yaw,
  task: target.travelTask ?? 'walk', travelTask: target.travelTask});
// Between the gate yard and the town a walker goes round the sunken Rats' Nest, past its drain pit and two lean-tos,
// and over the drain by the back door: too far for one search. A walker going between the gate side, the Nest and the
// town follows these corners, the next one ahead each time. A walker on them keeps to the guards' round at the gate
// yard and passes east of the pit, clear of the lean-tos. A walker makes for the next corner a metre before he reaches
// one, so the turn at the back passage's west mouth stands a metre clear of the rock toe of its north wall, with a
// corner between that toe and the lean-to: from a turn at (17, -15) a walker from the town clipped the toe and stepped
// back and forth on the spot (RATCHET-WALKS-LEFT). The Nest's drawn clutter (its walking outlines, there while it is a
// den) leaves one clear lane through it: down its west side at x 10.4 to z 9.5, east at z 7.75, south along its east side
// by the bank, and west of the lean-to by the back passage. The corners follow that lane, and every straight line
// between them, and from a metre short of each to the one after in either direction, is clear for a walker of 0.47 m
// to each side: on the old corners, laid on the town's box solids, Lug, the guards and the traders met the clutter and
// stood there or stepped down into the drain pit (RATCHET-WALKS-OUTLINES). Where the first line crosses the gate yard it
// passes north of a low piece of the Nest's clutter at (-1.3, 29.2).
const GATE_WAY = [[-30, 29], [10.5, 31.5], [10.4, 15], [10.4, 9.5], [11.75, 7.75], [16.75, 7.75], [18.4, 8], [18, 1.75],
  [16.4, -1.25], [16.25, -4.5], [16.5, -12.5], [17, -16], [32, -16]];
// The back passage, between its rock walls from x 17.5 to 30 with the back door's posts at x 24, is part of the way: a
// walker counted in the town as soon as he passed x 20 turned for his place inside the passage and met the door's north
// post (RATCHET-WALKS-OUTLINES).
const townSide = (town, p) => {
  const x = p.x - town.origin.x, z = p.z - town.origin.z;
  const passage = x > 17 && x < 30.5 && z > -19 && z < -13;
  return x < 9 && z > 21 || x < -45 ? 'gate' : x > 20 && !passage || z < -20 ? 'town' : 'nest';
};
// A walker follows them only as far as the point on them nearest his place, then goes straight there, and one already
// inside the Nest follows them too while he is on them: from the back passage, a straight line to Sump's shack crossed
// the drain pit. A walker more than two metres beyond either end of the corners' line first makes for that end: the
// next corner along from the town's end lay behind a rock toe for one coming from the far side of the town
// (RATCHET-WALKS-LEFT).
function gateWayAim(town, from, target) {
  const start = townSide(town, from), end = townSide(town, target);
  if (start === end && start !== 'nest') return null;
  const corners = GATE_WAY.map(([x, z]) => wallTownPostAt(town, x, z));
  const along = [0];
  for (let i = 1; i < corners.length; i++) along.push(along[i - 1] + near(corners[i - 1], corners[i]));
  const place = p => {
    let at = 0, gap = near(p, corners[0]), point = corners[0];
    for (let i = 1; i < corners.length; i++) {
      const a = corners[i - 1], b = corners[i], length = along[i] - along[i - 1];
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / length ** 2));
      const d = Math.hypot(p.x - a.x - (b.x - a.x) * t, p.z - a.z - (b.z - a.z) * t);
      if (d < gap) [at, gap, point] = [along[i - 1] + length * t, d,
        {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t}];
    }
    return {at, gap, point};
  };
  const here = place(from), there = place(target);
  if (start === end && here.gap > 2 || Math.abs(there.at - here.at) < 1) return null;
  if (here.gap > 2 && (here.at < .01 || here.at > along.at(-1) - .01)) return aimAt(here.point, target);
  const forward = there.at > here.at;
  const ahead = forward ? along.findIndex(s => s > here.at + 1) : along.findLastIndex(s => s < here.at - 1);
  const beyond = ahead < 0 || (forward ? along[ahead] > there.at : along[ahead] < there.at);
  return aimAt(beyond ? there.point : corners[ahead], target);
}

// Ways between two levels, each from its foot to its head, with the ground each joins (RATCHET-WALKS-LEFT): Chain's
// steps from the gate yard to his porch, and the stairs from the Stores yard to the ledge and the House of Doors. A
// walker on one level bound for the other makes for the way's near end by the ordinary rule (through the Stores gate,
// or round the Nest by its corners), then follows the way's corners, the next one ahead each time. Every corner of the
// ledge stairs lies inside the boards: the landing's corner, one a metre up the upper flight, one on the flight's
// middle line a metre below its head (the rock under the ledge overhangs the flight's north edge) and the last a metre
// onto the ledge, whose edge runs straight on from the stair head. Chain's steps start from a corner on the yard
// floor beside their foot, so that a walker coming down steps off them sideways: the gate lies back along their line.
const STAIR_WAYS = [
  {ramp: 'ratchet/chain-hut/door/steps', beside: [-13, 31.5],
    raised: (x, z, rise) => rise > 1 && x > -37.5 && x < -14.5 && z > 22 && z < 37.6},
  {points: [[98, 48, 0], [98, 56.5, 3.6], [98.6, 58, 3.6], [100.45, 58.31, 3.84], [117, 63.68, 7.76], [118.5, 65, 8]],
    raised: (x, z, rise) => rise > .3 && x > 95 && x < 165 && z > 47 && z < 79},
];
const raisedOn = (town, way, p) => way.raised(p.x - town.origin.x, p.z - town.origin.z, (p.y ?? town.floor) - town.floor);
function stairAim(town, from, target) {
  for (const way of STAIR_WAYS) {
    const ramp = way.ramp && town.ramps?.find(row => row.id === way.ramp);
    if (way.ramp && !ramp) continue;
    const corners = ramp ? [wallTownPostAt(town, ...way.beside), ramp.from, ramp.to]
      : way.points.map(([x, z, rise]) => wallTownPostAt(town, x, z, rise));
    const along = [0];
    for (let i = 1; i < corners.length; i++) along.push(along[i - 1] + near(corners[i - 1], corners[i]));
    let at = 0, gap = near(from, corners[0]), y = corners[0].y, leg = 1;
    for (let i = 1; i < corners.length; i++) {
      const a = corners[i - 1], b = corners[i], length = along[i] - along[i - 1];
      const t = Math.max(0, Math.min(1, ((from.x - a.x) * (b.x - a.x) + (from.z - a.z) * (b.z - a.z)) / length ** 2));
      const d = Math.hypot(from.x - a.x - (b.x - a.x) * t, from.z - a.z - (b.z - a.z) * t);
      if (d < gap) [at, gap, y, leg] = [along[i - 1] + length * t, d, a.y + (b.y - a.y) * t, i];
    }
    // Someone standing on the way, or at the end he set off from, keeps to it until he is off at the other end, whatever
    // level each end counts as. On the yard floor between the foot of Chain's steps and the corner beside them, that is
    // within half a metre of the line: Chain, stepped off at the corner and pushed back by a guard coming the other way,
    // stood a metre from the line, counted as on it, and turned back and forth between the corner and the gate
    // (RATCHET-WALKS-OUTLINES).
    const bound = raisedOn(town, way, target);
    const on = gap <= (way.beside && leg === 1 ? .5 : 1) && Math.abs((from.y ?? y) - y) < .5 &&
      (bound ? at < along.at(-1) - .5 : at > .5);
    if (!on && raisedOn(town, way, from) === bound) continue;
    if (!on) return aimAt(wallTownWayTo(town, from, bound ? corners[0] : corners.at(-1)), target);
    // On a stair a walker turns at each corner itself, not a metre before it: the flights are narrow.
    const ahead = bound ? along.findIndex(s => s > at + .4) : along.findLastIndex(s => s < at - .4);
    return aimAt(corners[ahead < 0 ? (bound ? corners.length - 1 : 0) : ahead], target);
  }
  return null;
}

// The children's plank road over the Rows, 3.6 m up: from their den east to the spine, along the spine and west over
// the roofs of homes 6 to 10. A straight line from roof to roof crosses the gaps between homes, so a child on the
// planks bound for a place on them steps onto the road, follows it and steps off beside his place (RATCHET-WALKS-LEFT).
const PLANK_ROAD = {rise: 3.6, points: [[59, -40], [97, -40], [97, -28], [38, -28]]};
const onPlanks = (town, p) => {
  const x = p.x - town.origin.x, z = p.z - town.origin.z;
  return Math.abs((p.y ?? town.floor) - town.floor - PLANK_ROAD.rise) < .5 && x > 30 && x < 100 && z > -45 && z < -24;
};
function plankAim(town, from, target) {
  if (!onPlanks(town, from) || !onPlanks(town, target)) return null;
  const corners = PLANK_ROAD.points.map(([x, z]) => wallTownPostAt(town, x, z, PLANK_ROAD.rise));
  const along = [0];
  for (let i = 1; i < corners.length; i++) along.push(along[i - 1] + near(corners[i - 1], corners[i]));
  const place = p => {
    let best = {at: 0, gap: near(p, corners[0]), point: corners[0]};
    for (let i = 1; i < corners.length; i++) {
      const a = corners[i - 1], b = corners[i], length = along[i] - along[i - 1];
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / length ** 2));
      const point = {...a, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t};
      if (near(p, point) < best.gap) best = {at: along[i - 1] + length * t, gap: near(p, point), point};
    }
    return best;
  };
  const here = place(from), there = place(target);
  if (Math.abs(here.at - there.at) < 1) return target;
  if (here.gap > .5) return aimAt(here.point, target);
  const ahead = there.at > here.at ? along.findIndex(s => s > here.at + .4) : along.findLastIndex(s => s < here.at - .4);
  const beyond = ahead < 0 || (there.at > here.at ? along[ahead] > there.at : along[ahead] < there.at);
  return aimAt(beyond ? there.point : corners[ahead], target);
}

// By day the chain across the cutting leaves a gap a metre wide beside Chain's hut (TOWN_GATE_GAP). A walker whose way
// crosses the chain's line goes through it: first to the mouth on his own side, in line with the gap, then on to a pace
// and a half beyond the far side, and from there by the ordinary rule. Making straight for his stall, a trader from
// outside met the chain a few metres short of the gap and stood against it all day (RATCHET-WALKS-OUTLINES).
function gapAim(town, from, target) {
  const {x, z, halfWidth} = TOWN_GATE_CHAIN;
  const fx = from.x - town.origin.x, fz = from.z - town.origin.z, tx = target.x - town.origin.x;
  if (fx < x === tx < x) return null;
  const middle = z + halfWidth - TOWN_GATE_GAP / 2, side = fx < x ? -1 : 1;
  const lined = Math.abs(fz - middle) < .15 && Math.abs(fx - x) < 1.6;
  return aimAt(wallTownPostAt(town, x + (lined ? -side : side) * 1.5, middle), target);
}

export function wallTownWayTo(town, from, target) {
  if (!town?.ways || !town.rooms || !from || !target) return target;
  const gap = gapAim(town, from, target);
  if (gap) return gap;
  const planks = plankAim(town, from, target);
  if (planks) return planks;
  const stairs = stairAim(town, from, target);
  if (stairs) return stairs;
  const places = placesOf(town);
  const here = around(town, places, from), there = around(town, places, target);
  // Just out of a doorway, a walker carries on clear of the wall before turning.
  for (const place of places) {
    if (here.includes(place) || there.includes(place)) continue;
    const door = place.doors.find(d => (({out, inLine}) => inLine && out > -.2 && out < 1)(doorway(d, from)));
    if (door) return aimAt(door.outside, target);
  }
  // Just in through a doorway, the same, unless his place is nearer the door than that: Lug, turning for his seat as soon
  // as he was through the Flat Tyre's street door, caught its jamb (RATCHET-WALKS-LEFT).
  for (const place of there) {
    if (!here.includes(place)) continue;
    const door = place.doors.find(d => (({out, inLine}) => inLine && out < .2 && out > -1)(doorway(d, from)) &&
      doorway(d, target).out < -1);
    if (door) return aimAt(door.inside, target);
  }
  let shared = 0;
  while (shared < here.length && here[shared] === there[shared]) shared++;
  if (here.length > shared) {
    const door = nearestDoor(here.at(-1).doors, d => near(from, d.inside) + near(d.outside, target));
    return aimAt(doorway(door, from).clear ? door.outside : door.inside, target);
  }
  const corner = gateWayAim(town, from, target);
  if (corner) return corner;
  if (there.length === shared) return target;
  const door = nearestDoor(there[shared].doors, d => near(from, d.outside) + near(d.inside, target));
  const {out, clear} = doorway(door, from);
  return aimAt(clear && out <= 3.4 ? door.inside : door.outside, target);
}

// A kept building's door that a player opens without a key (townKeptWay) opens for a town person whose way goes through
// it, while he is within reach of it, and shuts behind him. The counting house is Spanner's by day and Sump's from noon;
// with its door shut as a new player finds it they could neither leave at dusk nor come back by day, and stood inside
// it, or outside it, all through the part (RATCHET-WALKS-OUTLINES). The player's own record of the doors he opened
// (kept.openings) is never changed by it. Returns the door's way id, or null.
const DOOR_REACH = 3.5;
const keptDoors = new WeakMap();
export function townDoorHeld(town, position, aim) {
  if (!town?.ways || !position || !aim) return null;
  if (!keptDoors.has(town)) keptDoors.set(town, town.ways.filter(way => KEPT_BUILDINGS.includes(way.building.slice(8)) &&
    way.kind === 'door' && way.side !== 'roof' && !/\/(iron|padlocked)-door$/.test(way.id)));
  const at = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const way = keptDoors.get(town).find(way => (at(aim, way.inside) < .05 || at(aim, way.outside) < .05) &&
    at(position, way.at) < DOOR_REACH && Math.abs(position.y - way.at.y) < 1.5);
  return way?.id ?? null;
}

// Dunk's chair (WALL-ASKS-LOOK) stands at his post, facing north, and he sits in it by day and sleeps slumped in it in the
// dark, so it never moves (RATCHET-WALKS-OUTLINES, round 2). Metres from the Nest's middle; heading 0 faces +z. The
// drawing, the walking outlines and the car's solid all take its place from here.
export const DUNK_CHAIR = Object.freeze({halfX: .31, halfZ: .25, z: -.01, height: 1.05});
export function dunkChairPlace() {
  const [x, z] = WALL_TOWN_PEOPLE.find(row => row.id === 'dunk').routine.day.at;
  return {x, z: z - .033, heading: 0};
}

// The seat a sleeper sleeps in, if his sleeping post names one: Dunk sleeps in his chair, on the people drawing's stool
// inside its seat, drawn slumped with his head dropped and his arms loose, not lying down like the rest of the open land.
export const townSleepSeat = person =>
  person.task === 'sleep' ? WALL_TOWN_PEOPLE.find(row => row.id === person.id)?.routine.dark.seat : undefined;

// Dunk's chair and his lamp as a car meets them. People on foot meet both in the walking outlines instead
// (installRatchetWalking). Every solid in town.solids is drawn as a box, so these two are sent here.
export function townDunkPostRequest(town) {
  const at = dunkChairPlace(), {halfX, halfZ, z, height} = DUNK_CHAIR;
  const middle = {x: at.x - Math.sin(at.heading) * z, z: at.z + Math.cos(at.heading) * z};
  const box = (id, x, z, heading, halfX, halfZ, height) => ({id, kind: 'post', shape: 'box', x: town.origin.x + x,
    z: town.origin.z + z, heading, halfX, halfZ, base: town.floor, height, verticalClearance: true});
  return {type: 'solids', id: 'ratchet/dunk-post', solids: [box('ratchet/dunk-chair', middle.x, middle.z, at.heading, halfX, halfZ, height),
    box('ratchet/dunk-lamp', DUNK_LAMP.x, DUNK_LAMP.z, 0, DUNK_LAMP.half, DUNK_LAMP.half, DUNK_LAMP.height)]};
}

export const townBandPlaying = (part, darkSeconds = 0, extraSong = 0) => part === 'dusk' || part === 'dark' && darkSeconds < LAST_SONG_SECONDS + extraSong;

// Pure schedules, including sleepers and people outside the town. Only the live
// selection below is put through the mover, plus a firecracker's temporary cast.
// No renderer owns this clock.
export function wallTownSchedule(town, {partOfDay = 'day', seconds = 0, clockSec = 0, darkSeconds = 0, seed = 0, lamps = 1, asks, extraSong = 0, night, bell = false} = {}) {
  const part = isDay(partOfDay) ? 'day' : partOfDay;
  const playing = townBandPlaying(part, darkSeconds, townAskBandTime({asks}, extraSong));
  return WALL_TOWN_PEOPLE.map(source => {
    let plan = source.routine[part];
    if (lamps >= 3 && source.leaves || lamps >= 2 && part === 'day' && clockSec >= DUSK_START - 120 && source.id.includes('stallholder'))
      plan = source.leaves ? source.routine.dusk : source.routine.dark;
    if (bell && (source.id === 'nan-sprocket' || source.id === 'jinx' || /rattling-|mother-/.test(source.id)))
      plan = source.routine.dark;
    if (source.id === 'sump' && part === 'day' && clockSec >= 9 * 60)
      plan = {kind: 'post', at: [95, 31, 0], place: 'counting-house', task: 'inspect'};
    if (part === 'dark' && playing && ['ma-clutch', 'bonnet-bill', ...Array.from({length: 8}, (_, i) => 'ratchet-worker-' + (i + 1)),
      ...Array.from({length: 6}, (_, i) => 'ratchet-stallholder-' + (i + 1)), 'lug', 'tappet', 'spanner'].includes(source.id)) plan = source.routine.dusk;
    if (part === 'dark' && ['ratchet-stores-guard', 'ratchet-lamp-guard'].includes(source.id)) {
      // Between the gate yard and the back door the guards pass east of the lean-to that a straight line from
      // (11, 18) to (14, -16) ran through (WALL-PEOPLE-POSTS). Their corners lie a metre inside a walker's
      // (GATE_WAY), so that the lamp guard, a step to the side at three lamps, keeps off the Nest's bank. The way is
      // as long as before, so the guards keep to the round's times.
      const districts = [
        [[-30, 29], [10.5, 29], [11, 18], [11.5, -4], [16, -6], [16, -15], [32, -16]],
        [[108, -16], [114, -16], [120, -25]],
        [[135, -44], [118, -44], [104, -44]],
        [[85, -49], [85, -43], [104, -43], [104, -16], [84, -16]],
        [[84, 14], [84, 20], [90, 23], [91, 39], [80, 42], [56, 39], [56, 57], [56, 35], [53, 20], [84, 14], [84, 10], [84, -16], [32, -16], [16, -15], [16, -6], [11.5, -4], [11, 18], [10.5, 29]],
      ];
      const districtSeconds = lamps >= 2 ? DISTRICT_SECONDS / 2 : DISTRICT_SECONDS;
      const pace = lamps >= 2 ? 5 : 2.5;
      // With three lamps the pair walk side by side. The rule adds the lamp guard's side step to his points before
      // it measures their ground, so on a slope he stands on the ground beside his partner.
      const beside = lamps >= 3 && source.id === 'ratchet-lamp-guard' ? 1.2 : 0;
      plan = {kind: 'track', place: 'round', stops: districts.flatMap((points, district) => {
        const path = [...points, districts[(district + 1) % districts.length][0]];
        const travel = points.reduce((sum, p, i) => sum + Math.hypot(path[i + 1][0] - p[0], path[i + 1][1] - p[1]) / pace, 0);
        return points.map((p, i) => ({at: [p[0] + beside, p[1], 0], task: 'stand', seconds: i ? 0 : Math.max(0, districtSeconds - travel)}));
      })};
      const phase = source.id === 'ratchet-lamp-guard' ? (lamps >= 3 ? 2 : 2 * districtSeconds) : 0;
      const roundSeconds = (darkSeconds + phase) % (districts.length * districtSeconds);
      const target = routinePose({id: source.id, day: plan, pace, resolveAt: p => local(town, ...p)}, roundSeconds, seed);
      return {...source, plan, target, place: ['gate-yard', 'market', 'works', 'rows', 'stores'][Math.floor((darkSeconds + phase) / districtSeconds) % districts.length],
        awake: true, lamp: true, pace};
    }
    if (source.id === 'dunk' && asks?.dunkPlace === 'broom') {
      plan = {kind: 'post', at: [61, 34, 0], place: 'stores', task: 'sweep'};
    } else if (source.id === 'dunk' && townDunkOnDuty(asks, night, clockSec + darkSeconds) && part !== 'day') {
      plan = {kind: 'post', at: [160, -20, 0], place: 'flat-tyre', task: 'sit'};
    }
    if (source.id === 'ratchet-relief-guard' && asks?.dunkPlace === 'broom') {
      plan = WALL_TOWN_PEOPLE.find(row => row.id === 'dunk').routine.day;
    }
    const target = routinePose({id: source.id, day: plan, resolveAt: p => local(town, ...p)}, seconds, seed);
    if (plan.rise) target.y = town.floor + plan.rise;
    return {...source, plan, target, place: plan.place, awake: plan.task !== 'sleep' && !(source.leaves && (part !== 'day' || lamps >= 3)),
      pace: 1.6, lamp: false};
  });
}

export function wallTownRows(town, timing, driver, escortId = null, search = null, cast = [], draw = null) {
  const searching = !!search || timing.lamps >= 3 && timing.partOfDay === 'dark';
  const required = id => id === escortId || searching && ['ratchet-stores-guard', 'ratchet-lamp-guard'].includes(id);
  return wallTownSchedule(town, timing).map(row => ({...row,
    ...(searching && search?.at && required(row.id) ? {target: {...search.at, task: 'walk'}, pace: 5} : {}),
    awake: row.awake || !!draw?.ids.includes(row.id),
    position: draw?.people?.find(p => p.id === row.id)?.position ?? cast.find(p => p.id === row.id)?.position ?? row.target,
  })).filter(row => (row.awake || near(row.position, driver) < 6) && (near(row.position, driver) < 95 || required(row.id)))
    .sort((a, b) => (required(a.id) ? required(b.id) ? 0 : -1 : required(b.id) ? 1 : near(a.position, driver) - near(b.position, driver)) || a.id.localeCompare(b.id))
    .slice(0, TOWN_PEOPLE_LIMIT).sort((a, b) => a.id.localeCompare(b.id));
}

export function wallTownGreeting(id, {partOfDay = 'day', darkSeconds = 0, memory, extraSong = 0} = {}) {
  let line;
  if (id === 'bonnet-bill' && townBandPlaying(partOfDay, darkSeconds, extraSong)) line = 'bill-greet';
  if (id === 'dunk' && isDay(partOfDay)) line = 'dunk-day';
  if (!memory || memory.word === 'Never met') {
    if (id === 'ma-clutch') line = 'ma-greet';
    if (id === 'magpie') line = 'magpie-greet';
  }
  return line ? {id: 'ratchet/greet/' + id, scene: {lines: [{speaker: id, words: TOWN_ASK_WORDS[line]}], choices: [], autoAdvance: true}} : null;
}

export function townWaitPlace(town, feet, part) {
  if (isDay(part) && near(feet, town.spots['guard-gate']) <= 3) return true;
  // Tunnel mouths are authored by WALL-TOWN-GROUND. Waiting belongs below the
  // building, not on its public floor. The future bore card can add more doors.
  return ['tunnel-door-1', 'tunnel-door-2', 'tunnel-door-3'].some(id => {
    const at = town.spots[id];
    return near(feet, at) <= 3 && feet.y < at.y - .8;
  });
}

// Visit state stays in the people part, never in world/open or a player record.
export function stepWallTownVisit(previous = {}, context, dt, routeStep = createRoutineRouteStep(context.seconds)) {
  const routed = (context.view.jobEvents ?? []).flatMap(event => {
    if (event.scene !== 'ratchet/escape') return [event];
    if (event.type === 'talkChoice') return event.id.startsWith('kept/') ? [
      {...event, scene: 'ratchet/kept', id: event.id.slice(5)}, {...event, id: 'leave'},
    ] : [event, {...event, scene: 'ratchet/kept', id: 'leave'}];
    return ['openTalkClosed', 'openTalkSkipped'].includes(event.type)
      ? [event, {...event, scene: 'ratchet/kept'}] : [event];
  });
  context = {...context, view: {...context.view, jobEvents: routed}};
  const {world, view, seconds} = context, town = view.wallTown;
  if (!town) return {state: previous, requests: [], events: [], choices: []};
  const part = view.partOfDay ?? 'day', feet = view.onFoot && view.fighter?.position;
  if (world.open.wallTown?.bell?.pen && !(view.onFoot ? feet : view.carPosition))
    return {state: previous, requests: [], events: [], choices: [], waitSeconds: 0};
  const state = {...previous, held: !!view.interact, darkSeconds: part === 'dark'
    ? (previous.part === 'dark' ? previous.darkSeconds ?? 0 : 0) + dt : 0, part};
  const requests = [], events = [], choices = [];
  const cue = key => events.push({type: 'homeCue', cue: WALL_TOWN_CUES[key]});
  const talk = (id, lines, options = []) => {
    state.talk = 'ratchet/' + id;
    requests.push({type: 'talk', id: state.talk, person: 'chain', speaker: 'chain',
      ...(id === 'gate' ? {at: feet, threadPriority: true} : {}),
      scene: {lines: lines.map(words => ({speaker: 'chain', words})), choices: options, autoAdvance: !options.length}});
  };
  const gate = town.spots['guard-gate'];
  const atGate = feet && near(feet, gate) <= 3 && townClearLine(view, feet, gate, 'chain', true) && Math.abs(feet.y - (gate.y ?? town.floor)) < 2;
  state.gateArrival = !!(atGate && isDay(part));
  const atChain = atGate || part === 'dusk' && near(feet, local(town, -33, 35)) <= 3 && townClearLine(view, feet, local(town, -33, 35), 'chain', true);
  const storedBasket = world.open.wallTown?.trade?.basket;
  const cargo = storedBasket ?? previous.trade?.basket ?? {};
  const hasCargo = Object.entries(cargo).some(([id, n]) => id !== 'scrap' && n > 0);
  let waitSeconds = 0;
  if (state.talk) {
    const selected = (view.jobEvents ?? []).find(e => e.type === 'talkChoice' && e.scene === state.talk);
    const closed = (view.jobEvents ?? []).some(e => ['openTalkClosed', 'openTalkSkipped'].includes(e.type) && e.scene === state.talk);
    if (selected) {
      if (selected.id === 'tag' && atGate && isDay(part) && hasCargo && cargo.scrap >= 2 && !state.tag) {
        state.tag = {hung: true}; state.tagBought = true; state.admitted = true; cue('tag');
      }
      if (selected.id === 'return' && atChain && state.tag && part === 'dusk') {
        if (state.tag.owned) state.returnedOwnedTag = true; else state.returnedBorrowedTag = true;
        state.tag = null; state.admitted = false; cue('returned');
        if (!world.open.wallTown?.asks?.said.includes('chain-return')) {
          talk('returned', [TOWN_ASK_WORDS['chain-return']]); state.gateLine = 'chain-return';
        } else state.talk = null;
      }
      if (selected.id === 'wait' && townWaitPlace(town, feet, part)) {
        waitSeconds = isDay(part) ? Math.max(0, DUSK_START - (view.daySeconds ?? view.clockSec ?? 0)) : part === 'dusk'
          ? Math.max(0, DARK_START - (view.daySeconds ?? view.clockSec ?? DUSK_START)) : 0;
        // In the dark there is no next part to wait for: the land's day ends at dark and a new one comes only when
        // the night passes at the hearth. A dark wait that gave a fresh dawn would add a day to the same cold night
        // (Claude, 30 November 2026). The tunnel cards decide what a night spent in the tunnel does.
        if (waitSeconds > 0) cue('wait');
      }
      if (selected.id !== 'return') state.talk = null;
    } else if (closed) {
      if (state.talk === 'ratchet/gate' && !hasCargo && state.gateArrival)
        state.escort = {id: 'chain', leg: 0, fromGate: true};
      state.talk = null;
    }
  }
  if (state.escort && feet) {
    const gateExit = [local(town, -43, 32.3), local(town, -47, 32.3), local(town, -56, 29)];
    // Pass the heap's north tip before turning up the open west aisle.
    const yard = [[32,-16], [26,-16], [6,-15], [5.5,-14.5], [-2,12], [-12.5,22.5],
      [-16.5,25.5], [-29.5,28]].map(([x,z]) => local(town,x,z));
    const exit = state.escort.fromGate ? gateExit : [local(town, -39, 29), ...gateExit];
    const legInYard = !state.escort.fromGate && state.escort.leg < yard.length;
    const route = state.escort.fromGate ? exit : [...yard, ...exit];
    let leg = state.escort.leg;
    if (near(feet, route[leg]) < (legInYard ? .16 : .025)) leg++;
    if (leg === route.length) {
      state.escort = null; state.tag = null; state.admitted = false;
      events.push({type: 'wallTownWalkedOut'});
    } else {
      const moved = followRoutine({id: 'ratchet-escort-driver', position: feet, yaw: view.fighter.yaw ?? 0,
        distance: 0, returnRoute: previous.returnRoute, returnSearch: previous.returnSearch,
        failedReturn: previous.failedReturn}, route[leg], dt,
      {pace: 2.8, radius: .35, grid: view.peopleGrid, routeGrid: view.peopleGrid?.movers?.walking ?? view.peopleGrid,
        returnBounds: legInYard ? [...yard, local(town, -49, 29)] : exit, routeExact: true,
        routeGrade: legInYard ? undefined : FOOT_GRADE, routeStep});
      state.returnRoute = moved.returnRoute; state.returnSearch = moved.returnSearch;
      state.failedReturn = moved.failedReturn; state.escort = {...state.escort, leg};
      requests.push({type: 'threadFootPosition', place: moved.position, townKept: true});
    }
  }
  const tap = feet && view.interact && !previous.held && !view.homeTalking;
  const gateAsk = world.open.wallTown?.version >= 2 && townAskReady('chain', world.open.wallTown);
  const arrival = state.gateArrival && !previous.gateArrival && !view.homeTalking;
  if (!world.open.wallTown?.bell?.pen && !state.talk && !state.escort && !previous.notice?.bell?.remaining &&
      !previous.notice?.bell?.inPen && (tap || arrival) && !previous.kept?.work && !previous.kept?.menu) {
    if (state.gateArrival && !state.tag && !gateAsk && !view.weaponDrawn) {
      const options = hasCargo ? [{id: 'wait', words: 'Wait until dusk.'}] : [];
      if (hasCargo && cargo.scrap >= 2) options.unshift({id: 'tag', words: 'Pay two scrap for the tag.'});
      const line = hasCargo ? 'chain-tag' : 'chain-refuse';
      talk('gate', [TOWN_ASK_WORDS[line]], options);
    } else if (tap && atChain && state.tag && part === 'dusk') {
      talk('return', [], [{id: 'return', words: 'Hand back the tag.'}]);
    } else if (tap && !world.open.wallTown?.kept?.cargo.length && townWaitPlace(town, feet, part) && !(atGate && gateAsk)) {
      state.talk = 'ratchet/wait';
      requests.push({type: 'talk', id: state.talk, speaker: 'you', scene: {lines: [],
        choices: [{id: 'wait', words: 'Wait for the next part of the day.'}]}});
    }
  }
  const playing = townBandPlaying(part, state.darkSeconds, townAskBandTime(world.open.wallTown, state.extraSong));
  const listener = feet || view.carPosition;
  state.bandNearby = playing && near(listener, local(town, 157, -13)) < 40;
  if (state.bandNearby && !previous.bandNearby) cue('band');
  if (state.bandNearby && Math.floor(seconds / 4) !== previous.beat) cue('bonnet');
  if (isDay(part) && near(listener, local(town, 135, -58)) < 40 && Math.floor(seconds / 4) !== previous.beat) cue('works');
  state.beat = Math.floor(seconds / 4);
  state.bandPlaying = playing;
  state.asks = world.open.wallTown?.asks;
  const schedule = wallTownSchedule(town, {partOfDay: part, seconds, clockSec: view.daySeconds ?? view.clockSec,
    darkSeconds: state.darkSeconds, seed: world.seed, lamps: world.open.wallTown?.lamps ?? 1, night: world.ledger.night, asks: world.open.wallTown?.asks, extraSong: state.extraSong, bell: previous.notice?.bell?.remaining > 0});
  const sheltered = townDressShelter(town, feet);
  const ownsTag = previous.trade?.dress === 'tag' && (cargo.tag ?? 0) > 0;
  const addedTag = ownsTag && !state.tag;
  if (addedTag) state.tag = {hung: false, owned: true};
  let kept;
  const noticed = stepWallTownNotice(previous.notice, state, {...context,
    view: {...view, wallTownDressRestricted: !!previous.trade?.dress, wallTownDressSheltered: sheltered,
      ...(previous.trade?.dress ? {wallTownDress: previous.trade.dress} : {})},
    keptActions(record, notice) {
      kept = stepWallTownKept(previous.notice?.inside ? previous.kept : undefined, record, notice, state, context, schedule, dt);
      return kept;
    }}, dt, schedule);
  if (addedTag && !state.tag?.hung) state.tag = null;
  state.kept = kept?.state;
  if (kept?.effects.length) choices.push({id: 'ratchet/kept/map', effects: kept.effects});
  state.notice = noticed.state;
  if (state.escort && !previous.escort) cue('escort');
  requests.push(...noticed.requests); choices.push(...noticed.choices); events.push(...noticed.events);
  const closed = !isDay(part) || noticed.state?.bell?.remaining > 0 || noticed.waitSeconds > 0 || waitSeconds > 0;
  if (closed !== previous.chainClosed) requests.push(townGateChainRequest(town, closed));
  state.chainClosed = closed;
  if (!previous.dunkPost) requests.push(townDunkPostRequest(town));
  state.dunkPost = true;
  const townRecord = noticed.choices.findLast(c => c.effects.some(e => e.type === 'wallTown'))?.effects.find(e => e.type === 'wallTown')?.record ?? world.open.wallTown;
  const trade = stepWallTownTrade(previous.trade, state, {...context,
    view: {...view, jobEvents: [...(view.jobEvents ?? []), ...(kept?.events ?? [])]},
    keptOwnsUse: kept?.ownsUse || noticed.ownsUse || !!state.talk, dressSheltered: sheltered,
    helpShop: noticed.events.find(event => event.type === 'wallTownHelpShop')?.person,
    scheduledPeople: wallTownSchedule(town, {partOfDay: part, seconds, clockSec: view.daySeconds ?? view.clockSec,
      darkSeconds: state.darkSeconds, seed: world.seed, lamps: townRecord?.lamps ?? 1, night: world.ledger.night, asks: townRecord?.asks, extraSong: state.extraSong})}, dt, townRecord);
  state.trade = trade.state;
  const getaway = noticed.events.find(event => event.type === 'wallTownVehicleKept');
  if (getaway) state.trade.ride = {id: 'escape/' + townRecord.visits + '/' + getaway.vehicle,
    kind: getaway.vehicle, at: getaway.at};
  if (trade.record?.asks && state.gateLine) {
    if (!trade.record.asks.said.includes(state.gateLine)) trade.record.asks.said.push(state.gateLine);
    delete state.gateLine;
  }
  state.asks = trade.record?.asks ?? state.asks;
  if (trade.record && JSON.stringify(trade.record) !== JSON.stringify(townRecord)) choices.push({id: 'wall/trade', effects: [{type: 'wallTown', record: trade.record}]});
  requests.push(...trade.requests); choices.push(...trade.choices); events.push(...trade.events);
  return {state, requests, choices, events, waitSeconds: waitSeconds + (noticed.waitSeconds ?? 0) + trade.waitSeconds,
    ownsUse: !!state.talk || !!state.escort || noticed.ownsUse || trade.ownsUse || kept?.ownsUse};
}
