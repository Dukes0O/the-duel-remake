import {HOME_BUILDS} from '../open/content/home-ground.js';
import {LAND} from '../scablands-names.js';
import {ROAD_NET} from '../scablands-road.js';
import {nearestOnLine, pathLength, sampleLine, sliceLine} from '../scablands-ways.js';
import {night2Point} from './night-2-sites.js';
import {freshNight1Pot, NIGHT_1_BREAKOUT, NIGHT_1_POT_RULE, stepNight1Drive} from './night-1-rule.js';
import {DAY_4_RIDER_CALLS, DAY_4_SURROUND} from './day-4-surround.js';
import {haulKnockKg, haulRattle, HAUL_RULE} from './steps/haul.js';
import {escortCarStart} from './steps/escort.js';
import {day4RoadFriend} from './day-4-rule.js';

export const GIRDER_COUNT = 4;
export const GIRDER_KG = HOME_BUILDS.tower.kg / GIRDER_COUNT;
const closeEnough = (point, place, metres = place.radius) => !!point &&
  Math.hypot(point.x - place.position.x, point.z - place.position.z) <= metres;
const locate = (id, name, at, radius = 12) => ({id, name, position: night2Point(at.x, at.z), radius});
const town = LAND.at('tin-town');
const forge = night2Point(6013, 10);
const store = locate('day-4-girder-yard', 'Forge yard', night2Point(6017, 18));
// DAY-4-ROAD-AND-RINGS: the loading ring stood 3.6 m from the plane wreck on the road's far side, so a truck that stopped in it faced the
// wreck and had to find reverse. It stood 40 m back along the road after that, and still arrived heading at the wreck's nose, so a plain
// W after loading ran the truck into the fuselage (the play-tester, 10 December 2026).
// DAY-4-PILE-AND-PROMPTS: the road now stops short of the wrecks and turns round in a bay on its open side: it runs on 24 m, swings 38 m
// across to the east and comes back 20 m, so the truck reaches the pile heading up the road, towards home, with 60 m or more of open
// ground on every side. The wrecks are not moved and stay solid.
export const PILE_BAY = Object.freeze({roadBack: 75, along: 24, across: 38, back: 20, mouth: 8});
function boneyardBay() {
  const tinRoad = [...ROAD_NET.road('tin-road').points].reverse();
  const gateRoad = ROAD_NET.road('east-road').points;
  const turn = nearestOnLine(gateRoad, tinRoad[0].x, tinRoad[0].z).along;
  const road = [...sliceLine(gateRoad, turn, pathLength(gateRoad)).reverse(), ...tinRoad];
  const roadEnd = sliceLine(road, 0, pathLength(road) - PILE_BAY.roadBack);
  const end = roadEnd.at(-1), before = roadEnd.at(-2);
  const length = Math.hypot(end.x - before.x, end.z - before.z);
  const ahead = {x: (end.x - before.x) / length, z: (end.z - before.z) / length};
  // The bay opens to the road's east side, the open one: the wrecks stand to the west and south of the road's end.
  const east = {x: ahead.z, z: -ahead.x};
  const at = (along, across) => ({x: end.x + ahead.x * along + east.x * across, z: end.z + ahead.z * along + east.z * across});
  const mouth = at(PILE_BAY.along, PILE_BAY.mouth), far = at(PILE_BAY.along, PILE_BAY.across);
  return {roadEnd, bay: [mouth, far], pile: at(PILE_BAY.along - PILE_BAY.back, PILE_BAY.across)};
}
const BAY = boneyardBay();
const pile = locate('day-4-girder-pile', 'Girders at the Boneyard', BAY.pile);
export const DAY_4_TOWER_PLACES = Object.freeze({
  'tower-west-fence': locate('tower-west-fence', 'The open west fence', night2Point(5939, 21)),
  'tower-wash': locate('tower-wash', 'The Wash', LAND.at('the-wash', 35, 30)),
  'tower-bridge-rise': locate('tower-bridge-rise', 'The rise above the bridge', LAND.at('girder-bridge', -65, 65)),
});

