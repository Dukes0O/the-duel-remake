import {makeRng} from '../../rng.js';
import {night2Point, NIGHT_2_SITES as town} from './night-2-sites.js';
import {NIGHT_1_SITES} from './night-1.js';
import {LAND} from '../scablands-names.js';
import {ROAD_NET} from '../scablands-road.js';
import {nearestOnLine, pathLength, roadWay, sampleLine, sliceLine} from '../scablands-ways.js';
import {mesaExit, mesaMouth} from './day-3-mesa-rule.js';
import {fieldBattleJob, FIELD_BATTLE_GAP_METRES} from './gas-run.js';
import {escortCarStart, escortTruckStart} from './steps/escort.js';
import {townRaidStep, TOWN_RAID_SITES} from './town-raid.js';
import {NIGHT_5_LAST_SCENES as scenes, night5ColdNight, night5ColdTown, night5LastAidLines, night5Surround,
  potEmbers} from '../../story/scenes/night-5.js';
import {chooseLastNightEnding, coldRoadEmbers, decideLastNight, finishLastNight, finishLastNightFight,
  lastNightFightStart, seeLastNightChoices, startLastNight} from './night-5-last-rule.js';

const FURNACE = 'old-smoke-furnace';
const BESS = 'big-bess';
const east = ROAD_NET.road('east-road').points;
const gate = town.gateOutside.position;
const hearth = town.hearthApproach.position;
const gateAlong = nearestOnLine(east, gate.x, gate.z).along;
const roadStartAlong = gateAlong - 2790;
const roadEndAlong = gateAlong - 20;
const roadAt = along => sliceLine(east, along, along + .05)[0];
const onRoad = (point, id = 'long-cold-road') => ({id, position: {...point, y: 0}, radius: 36});
const at = point => point.position ?? point;
const raise = (point, metres) => ({...point, y: (point.y ?? 0) + metres});
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const turn = (point, heading, side, forward) => night2Point(
  point.x + Math.cos(heading) * side + Math.sin(heading) * forward,
  point.z - Math.sin(heading) * side + Math.cos(heading) * forward);
const near = (point, x, z) => night2Point(point.x + x, point.z + z);
const pose = (position, target) => ({...position, heading: facing(position, target)});
const person = (id, position, yaw, extra = {}) => ({id, position, yaw, ...extra});
const oldSmoke = (position, yaw, action) => person('old-smoke', position, yaw, {action});
const boy = (position, yaw, action) => person('clinkers-boy', position, yaw, {action});
const stage = (positions, footStart = null, carStart = null, resetActors = true) => ({positions, footStart, carStart, resetActors});
const talk = (id, scene, then, extra = {}) => ({id, kind: 'talk', scene, then, ...extra});
const cut = (position, target, fov = 51) => ({position, target, fov, keepFrame: true});
const lamp = (point, intensity = 25) => ({...raise(point, 1.3), intensity});
// NIGHT-5-ENDING-PAGES: a view from `eye` (at `eyeHeight`) aimed so that the ground at `subject` falls a little below the middle of the picture. The ending's panel
// takes the lower third of the screen, so the people, the pot and the fire stand in the upper part, above it, whole.
const lowFrame = (eye, subject, eyeHeight = 1.6, fov = 51) => {
  const d = Math.hypot(subject.x - eye.x, subject.z - eye.z), pitch = Math.atan2(eyeHeight, d) - 1.5 * Math.PI / 180;
  return cut(raise(eye, eyeHeight), raise(subject, eyeHeight - d * Math.tan(pitch)), fov);
};
const cue = (job, id, key, position) => job.requests.push({type: 'chapterCue', id, cue: key, position});
const cinder = () => person('cinder', near(hearth, -1, 2.4), Math.PI);
const auntie = () => person('auntie-solder', near(hearth, 1.1, 1.8), Math.PI);
const byHearth = () => pose(hearth, near(hearth, 1.1, 1.8));
// The fence's six: Tin Town's cook and porter, and the line of families who queued on Day 4 (the man, the woman, the
// child and the old woman), standing a watch with their pans and poles. The six places are as they were.
const LINE = ['day-4-family-1', 'day-4-family-2', 'day-4-family-4', 'day-4-family-3'];
const families = () => Array.from({length: 6}, (_, i) => {
  const ids = ['tin-cook', 'tin-porter', ...LINE];
  return person(ids[i], near(town.westGap.position, 4 + i * 1.6, 2 + i % 2), Math.PI / 2, i > 1 ? {watch: 'fence'} : {});
});
// The four behind the others at the hearth when the town is held. When the line stood the fence, the line comes in from
// it as a group, the pole and pans still in hand: the man on the right, the child in front, the old woman behind the
// child, where the ending's camera sees her over the child's head, and the woman on the left. When the line did not
// stand the fence, Tin Town's cook and porter and two Walkers stand there.
const HEARTH_LINE = ['day-4-family-1', 'day-4-family-4', 'day-4-family-3', 'day-4-family-2'];
const hearthFour = stoodFence => (stoodFence ? HEARTH_LINE : ['tin-cook', 'tin-porter', 'walker-1', 'walker-2']).map((id, i) =>
  person(id, near(hearth, 2.9 - i * 1.45, 3.8 + i % 2), Math.PI / 2, stoodFence ? {watch: 'ease'} : {}));