// DAY-4-POT-FAIR: the pot's fire on the ships road, tuned so that a careful drive keeps both lumps (the outing is kept only
// while both are alight) and a wild one does not. The road is 9.3 km. A lump's burn time is `lumpSeconds` (Night 1's own is
// 300 s; the cold's pace here is that over the factor), so at the pot's own steady 65 km/h (503 s) a lump outlasts the trip by
// more than a minute on every difficulty. An ordinary bump (about 22 km/h shed) costs `bumpHeat` heat on Medium, Easy's own
// halving of a hit takes it to half that, and Hard's `hardScale` doubles it. Ground driven faster than it is safe costs
// `roughScale` times Night 1's rate, doubled again on Hard. Easy forgives twice the bumps of Medium, Hard half.
export const DAY_4_SHIPS_POT = Object.freeze({steadyKmh: 65, ordinaryBumpKmh: 22, roadMetres: 9270,
  lumpSeconds: Object.freeze({easy: 960, medium: 780, hard: 660}), bumpScale: .3, hardScale: 2, roughScale: 1});
const NIGHT_1_LUMP_SECONDS = 100 / (NIGHT_1_POT_RULE.coldPerSecond * 6);
const shipsLumpSeconds = difficulty => DAY_4_SHIPS_POT.lumpSeconds[difficulty] ?? DAY_4_SHIPS_POT.lumpSeconds.medium;
export const day4ShipsFireSeconds = shipsLumpSeconds;
const MINUTES = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'];
export const day4ShipsWhat = difficulty =>
  `Take the pot to the ships. Its fire lasts about ${MINUTES[Math.round(shipsLumpSeconds(difficulty) / 60)]} minutes.`;
// What the job sets on the drive when it starts: the line that says how long the fire lasts, the cold's pace, the rough
// ground's rate and what a bump costs.
export const day4ShipsPot = difficulty => {
  const hard = difficulty === 'hard';
  return {what: day4ShipsWhat(difficulty), coldFactor: NIGHT_1_LUMP_SECONDS / shipsLumpSeconds(difficulty),
    roughFactor: DAY_4_SHIPS_POT.roughScale * (hard ? DAY_4_SHIPS_POT.hardScale : 1),
    hitHeatScale: DAY_4_SHIPS_POT.bumpScale * (hard ? DAY_4_SHIPS_POT.hardScale : 1)};
};

// Where the road ends: Day 3's bend by the ships, so that the ships stand in view, then SHIPS_RING_BACK metres short of it.
// DAY-4-ARRIVAL-AND-GATE: the ring (36 m across its radius) stood over the Good Hope's hull, the nearest of its solids 13 m from the ring's
// centre, so a car pulling up in it at 56 km/h could meet the hull (a drop of 17 km/h or more in one frame, which the pot counts as a
// hit). Short of the bend the hull is 61 m or more from the ring's centre, 25 m past its far edge: more than a car braking from 56 km/h needs.
const shipsBend = LAND.at('ships-in-sand', -60, 70);
export const SHIPS_RING_BACK = 66;
export {DAY_4_RIDER_CALLS, DAY_4_SURROUND};
const driveStage = (carStart, vehicle) => ({carStart, vehicle, positions: [], light: 'day', resetActors: true});
const pathRows = (points, label, spacing = 92) => sampleLine(points, spacing).map((point, index) =>
  locate(label + '/' + index, label, point, index === 0 ? 24 : 36));

// DAY-4-ROAD-AND-RINGS: where the ridge spur meets the salt road the way turns back on itself (about 140 degrees in 40 m), and
// a fast car runs wide onto the salt pan. The road is the open world's and stays as drawn; the bend is signed instead: its path
// row is named, and Imre says a word on the radio once, 450 m short of it, to a car going faster than 70 km/h.
export const DAY_4_SHIPS_BEND = Object.freeze({warnMetres: 450, minKmh: 70, name: 'Sharp bend',
  text: 'Imre on the radio: There is a sharp bend ahead. Slow down before you take it.'});
export function sharpestBend(points) {
  let best = null;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1];
    let turn = Math.abs(Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z));
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    if (!best || turn > best.turn) best = {x: b.x, z: b.z, turn};
  }
  return best;
}

export function day4ShipsStep(ledger) {
  const ridge = [...ROAD_NET.road('ridge-road').points].reverse();
  const spur = [...ROAD_NET.road('ridge-spur').points].reverse();
  const salt = ROAD_NET.road('salt-road').points;
  const branch = nearestOnLine(salt, spur.at(-1).x, spur.at(-1).z).along;
  const points = [...ridge, ...spur, ...sliceLine(salt, branch, pathLength(salt))];
  points[points.length - 1] = {...points.at(-1), x: shipsBend.x, z: shipsBend.z};
  points.splice(0, points.length, ...sliceLine(points, 0, pathLength(points) - SHIPS_RING_BACK));
  const corner = sharpestBend(points);
  const bend = {position: night2Point(corner.x, corner.z), ...DAY_4_SHIPS_BEND};
  const path = pathRows(points, 'Ships road', 110).map(row =>
    closeEnough(row.position, {position: bend.position}, 90) ? {...row, name: DAY_4_SHIPS_BEND.name} : row);
  const start = escortCarStart(path, -4, 2);
  const feud = Math.max(0, ['Watching', 'Raiding', 'Hunting', 'War party'].indexOf(ledger.feud));
  const groups = feud < 2 ? 1 : 2;
  const ambushes = [0.36, .68].slice(0, groups).flatMap((share, index) => {
    const before = sliceLine(points, pathLength(points) * share, pathLength(points) * share + 12);
    const at = before[0], end = before.at(-1);
    const angle = Math.atan2(end.x - at.x, end.z - at.z);
    return Array.from({length: 2 + Number(feud >= 2)}, (_, rider) => {
      const side = rider % 2 === 0 ? -1 : 1;
      return {id: 'day-4-ships-rider-' + index + '-' + rider, renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy', health: 100,
        start: {position: night2Point(at.x + Math.cos(angle) * side * 62 + rider * 12,
          at.z - Math.sin(angle) * side * 62)}, stationSide: side};
    });
  });
  const friend = day4RoadFriend(ledger);
  const turnout = sliceLine(points, pathLength(points) * .36, pathLength(points) * .36 + 1)[0];
  const roadFriend = friend && {...friend, position: night2Point(turnout.x + 16, turnout.z + 14)};
  const stage = driveStage(start, null);
  if (roadFriend) stage.positions.push(roadFriend);
  return {id: 'ships-drive', kind: 'day-4-ships', then: 'kiln-count', path, destination: path.at(-1),
    ...day4ShipsPot('medium'), bend, potOnCar: true, pot: {...freshNight1Pot(), lumps: 2},
    waitingActors: ambushes, chapterStage: stage, roadFriend, stopAtDestination: true};
}