function stillFurnace(position, heading) {
  return {id: FURNACE, path: [onRoad(position)], position, heading, speed: 0, health: 3};
}

function riders(prefix, start, heading, sides) {
  return sides.map((side, index) => ({id: prefix + '-' + (index + 1), renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy', health: 100,
    lastNightRider: true, heading, start: onRoad(turn(start, heading, side, (index % 2) * 12 - 4))}));
}

function atGateOffer(walking = false) {
  const point = roadAt(gateAlong - 39);
  const approach = near(point, -4, -3);
  const visitor = near(point, -3, -1);
  const origin = near(point, -3.9, -5.2);
  const ashRider = walking ? person('last-pot-rider', origin, facing(origin, visitor),
    {figure: 'clinker-folk', action: 'walk', path: [visitor]}) :
    person('last-pot-rider', visitor, facing(visitor, approach), {figure: 'clinker-folk', action: 'show-hands'});
  return {actor: stillFurnace(point, facing(point, gate)),
    camera: cut(raise(approach, 1.6), raise(point, 1.2), 53), sceneLight: lamp(visitor),
    ...(!walking && {pot: near(visitor, .4, -.7), potHeat: 0}), chapterStage: stage([ashRider])};
}

// NIGHT-5-ROADS: Moss talks the East Road. Each line is one whole sentence with one job (Kyle's rule for spoken lines).
export const ROAD_WATCH = Object.freeze({behindLineId: 'night-5-road-behind', behindAgainLineId: 'night-5-road-behind-again', ridersLineId: 'night-5-road-riders-on-bess',
  ridersAgainLineId: 'night-5-road-riders-on-bess-again'});
export const ROAD_WATCH_CAPTIONS = Object.freeze({
  [ROAD_WATCH.behindLineId]: 'Moss: Bess is falling behind, so get back to her before the furnace finds her.',
  [ROAD_WATCH.behindAgainLineId]: 'Moss: You are a long way ahead of Bess, so turn round and go back to her.',
  [ROAD_WATCH.ridersLineId]: 'Moss: There are riders on Bess, so drive at them before they burn her down.',
  [ROAD_WATCH.ridersAgainLineId]: 'Moss: More riders are on Bess, so drive at them.',
});

export function night5RoadBattle(chapter) {
  const {aid} = chapter.lastNight;
  const {halfLost} = lastNightFightStart(chapter, 'road');
  const from = halfLost ? roadEndAlong - 310 : roadStartAlong;
  const endOfRoad = sliceLine(east, from, roadEndAlong);
  const points = halfLost ? sampleLine(endOfRoad, 75) : endOfRoad;
  const length = pathLength(points);
  const road = points.map((point, index) => onRoad(point, 'night-5-furnace-route-' + index));
  const rng = makeRng(chapter.ledger.seed + 19);
  const base = fieldBattleJob({runs: chapter.ledger.seed}).steps[0];
  const comesOutAtMetres = halfLost ? 38 : 620;
  const furnaceActor = {...base.furnaceActor, path: road, battle: {...base.furnaceActor.battle, comesOutAtMetres,
    startMetres: Math.max(0, comesOutAtMetres - FIELD_BATTLE_GAP_METRES)}};
  const carStart = escortCarStart(road);
  const health = halfLost ? 45 : 100;
  const speed = halfLost ? 6 : base.speed;
  const ambushes = [0.33, 0.66, 0.85].map((share, index) => {
    const point = roadAt(from + length * share + rng.int(-10, 10));
    return {id: 'night-5-road-riders-' + index, place: onRoad(point), count: index === 1 && aid.tunnel !== 'ash-men' ? 2 : 3};
  });
  if (aid.tunnel === 'friends') ambushes.splice(1, 1);
  return {...base, id: 'last-road', then: 'last-summary', path: road, destination: road.at(-1), carStart, speed,
    what: 'Follow Big Bess. Ram the glowing door, or shoot it while it glows.', roadWatch: ROAD_WATCH,
    startLineId: null, raidLineId: null, giveUpLineId: null, restLineId: null,
    actor: {...base.actor, health, speed, plated: aid.bess, path: road, start: escortTruckStart(road, 12)}, furnaceActor, ambushes,
    roadRiders: riders('long-cold-furnace-rider', roadAt(from + comesOutAtMetres - 60),
      carStart.heading, aid.tunnel === 'friends' ? [-9] : [-9, 9]),
    arrival: {battle: {furnaceId: FURNACE, wonLineIds: [], arrivedLineIds: []}},
    chapterStage: stage([], null, carStart),
    ...(aid.ships && !halfLost && {furnaceWatch: {position: roadAt(from + comesOutAtMetres - 8), secondsEarly: 60}}),
  };
}