export function stepDay4Ships(step, state, view, dt) {
  const result = stepDay4ShipsRule(step, state, view, dt);
  const priorPot = state.pot ?? step.pot;
  if (result.state.pot.lumps < priorPot.lumps) {
    const knocked = result.state.pot.joltCount > priorPot.joltCount;
    const rough = ['river-bed', 'scab-plates'].includes(view.groundRegion);
    const safeKmh = rough ? Math.min(view.safeKmh ?? Infinity, 45) : view.safeKmh ?? Infinity;
    const cause = knocked ? 'the bumps knocked the heat out of it'
      : Math.abs(view.speedKmh ?? 0) > safeKmh ? 'we drove too fast over rough ground'
        : 'the cold took the last of its heat';
    const text = (result.state.pot.lumps ? 'A lump in the pot has gone out because ' : 'The pot has gone out because ') + cause + '.';
    result.events = [...(result.events ?? []).filter(event => !(event.type === 'night1Cue' && event.cue === 'night.one.grey')), {type: 'day4PotLost', text, cue: 'night.one.grey'}];
  }
  const bend = step.bend;
  if (!bend || state.bendWarned || !view.carPosition || result.complete) return result;
  if (!closeEnough(view.carPosition, bend, bend.warnMetres) || Math.abs(view.speedKmh ?? 0) < bend.minKmh) return result;
  return {...result, state: {...result.state, bendWarned: true},
    events: [...(result.events ?? []), {type: 'day4Bend', text: bend.text, cue: 'arena.tell'}]};
}

function stepDay4ShipsRule(step, state, view, dt) {
  const riders = (view.actors ?? []).filter(actor => actor.id.startsWith('day-4-ships-rider-') && actor.health > 0);
  const raid = riders.filter(actor => closeEnough(view.carPosition, actor, DAY_4_SURROUND.boxMetres));
  const slow = Math.abs(view.speedKmh ?? 0) < DAY_4_SURROUND.slowKmh;
  const boxed = (state.boxed ?? 0) + (raid.length >= 2 && slow ? dt : -(state.boxed ?? 0));
  const slowSeconds = slow ? (state.slowSeconds ?? 0) + dt : 0;
  const awake = riders.filter(actor => actor.pursuing !== false && closeEnough(view.carPosition, actor, DAY_4_SURROUND.awakeMetres));
  const closingIn = !step.breakingOut && slow && slowSeconds >= DAY_4_SURROUND.slowSeconds && (state.closingIn === true || awake.length >= 2);
  const called = [...(state.riderCalls ?? [])], calls = [];
  for (const actor of riders) {
    const group = Number(actor.id.split('-')[4]);
    if (actor.pursuing === true && !called.includes(group) && DAY_4_RIDER_CALLS[group]) {
      called.push(group);
      calls.push({type: 'day4Riders', group, text: DAY_4_RIDER_CALLS[group], cue: 'world.ashmen.horn'});
    }
  }
  const drive = stepNight1Drive(step, state, view, dt);
  if (calls.length) drive.events = [...(drive.events ?? []), ...calls];
  const next = {...drive.state, boxed, slowSeconds, closingIn, riderCalls: called};
  const trapped = step.breakingOut && state.boxedAt && closeEnough(view.carPosition, state.boxedAt, 72);
  next.trapSeconds = trapped ? (state.trapSeconds ?? 0) + dt : 0;
  const lostEscape = next.trapSeconds >= NIGHT_1_BREAKOUT.deadlineSeconds;
  next.aidCleared = state.aidCleared || Boolean(state.aid && next.trapSeconds >= 6);
  const wrecked = view.combatWrecking === true || lostEscape;
  if (wrecked || !next.pot.lumps) return {...drive, state: next, complete: true, goto: 'kiln-count',
    events: [{type: 'day4Ships', wrecked}]};
  if (!step.breakingOut && boxed >= 3.5) {
    const boxedAt = {position: {...view.carPosition}};
    const helper = step.roadFriend && closeEnough(view.carPosition, step.roadFriend, 120) ? step.roadFriend : null;
    return {...drive, state: {...next, boxedAt}, complete: true, goto: 'ships-surround',
      events: [{type: 'day4Boxed', helper, state: {...next, boxedAt}}]};
  }
  if (!drive.complete) return {...drive, state: next};
  const delivered = next.pot.lumps === 2;
  return {...drive, state: next, goto: delivered ? 'ships-thanks' : 'kiln-count', events: [{type: 'day4Ships', delivered}]};
}

export const GATE_PASS_METRES = 10;
export function day4GirdersStep() {
  const roadRows = pathRows(BAY.roadEnd, 'Boneyard road', 105);
  // DAY-4-ARRIVAL-AND-GATE: on the way home this point (22 m inside the gate) shows the truck the way through. It once passed at
  // 24 m, with the truck still at the gate's mouth, and the marker then swung to the forge ring and drew a 6.5 m flatbed across the
  // gate's east post. Passed at 10 m, the truck is 12 m inside, tail clear of the gate, before it turns for the ring.
  roadRows[0] = {...roadRows[0], radius: GATE_PASS_METRES};
  const bayRows = BAY.bay.map((point, index) => locate('Boneyard road/bay-' + index, 'Boneyard road', point, 24));
  const pileRow = locate('Boneyard road/pile', 'Boneyard road', pile.position, 36);
  const towardBoneyard = [...roadRows, ...bayRows, pileRow];
  // Home, the marker leads from the pile straight up the road, not back round the bay's turn. The road's last point lies beside the bay.
  const towardHome = [pileRow, ...roadRows.slice(0, -1).reverse()];
  const start = {...escortCarStart(towardBoneyard, -15, 5), ...night2Point(town.x - 25, town.z + 120)};
  return {id: 'haul-girders', kind: 'day-4-girders', then: 'raise-tower', what: 'Drive the flatbed to the Boneyard.',
    pile, drop: store, path: towardBoneyard, home: towardHome, maxKg: HOME_BUILDS.tower.kg, chapterStage: driveStage(start, 'flatbed')};
}

// DAY-4-HAUL-MARKER: the marker shows the road point after the one nearest the truck, never one behind the point it
// shows already, so a truck that cuts across the flats picks the road up again where it rejoins it. The road's last
// point is passed only inside its own radius: on the way home that point lies just inside Tin Town's gate, and the
// yard beyond the fence is shown only once the truck is through. path.length means the pile or the yard.
// The nearest point is looked for along the whole road (DAY-4-HAUL-AND-TOWER, 7 December 2026): looked for only from
// the point shown onward, that point was the nearest while the truck was short of it, and the marker ran to the end of
// the road one point a game step.
function routeIndex(path, index, player) {
  if (!player || index >= path.length) return index;
  let nearest = 0, best = Infinity;
  for (let i = 0; i < path.length; i++) {
    const metres = Math.hypot(player.x - path[i].position.x, player.z - path[i].position.z);
    if (metres < best) { best = metres; nearest = i; }
  }
  const next = Math.max(index, Math.min(nearest + 1, path.length - 1));
  return next === path.length - 1 && closeEnough(player, path[next]) ? path.length : next;
}

export function day4HaulLine(step, state) {
  if (state.loaded === GIRDER_COUNT) return 'Take all four girders to the forge. Drive slowly over rough ground.';
  if (state.dropped?.length) return state.backAtForge
    ? 'Go back for the missing girders, or use Interact here to leave them on the road.'
    : 'A girder fell off. Go back and stop beside it to load it again.';
  if (state.atPile) return 'Hold still while the four girders are loaded.';
  // A truck that moved off with only some on board is told to come back to the ring, not to drive to the Boneyard.
  return state.picked > 0 ? 'Stop in the ring at the Boneyard to load the rest of the girders.' : step.what;
}

// What the screen says when a girder comes off. Plain full sentences.
export const GIRDER_KNOCKED_TEXT = 'A hard knock threw a girder off. Slow down before the bumps.';
export const GIRDER_SHAKEN_TEXT = 'The rough ground shook a girder loose. Slow down on it.';