export function night5TownBattle(chapter) {
  const {aid, favourUsed} = chapter.lastNight;
  const {halfLost} = lastNightFightStart(chapter, 'town');
  const {hearth: heat, lamps, fewerRaiders, boyAtMidnight} = chapter.midnight;
  const initialLamps = halfLost ? lamps.slice(0, Math.floor(lamps.length / 2)) : lamps;
  const westGate = boyAtMidnight === 'open-west-gate'
    ? {id: 'last-west-gate', position: town.westGap.position, radius: 4} : null;
  const step = townRaidStep({ledger: chapter.ledger, litLamps: initialLamps, seconds: 300, skipDusk: true, allowOffer: false,
    earlyRaid: true, towerKeepers: aid.keepers, westGate, towerDefence: aid.towers.length ? true : null});
  step.id = 'last-town';
  step.then = 'last-summary';
  step.count = Math.max(4, step.count + 2 - fewerRaiders);
  if (step.towerDefence && step.tower) step.initialLamps[step.tower.lamp] = true;
  step.lastNight = {hearthLow: heat.low, hearthLit: heat.burned > 0, boyAtMidnight, walkers: aid.walkers || favourUsed,
    runner: aid.dace, familyFence: aid.families ? families().map(person => person.position) : [], favour: !!aid.favour && !favourUsed, favourUsed,
    noRoadHelp: !aid.holdsRoad, towerDefence: aid.towers.length > 0};
  const cast = [...step.storyPeople.filter(row => aid.dace ? row.id !== 'dace' : true),
    ...(aid.dace ? [person('dace', near(TOWN_RAID_SITES.hearth.position, -2.1, 1.8), Math.PI / 2)] : []),
    ...(boyAtMidnight ? [boy(near(town.pump.position, 1.8, 1.8), Math.PI)] : []),
    ...(aid.families ? families() : []),
  ];
  if ((aid.walkers || favourUsed) && !cast.some(row => row.id === 'rell')) cast.push(person('rell', near(town.pump.position, 3, -2), 0));
  step.storyPeople = cast;
  if (aid.bess) {
    const point = near(town.gateOutside.position, -3, -4);
    step.actor = {id: BESS, path: [onRoad(point)], position: point, speed: 0, health: 100,
      heading: Math.PI / 2, plated: true};
  }
  return step;
}

const havens = () => ({
  walkers: {name: 'the Walkers’ camp', point: town.camp.position, person: 'rell'},
  dot: {name: 'Dot’s oven', point: NIGHT_1_SITES.oven.position, person: 'dot'},
  ships: {name: 'the ships', point: LAND.at('ships-in-sand', 8, 18), person: 'captain-imre', figure: 'walker-3'},
  yard: {name: 'the Scrapdome yard', point: NIGHT_1_SITES.yard.position, person: 'cinder'},
});

// NIGHT-5-LAST-NIGHT-MENDS item 5: a cold night's first picture is a line ahead of its words if the hearth burns while Auntie Solder says it
// is out. A picture may name the line the hearth is lit from (`hearthLitFromLine`, counted from 1 as the talk shows its lines); before it, and
// on a still that has no lines, the hearth is cold ash with only the pot's glow, and once the talk is over it is lit.
export const COLD_HEARTH_LIGHT = 3;
export function hearthColdNow(step, job) {
  const from = step?.hearthLitFromLine;
  if (!from || job?.done) return false;
  const screen = job?.stepState?.screen;
  return !screen || (screen.history?.length ?? 0) < from;
}