export function stepDay4Girders(step, state, view, dt) {
  const here = view.carPosition, kmh = Math.abs(view.speedKmh ?? 0);
  const stopped = !view.onFoot && kmh < HAUL_RULE.stillKmh;
  const atPile = stopped && closeEnough(here, step.pile);
  const backAtForge = stopped && closeEnough(here, step.drop);
  let {loaded = 0, dropped = [], picked = 0, rattle = 0, time = 0, index = 0} = state;
  const events = [];
  const recover = dropped.findIndex(place => closeEnough(here, place));
  const loading = atPile && picked < GIRDER_COUNT || stopped && recover >= 0;
  time = loading ? time + dt : 0;
  if (loading && time >= HAUL_RULE.liftSeconds) {
    time = 0;
    loaded++;
    if (atPile && picked < GIRDER_COUNT) picked++;
    else dropped = dropped.filter((_, i) => i !== recover);
    events.push({type: 'day4GirderLoaded', cue: 'world.bellows.load'});
  }
  if (!stopped && loaded > 0 && here) {
    const kg = loaded * GIRDER_KG;
    // DAY-4-ARRIVAL-AND-GATE: a drive at the ground's own safe speed shakes nothing loose. Rattle gathers only from the speed above it,
    // by the square of that share of the speed, so plates at 38 to 55 km/h (safe to 50) cost nothing and a flat-out run still does.
    const over = view.safeKmh === undefined ? kmh : Math.max(0, kmh - view.safeKmh);
    if (over > 0) rattle += haulRattle({roughness: view.roughness, kmh, loadKg: kg, dt, difficulty: view.difficulty}) * (over / kmh) ** 2;
    const knocked = view.severeHit || haulKnockKg(kg, view.hitKmh, view.difficulty) > 0;
    if (knocked || rattle >= HAUL_RULE.rattleLimit) {
      loaded--;
      rattle = 0;
      dropped = [...dropped, locate('girder-' + (state.drops ?? 0), 'Dropped girder', here, 8)];
      events.push({type: 'day4GirderDropped', cue: 'vehicle.crush', text: knocked ? GIRDER_KNOCKED_TEXT : GIRDER_SHAKEN_TEXT});
    }
  }
  const next = {...state, loaded, dropped, picked, rattle, time, atPile, backAtForge, loadKg: loaded * GIRDER_KG,
    outingSeconds: (state.outingSeconds ?? 0) + dt,
    shedKg: dropped.length * GIRDER_KG, drops: (state.drops ?? 0) + Number(events.some(event => event.type === 'day4GirderDropped'))};
  if (backAtForge && picked === GIRDER_COUNT && loaded === GIRDER_COUNT) {
    events.push({type: 'day4GirdersHome'});
    return {state: next, complete: true, events};
  }
  if (view.combatWrecking || backAtForge && picked > 0 && loaded < GIRDER_COUNT && view.interact) {
    events.push({type: 'day4GirdersLost', wrecked: view.combatWrecking === true});
    return {state: next, complete: true, events, goto: 'kiln-count'};
  }
  const route = picked < GIRDER_COUNT ? step.path : step.home ?? [...step.path].reverse();
  if ((state.picked ?? 0) < GIRDER_COUNT && picked === GIRDER_COUNT) index = 0;
  index = routeIndex(route, index, here);
  // On the way out the road ends at the pile itself, so its last point already shows the pile by name.
  const end = picked < GIRDER_COUNT ? step.pile : step.drop;
  const atEnd = index >= route.length || index === route.length - 1 && closeEnough(end.position, route[index], 1);
  const target = dropped[0] ?? (atEnd ? end : route[index]);
  return {state: {...next, index}, complete: false, events, requests: [{type: 'marker', place: target}]};
}

const TOWER_HOLD_SECONDS = 3;
export const DAY_4_CRANE_CAMERA = Object.freeze({position: Object.freeze({x: 6001, y: 8.5, z: 16}),
  target: Object.freeze({x: 6015.7, y: 4.6, z: 1.7}), fov: 54});

export function day4CraneStep() {
  const footing = night2Point(6014, .9);
  // DAY-4-SCREENS: the three watchers stand in a row across the view, 3.4 to 3.8 m apart, south of the sector the crane's arm
  // sweeps (8 m from its mast, between bearings -43 and +8 degrees; the frame lies in the sector from -60 to -106), so that
  // each shows plainly and none stands in the frame's way. The camera looks between the standing tower and the crane's
  // mast, so the tower stands under the hook at the middle of the picture, not at its left edge.
  const witnesses = [
    ['cinder', night2Point(6017.9, 9.6)], ['odessa', night2Point(6021, 11.1)], ['moss', night2Point(6024.7, 11.8)],
  ].map(([id, position]) => ({id, position, yaw: Math.atan2(footing.x - position.x, footing.z - position.z)}));
  // The tower goes up where Tin Town's standing folk keep their row, so they are away from the yard while it is raised
  // (`townFolkAway`, read by src/world/brand-auntie.js); the three named watchers stand clear (DAY-4-HAUL-AND-TOWER).
  return {id: 'raise-tower', kind: 'day-4-crane', then: 'kiln-count', stationary: true, townFolkAway: true,
    what: 'Work the forge crane to raise the tower.', craneControls: true,
    chapterStage: {...driveStage({...forge, heading: 0}, null), positions: witnesses},
    sceneCamera: DAY_4_CRANE_CAMERA};
}

// DAY-4-SCREENS: the crane's three lines name the keys from the player's own bindings (`keys`, read by the hud as the car's
// interact, steer-right and throttle, so a pad's button or a wheel's pedal is named when that is what is plugged in) and say
// what each does and how long it takes: the swing takes 2.6 s of steering right and stays where it stops, the lift 4.2 s
// of throttle, and the frame must then stand for three seconds. With no names to give, the lines name the controls and no key.
export const DAY_4_CRANE_SWING_SECONDS = 2.6, DAY_4_CRANE_LIFT_SECONDS = 4.2;
export function day4CraneLine(state, keys = null) {
  if (!state.hooked) return keys ? `Press ${keys.hook} to hook the tower frame.` : 'Use your car\u2019s interact control to hook the tower frame.';
  if ((state.slew ?? 0) < 1) return (keys ? `Hold ${keys.swing} to swing the frame to the right, over its footings. `
    : 'Steer right to swing the frame to the right, over its footings. ') +
    'The swing takes about three seconds, and the frame stays where it stops.';
  return state.lift === 1 ? '' : (keys ? `Hold ${keys.lift} to raise the frame. ` : 'Hold the accelerator to raise the frame. ') +
    'It takes about four seconds, and then it has to stand for three.';
}

export function stepDay4Crane(step, state, view, dt) {
  const hooked = state.hooked || view.interact === true;
  const {steer = 0, throttle = 0} = view.controls ?? {};
  const slew = hooked ? Math.min(1, (state.slew ?? 0) + Math.max(0, steer) * dt / DAY_4_CRANE_SWING_SECONDS) : 0;
  const before = state.lift ?? 0;
  const raisePerSecond = Math.max(0, throttle) / DAY_4_CRANE_LIFT_SECONDS;
  const lift = slew >= 1 ? Math.min(1, before + raisePerSecond * dt) : 0;
  const stood = lift === 1 && before < 1;
  // Only time spent fully upright counts toward the camera hold.
  const hold = stood ? Math.max(0, dt - (1 - before) / raisePerSecond) : lift === 1 ? (state.hold ?? 0) + dt : 0;
  const complete = hold >= TOWER_HOLD_SECONDS;
  const events = [];
  if (stood) events.push({type: 'day4Cue', id: 'tower-upright', cue: 'story.tower.raised'});
  if (complete) events.push({type: 'day4TowerRaised'});
  return {state: {hooked, slew, lift, hold}, complete, events};
}

export function day4GasRoad(step, ledger, id, then) {
  const plated = ledger.marks.includes('bess-plated');
  const speed = plated ? Math.min(step.speed, 28 / 3.6) : step.speed;
  return {...step, id, then, speed, plated, actor: {...step.actor, speed},
    chapterStage: {...step.chapterStage, vehicle: null}};
}