// NIGHT-5-COLD-ENDING: the pot's glow for what it holds. One lump is a dull red; a full store is as bright as the kiln.
export const potGlow = count => Math.min(.92, .2 + .28 * (count - 1));
// NIGHT-5-COLD-ENDING round 5: the light the pot throws on the ground follows its count. One ember is a small, dim red glow just round
// the pot; two are a little wider and warmer; more go on warming and widening, to a cap. (`color` and `distance` are read by the scene's lamp.)
const lerpColour = (from, to, share) => [16, 8, 0].reduce((sum, shift) =>
  sum | Math.round(((from >> shift) & 255) + (((to >> shift) & 255) - ((from >> shift) & 255)) * share) << shift, 0);
export const potLight = (point, count) => {
  const share = Math.min(1, Math.max(0, (count - 1) / 3));
  return {...raise(point, .5), intensity: 1.9 + 3.4 * Math.min(count - 1, 3),
    color: lerpColour(0xff3a14, 0xffa04a, share), distance: 3.2 + 1.8 * Math.min(count - 1, 3)};
};
const capital = words => words[0].toUpperCase() + words.slice(1);
const takeTo = (count, haven) => 'Take ' + potEmbers(count) + ' to ' + haven.name + '.';
const reached = (count, haven) => capital(potEmbers(count)) + ' reached ' + haven.name + '.';

function coldEscape(chapter) {
  const haven = havens()[chapter.lastNight.coldRoad];
  const count = coldRoadEmbers(chapter);
  const start = roadAt(gateAlong - 20);
  const way = roadWay(start, haven.point, {reach: 650}) ?? [start, haven.point];
  const checkpoints = sampleLine([start, ...way, haven.point], 105);
  const path = checkpoints.slice(1).map((point, index) => ({...onRoad(point, 'last-lump-' + index), radius: 42}));
  const from = night2Point(start.x, start.z);
  const carStart = pose(from, at(path[0]));
  const last = path.at(-1);
  last.name = haven.name;
  const point = night2Point(haven.point.x, haven.point.z);
  // NIGHT-5-COLD-ENDING round 3: the Scrapdome yard is only drawn for a job that says `yard` (Night 1), and the arrival there stood
  // on open ground under the night sky. A road that ends at the yard has the yard drawn for all of its steps (drawing only; its
  // walls are not made solid for this road).
  const yard = haven.person === 'cinder' ? {showYard: true} : {};
  return [
    {id: 'cold-road', kind: 'night-5-escape', then: 'cold-arrive', path, what: takeTo(count, haven), ...yard,
      chapterStage: stage([], null, carStart), waitingActors: riders('last-lump-rider', from, carStart.heading, [-26, 26, 35, -35]),
      ember: {start: 100}, braziers: []},
    talk('cold-surround', night5Surround(count), 'cold-reserve', {...yard, camera: cut(raise(near(from, 3, 5), 1.5), raise(from, .9)),
      chapterStage: stage([person('clinker', near(from, 0, 2), Math.PI)], pose(near(from, 0, 4), from))}),
    talk('cold-reserve', scenes.reserve, 'cold-arrive', {...yard, sceneLight: lamp(from),
      chapterStage: stage([person('cinder', near(from, -1, 2), Math.PI)], pose(near(from, 0, 4), from))}),
    {id: 'cold-arrive', kind: 'night-5-action', action: 'still', stationary: true, then: 'cold-card', seconds: 4,
      what: reached(count, haven), pot: point, potHeat: potGlow(count), potEmbers: count, sceneLight: potLight(point, count), ...yard,
      camera: cut(raise(near(point, 1.8, -4), 1.6), raise(point, .9)),
      // The car is left behind the camera: the road ended on the pot's own spot, and a car burning from its damage there
      // read as a bonfire standing on the one ember.
      chapterStage: stage([person(haven.person, near(point, .9, 1.1), Math.PI, {figure: haven.figure})], null,
        pose(near(point, 4.5, -11), point))},
    coldCard(chapter),
  ];
}

// NIGHT-5-COLD-ENDING round 3: "The cold town" card stands on the cold town itself, the dead hearth in Tin Town with Auntie
// Solder beside it and the pot as the count leaves it (the same picture as the ending's own opening still, at night).
function coldCard(chapter) {
  const count = coldRoadEmbers(chapter), spot = near(hearth, -1.5, 1.4);
  return {id: 'cold-card', kind: 'night-5-action', action: 'still', stationary: true, then: 'done', seconds: 1,
    what: 'The hearth stays cold tonight.', pot: spot, potHeat: potGlow(count), potEmbers: count, sceneLight: potLight(spot, count), deadHearth: true,
    // The result panel sits in the lower third (NIGHT-5-ENDING-PAGES), so the picture is framed high: the hearth, Auntie Solder and the
    // pot all stand in the lower half, under it, with Auntie and the pot to one side so that the hearth's grate of ash is in the open.
    camera: lowFrame(near(hearth, 2.2, 10.2), near(hearth, .6, 1.2), 2.0, 44),
    // Tin Town's hearth and shacks are drawn only while the car is near them, so the car comes back to the town too, parked behind
    // the camera (as at the arrival).
    chapterStage: stage([person('auntie-solder', near(hearth, -2.7, 1.5), .2)], null, pose(near(hearth, 5.6, 17), hearth))};
}

// Once the pot is handed down, only Cinder's kept-back ember goes on: the rest of the road and its arrival say so.
function retellColdRoad(chapter, job) {
  const haven = havens()[chapter.lastNight.coldRoad];
  const count = coldRoadEmbers(chapter);
  for (const row of [...job.steps]) {
    if (row.id === 'cold-breakout') put(job, {...row, what: takeTo(count, haven)});
    if (row.id === 'cold-arrive') put(job, {...row, what: reached(count, haven), potHeat: potGlow(count), potEmbers: count});
    if (row.id === 'cold-card') put(job, coldCard(chapter));
  }
}

// The town's people at the hearth on the morning of a cold night, wrapped in blankets (NIGHT-5-COLD-ENDING).
const wrapped = point => [
  person('tin-cook', near(point, -3.9, 1.1), facing(near(point, -3.9, 1.1), near(hearth, 0, -2)), {wrap: 'rust'}),
  person('tin-child', near(point, 3.1, 1.7), facing(near(point, 3.1, 1.7), near(hearth, 0, -2)), {wrap: 'grey'}),
  person('tin-porter', near(point, -2.6, 2.6), facing(near(point, -2.6, 2.6), near(hearth, 0, -2)), {wrap: 'olive'}),
];

function endingPicture(chapter) {
  const ending = chapter.lastNight.ending;
  const quiet = ending === 'alone';
  const shared = ending === 'shared-fire';
  const coldTown = ending === 'cold-town';
  const coldNight = ending === 'cold-night';
  const point = hearth;
  // Alone: Auntie Solder by the lit hearth with nobody else at it, the camera in front of her so the hearth and the town's
  // huts stand behind her (NIGHTS-THINGS). Shared fire: Old Smoke asleep on a low stool in the hearth's light. The hearth
  // burns behind them (`hearthEmbers`, at least half a fire, read by the scene's forge).
  // NIGHT-5-COLD-ENDING. The cold town: night at the dead hearth (no `hearthEmbers`, so the forge has no fire), Auntie Solder
  // beside it and the pot at her feet glowing for what it holds. A cold night: grey dawn, the lamps still out, Cinder beside
  // the kiln's pot and a fire caught in the hearth (two embers' worth: the forge's own flames are lit only from about one and a half), and three of the town's people close round it in blankets.
  const listener = near(point, coldTown ? 1.9 : coldNight ? 4.2 : quiet ? 2.4 : 3.7, coldTown ? 4.6 : coldNight ? 7.4 : quiet ? 5.6 : 7);
  const cast = coldTown ? [person('auntie-solder', near(point, .9, 1.4), .45)]
    : coldNight ? [auntie(), person('cinder', near(point, -1.1, 1.1), 2.6), ...wrapped(point)]
    : quiet ? [person('auntie-solder', near(point, 1.1, 1.8), .35)]
    : shared ? [auntie(), {...oldSmoke(near(point, -1.4, 1.45), .9, 'sleep'), seat: 'stool'}]
    : [auntie(), cinder(), person('rell', near(point, -1.8, 1.2), 2.1),
      person('dace', near(point, 2.1, 2.4), Math.PI), ...hearthFour(!!chapter.lastNight.aid?.families)];
  const next = shared ? 'shared-road' : coldTown ? 'cold-road' : 'done';
  const scene = coldTown ? night5ColdTown(coldRoadEmbers(chapter))
    : coldNight ? night5ColdNight(finishLastNight(chapter).page.nights) : scenes[ending];
  const fire = coldTown ? {deadHearth: true, pot: near(point, .2, 1.6), potHeat: potGlow(coldRoadEmbers(chapter)), potEmbers: coldRoadEmbers(chapter)}
    : coldNight ? {hearthEmbers: 2, hearthLitFromLine: 2, pot: near(point, -.4, .55), potHeat: .92}
    : {hearthEmbers: Math.max(2, chapter.ledger?.stocks?.embers ?? 0)};
  return talk('last-picture', scene, next, {...fire, ...(coldNight && {greyDawn: true}),
    sceneLight: coldTown ? potLight(near(point, .2, 1.6), coldRoadEmbers(chapter)) : lamp(hearth, coldNight ? 12 : 25),
    camera: lowFrame(listener, point, 1.58),
    dawnLamps: coldTown || coldNight ? [] : TOWN_RAID_SITES.places.map(lamp => lamp.id),
    // Tin Town's hearth, its flames and its shacks are drawn and run only while the car is near the town. After the road fight the
    // car is out on the East Road, so the lit hearth of a cold night showed its pot and glow but never a flame. The car comes back
    // to the town for the picture, behind the camera (twice as far from the hearth as the camera, on the same line).
    chapterStage: {...stage(cast, null, pose(near(point, (listener.x - point.x) * 2.4, (listener.z - point.z) * 2.4), point)),
      ...(quiet && {townGateOpen: false})}});
}

function sharedRoad() {
  const point = near(gate, -5, 12), end = near(point, 0, 24);
  const heading = facing(point, end);
  const cast = [person('clinker', point, heading, {action: 'walk', path: [end]}),
    ...['walker-1', 'walker-2', 'walker-3'].map((id, index) => {
      const spot = near(point, (index - 1) * 1.65, -2.8 - index * 1.2);
      return person(id, spot, heading, {action: 'walk', path: [near(spot, 0, 24)]});
    }), boy(near(point, 2.4, -2), heading - 2.4, 'stand')];
  return {id: 'shared-road', kind: 'night-5-action', action: 'still', then: 'shared-card', seconds: 5,
    stationary: true, dawnLamps: TOWN_RAID_SITES.places.map(lamp => lamp.id), camera: cut(raise(near(point, 3, -6), 1.67), raise(point, 1.15)),
    chapterStage: stage(cast)};
}

// NIGHT-5-ENDING-PAGES: "Shared fire" ends on the shared fire itself, not on the road the town's guests leave by: the lit hearth with Auntie
// Solder and Old Smoke asleep on his stool in its light. The result panel sits in the lower third, so the picture is framed high: the people and
// the fire stand in the upper two thirds. The car is parked behind the camera, as at the cold card, because the hearth is drawn only near it.
function sharedCard(chapter) {
  return {id: 'shared-card', kind: 'night-5-action', action: 'still', stationary: true, then: 'done', seconds: 1,
    what: 'The fire is shared.', hearthEmbers: Math.max(2, chapter.ledger?.stocks?.embers ?? 0), sceneLight: lamp(hearth, 25),
    camera: lowFrame(near(hearth, 1.6, 7.2), near(hearth, -.2, 1.2), 1.7, 50),
    chapterStage: stage([auntie(), {...oldSmoke(near(hearth, -1.4, 1.45), .9, 'sleep'), seat: 'stool'}], null, pose(near(hearth, 5.6, 17), hearth))};
}

function hisFire(road) {
  const {position, heading} = road;
  const smoke = turn(position, heading, -1.1, -5.65);
  const eye = turn(position, heading, 5.7, -9.9);
  const frame = cut(raise(eye, 1.65), raise(turn(position, heading, -.2, -3.8), 1.55), 57);
  return {actor: stillFurnace(position, heading), furnaceOpen: true,
    camera: {...frame, caption: {x: .79, y: .28}}, sceneLight: lamp(smoke, 33),
    chapterStage: stage([{...oldSmoke(smoke, heading + Math.PI, 'sit'), seat: 'furnace-step'}])};
}

function put(job, row) {
  const index = job.steps.findIndex(step => step.id === row.id);
  if (index < 0) job.steps.push(row);
  else job.steps[index] = row;
}

function go(job, id) {
  const index = job.steps.findIndex(step => step.id === id);
  if (index < 0) throw new Error('Unknown last-night stage ' + id);
  job.stepIndex = index;
  job.done = false;
  job.events = job.events.filter(event => event.type !== 'done');
  job.stepState = {};
}

function stand(chapter, job) {
  const introduction = night5LastAidLines(chapter.lastNight.aid, chapter.midnight);
  put(job, talk('last-stand', {...scenes.stand, lines: [...scenes.stand.lines, ...introduction]}, 'last-summary',
    {sceneLight: lamp(hearth), chapterStage: stage([cinder(), auntie()], byHearth())}));
  go(job, 'last-stand');
}

function tunnelParty(side) {
  const heading = mesaMouth.heading;
  const exit = night2Point(mesaExit.x, mesaExit.z);
  const names = side === 'friends' ? ['tin-porter', 'tin-cook'] : ['tunnel-raider-1', 'tunnel-raider-2'];
  const cast = names.map((id, index) => {
    const start = turn(exit, heading, index ? -.8 : .8, -.8 - index * 1.3);
    return person(id, start, heading, {action: 'walk', path: [turn(exit, heading, index ? -1.2 : 1.2, 8)],
      ...(side === 'ash-men' && {figure: 'clinker-folk'})});
  });
  const eye = turn(exit, heading, 5, 6.2);
  return {id: 'last-tunnel', kind: 'night-5-action', action: 'still', then: 'last-road', stationary: true,
    seconds: 4.2, camera: cut(raise(eye, 1.65), raise(exit, .85)), sceneLight: lamp(exit, 17),
    chapterStage: stage(cast)};
}

function beginFight(chapter, job, where, from = null) {
  const row = where === 'road' ? night5RoadBattle(chapter) : night5TownBattle(chapter);
  put(job, row);
  let first = row.id;
  if (where === 'road' && chapter.lastNight.aid.tunnel) {
    const passage = tunnelParty(chapter.lastNight.aid.tunnel);
    put(job, passage);
    first = passage.id;
    const hostile = chapter.lastNight.aid.tunnel === 'ash-men';
    cue(job, 'last-tunnel-party', hostile ? 'world.ashmen.horn' : 'night.whistle', mesaExit);
  }
  // NIGHT-5-FURNACE-WORDS: the second front begins with Moss saying where the player is now and why, over a cut to the place.
  if (from === 'road' && where === 'town') {
    put(job, talk('last-gate', scenes.toTown, row.id, {sceneLight: lamp(hearth), chapterStage: stage([cinder(), auntie()], byHearth())}));
    first = 'last-gate';
  } else if (from === 'town' && where === 'road') {
    const bess = at(row.actor.start), eye = near(row.carStart, 0, 0);
    put(job, talk('last-to-road', scenes.toRoad, first, {camera: cut(raise(eye, 2.4), raise(bess, 1.4), 55), chapterStage: stage([], null, row.carStart)}));
    first = 'last-to-road';
  }
  go(job, first);
}

function showSurround(job, road, stopped) {
  const from = night2Point(stopped.car.x, stopped.car.z);
  const path = road.path.slice(Math.min(stopped.reached, road.path.length - 1));
  const camp = near(from, 2.8, 4.3);
  const carStart = pose(from, at(path[0]));
  put(job, {...road, id: 'cold-breakout', path, breakingOut: true, waitingActors: [],
    chapterStage: {...stage([], null, carStart), carArmour: 25}});
  const {scene: surround} = job.steps.find(row => row.id === 'cold-surround');
  const yard = road.showYard ? {showYard: true} : {};
  put(job, talk('cold-surround', surround, 'cold-reserve', {...yard,
    camera: cut(raise(camp, 1.6), raise(from, .9)), sceneLight: lamp(from),
    chapterStage: stage([person('clinker', near(from, 0, 2), Math.PI)])}));
  put(job, talk('cold-reserve', scenes.reserve, 'cold-breakout', {...yard, sceneLight: lamp(from),
    chapterStage: stage([person('cinder', near(from, -1, 2), Math.PI)])}));
}

function ending(chapter, job) {
  chapter = chooseLastNightEnding(chapter);
  const picture = endingPicture(chapter);
  put(job, picture);
  const coldTown = chapter.lastNight.ending === 'cold-town';
  if (coldTown) {
    for (const row of coldEscape(chapter)) put(job, row);
    cue(job, 'long-cold-hearth-out', 'story.hearth.out', hearth);
  }
  if (chapter.lastNight.ending === 'shared-fire') { put(job, sharedRoad()); put(job, sharedCard(chapter)); }
  if (coldTown) go(job, 'last-picture');
  else {
    put(job, {...picture, id: 'last-dawn', kind: 'night-5-action', action: 'still', then: 'last-picture',
      stationary: true, seconds: 3.2, scene: null});
    go(job, 'last-dawn');
  }
  return chapter;
}

export function enterLastNight(chapter, job) {
  chapter = startLastNight(chapter);
  put(job, {id: 'last-summary', kind: 'night-5-action', action: 'still', seconds: 1, then: 'done'});
  if (chapter.midnight.oldSmokeIn) return ending(chapter, job);
  if (chapter.lastNight.paidTwice) {
    put(job, talk('last-bill', scenes.bill, 'last-summary', atGateOffer()));
    put(job, {id: 'last-bill-walk', kind: 'night-5-action', action: 'still', then: 'last-bill', stationary: true,
      seconds: 3.5, ...atGateOffer(true)});
    go(job, 'last-bill-walk');
    cue(job, 'furnace-bill', 'world.ember.scoop', gate);
  } else stand(chapter, job);
  return chapter;
}

export function advanceLastNight(chapter, worldJob, before, job) {
  if (job.events.some(event => event.type === 'lastFavourCalled') ||
      before.id === 'last-road' && worldJob.controls?.whistle && chapter.lastNight.aid.favour && !chapter.lastNight.favourUsed) {
    chapter = seeLastNightChoices(decideLastNight(chapter, 'call-great-favour'), ['call-great-favour']);
    if (before.id === 'last-road') cue(job, 'last-favour', 'night.whistle', gate);
  }
  if (job.stepIndex === worldJob.job.stepIndex) return chapter;
  const choice = job.events.find(event => event.type === 'talkChoice');
  if (choice) chapter = decideLastNight(seeLastNightChoices(chapter, [choice.id]), choice.id);
  if (before.id === 'last-bill') {
    if (chapter.lastNight.ending) return ending(chapter, job);
    stand(chapter, job);
  } else if (before.id === 'last-stand') {
    beginFight(chapter, job, chapter.lastNight.first);
  } else if (before.id === 'last-road' || before.id === 'last-town') {
    const where = before.id === 'last-road' ? 'road' : 'town';
    if (where === 'road') {
      const furnace = worldJob.actors?.find(actor => actor.id === FURNACE);
      const stopped = !!furnace && (furnace.furnace?.dead === true || furnace.health === 0);
      chapter = finishLastNightFight(chapter, where, {stopped, position: furnace?.position, heading: furnace?.heading ?? 0});
    } else {
      const result = job.events.find(event => event.type === 'townRaidResult')?.result;
      chapter = finishLastNightFight(chapter, where, result ?? {hearthSmothered: true});
    }
    const other = where === 'road' ? 'town' : 'road';
    if (!chapter.lastNight.fights[other]) beginFight(chapter, job, other, where);
    else if (chapter.lastNight.fights.road.stopped) {
      put(job, talk('his-fire', scenes.fire, 'last-summary', hisFire(chapter.lastNight.fights.road)));
      go(job, 'his-fire');
      cue(job, 'last-furnace-doors', 'story.furnace.doors', chapter.lastNight.fights.road.position);
    } else return ending(chapter, job);
  } else if (before.id === 'his-fire') {
    if (choice?.id === 'bank-his-fire') cue(job, choice.id, 'world.ember.scoop', chapter.lastNight.fights.road.position);
    if (choice?.id === 'put-out-his-fire') cue(job, choice.id, 'story.fire.put-out', chapter.lastNight.fights.road.position);
    if (choice?.id === 'put-out-his-fire' || choice?.id === 'leave-his-fire') {
      const frame = hisFire(chapter.lastNight.fights.road);
      if (choice.id === 'put-out-his-fire') frame.furnaceQuenched = true;
      put(job, talk('his-answer', scenes[choice.id], 'last-summary', frame));
      go(job, 'his-answer');
    } else return ending(chapter, job);
  } else if (before.id === 'his-answer') return ending(chapter, job);
  else if (before.id === 'cold-road') {
    const surrounded = job.events.find(event => event.type === 'lastLumpSurrounded');
    if (surrounded) showSurround(job, before, surrounded);
  } else if (before.id === 'cold-surround' && choice?.id === 'drive-last-lump') go(job, 'cold-breakout');
  else if (before.id === 'cold-surround') retellColdRoad(chapter, job);
  else if (job.done) return finishLastNight(chapter);
  return chapter;
}
