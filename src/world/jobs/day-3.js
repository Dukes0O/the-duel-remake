import {DAY_3_SCENES, DAY_3_WAYS, day3Bridge, day3Forge, day3FordEnd, day3Kiln, day3Ships} from '../../story/scenes/day-3.js';
import {applyChoice, extraHeatTonight, ledgerPageData} from '../../story/ledger.js';
import {replaceLedgerNight, savedLedger} from '../../story/ledger-save.js';
import {day3CrossedBridge, day3LedgerMemories} from '../../story/ledger-ui.js';
import {replayTelling} from '../../story/ledger-replay.js';
import {settleOpenWorld} from '../open/open-save.js';
import {LAND} from '../scablands-names.js';
import {ROAD_NET} from '../scablands-road.js';
import {nearestOnLine, pathLength, sampleLine, sliceLine} from '../scablands-ways.js';
import {NIGHT_2_SITES, night2Point} from './night-2-sites.js';
import {night1Job} from './night-1.js';
import {GAS_RUN_PATHS, gasRunJob} from './gas-run.js';
import {GAS_DRY_LINE, GAS_FLASH_LINE, GAS_RAID_LINES} from './gas-load-rule.js';
import {escortCarStart, escortTruckStart} from './steps/escort.js';
import {chooseDay3, createDay3, day3GaveWalkersEmber, day3HasWatch, day3Outcome, day3RaidCount, day3Roads} from './day-3-rule.js';
import {finishDay3} from './day-3-close.js';
import {mesaCrossingPlaces, mesaDusk, mesaSteps} from './day-3-mesa.js';
import {createMesaGround, mesaStartedEffects} from './day-3-mesa-rule.js';

const DAY_3_ID = 'story-day-3';
const mps = 30 / 3.6;
const roadLength = 1200;
const wellPath = GAS_RUN_PATHS.long.map(place => place.position);
const east = ROAD_NET.road('east-road').points;
const fordRoad = ROAD_NET.road('mall-boneyard-road').points;
const bridgeAt = LAND.at('girder-bridge');
const fordAt = LAND.at('south-ford');
const shipsAt = LAND.at('ships-in-sand', -60, 50);
// DAY-3-LOOKS: the gas run's long road turns at the Ships in the Sand on a point inside the Good Hope's hull, so Day 3's
// ships way, which stands the ships (src/arena/modes/world-job.js), turns 20 m north of it instead: 15 m clear of every
// hull. The gas run's own long road is unchanged.
const shipsBend = LAND.at('ships-in-sand', -60, 70);
const shipsWay = wellPath.map(point => Math.hypot(point.x - shipsAt.x, point.z - shipsAt.z) < 1 ? {...point, x: shipsBend.x, z: shipsBend.z} : point);

const near = (points, at, before, after) => {
  const {along} = nearestOnLine(points, at.x, at.z);
  return sliceLine(points, Math.max(0, along - before), along + after);
};
const place = (point, id) => ({id, position: night2Point(point.x, point.z), radius: 9});
const crossroads = {
  well: sliceLine(wellPath, 0, roadLength + 36),
  bridge: near(east, bridgeAt, 570, 630),
  ships: near(shipsWay, shipsBend, 600, 600),
  ford: near(fordRoad, fordAt, 130, 138),
  home: sliceLine(east, pathLength(east) - 1100, pathLength(east)),
};
const fordWidth = 3.2;
const boatLamp = {id: 'ships-watch-lamp', position: {...night2Point(shipsAt.x + 12, shipsAt.z + 17), lamp: true}, radius: 8};
// DAY-3-LOOKS: Captain Imre calls by radio as the car sets out on the ships way, about 650 m short of the ships. His talk
// is seen from behind the car, looking along the way at the middle of the three hulls, narrowed (`fov`) and turned down
// `down` radians, so that the ships stand above the radio's panel instead of behind it.
export const DAY_3_SHIPS_CAMERA = Object.freeze({back: 10, up: 4.5, fov: 24, down: 6 * Math.PI / 180});
const shipsCamera = start => {
  const middle = LAND.at('ships-in-sand', 0, 25), length = Math.hypot(middle.x - start.x, middle.z - start.z);
  const dx = (middle.x - start.x) / length, dz = (middle.z - start.z) / length, {back, up, fov, down} = DAY_3_SHIPS_CAMERA;
  const position = night2Point(start.x - dx * back, start.z - dz * back);
  position.y += up;
  return {position, target: {x: position.x + dx * 100, y: position.y - 100 * Math.tan(down), z: position.z + dz * 100}, fov};
};
const pose = (point, heading = 0) => ({...point, heading});
const forge = () => night2Point(5980, 12);
// Where Bess stands for the forge talk, from the forge's talking place (the player's), and which way she faces.
export const DAY_3_YARD_BESS = Object.freeze({x: -3, z: 17, heading: Math.PI / 2});
// DAY-3-LOOKS: where the player watches the tow at dawn: `aside` metres to the side of the end of the tow's road and
// `back` metres short of it, turned to look up the road at the point `ahead` metres along it, so that the rig, its bar
// and Bess are seen three-quarter on as they come in, and pass beside the player, not through.
export const DAY_3_TOW_WATCH = Object.freeze({aside: 9, back: 22, ahead: 18});
const towWatch = path => {
  const points = path.map(row => row.position), length = pathLength(points), {aside, back, ahead} = DAY_3_TOW_WATCH;
  const [at, next] = sliceLine(points, length - back, length - back + 1), look = sliceLine(points, ahead, ahead + .01)[0];
  const along = Math.atan2(next.x - at.x, next.z - at.z), x = at.x + Math.cos(along) * aside, z = at.z - Math.sin(along) * aside;
  return pose(night2Point(x, z), Math.atan2(look.x - x, look.z - z));
};
// The mesa way's dusk talk is held at the hearth.
const hearth = () => NIGHT_2_SITES.hearthApproach.position;
// Where a road is `metres` along, facing the way it runs.
const roadPose = (points, metres) => {
  const piece = sliceLine(points, metres, metres + 2);
  return pose(piece[0], Math.atan2(piece.at(-1).x - piece[0].x, piece.at(-1).z - piece[0].z));
};
// What the map and the road arrow call the end of each of Bess's roads; without a name they read "ROAD WELL/18".
const ROAD_ENDS = {well: 'Clear of the well', bridge: 'Across the bridge', ships: 'Past the ships',
  ford: 'Across the ford', home: 'Tin Town'};
// The kiln count is watched as Day 4 watches it (src/world/jobs/day-4.js): Cinder at the kiln mouth, the player beside
// her and the camera behind them both. Standing at the hearth, a player faced north with the kiln behind.
const kiln = night2Point(6027.25, 2.375);
const kilnCamera = {position: {x: kiln.x + 6.5, y: kiln.y + 2.35, z: kiln.z + 10},
  target: {x: kiln.x + .8, y: kiln.y + 1.35, z: kiln.z + 2.4}, fov: 51};

export const day3FirstScene = () => forge();
// `outcome` is the day's own ending when the page is made at its close: Bess towed in at dawn leaves no mark of its own.
export function day3Page(ledger, outcome = null) {
  const page = ledgerPageData(ledger);
  return page && {...page, memories: day3LedgerMemories(ledger, outcome)};
}
export const day3Remembered = (ledger, outcome = null) => ledger?.marks.includes('fought-the-bridge')
  ? day3CrossedBridge(ledger, outcome) ? 'The Ash Men remember that you fought your way across the bridge.'
    : 'The Ash Men remember that you refused their toll and fought them at the bridge.'
  : ledger?.marks.includes('paid-ash-toll') ? 'Clinker remembers the ember you gave him at the bridge.'
    : ledger?.marks.includes('ships-watch') ? 'The Deck Folk remember the embers you promised.'
      : 'Cinder remembers how much gas Bess brought home.';

function stage(positions, light, carStart, footStart) {
  return {positions, light, carStart, footStart, resetActors: true};
}

const person = (id, point, dx = 0, dz = 0, yaw = 0) =>
  ({id, position: night2Point(point.x + dx, point.z + dz), yaw});

// DAY-3-SCREENS: the map marks each way with the number its choice has in the forge talk (questions first, then the ways),
// so the map and the choices name a way alike. A way the talk does not offer today has no number.
const talkNumbers = scene => new Map((scene.choices ?? []).map((row, index) => [row.id, String((scene.questions?.length ?? 0) + index + 1)]));
// Each number stands on the stretch only its way takes (the ways share the well road and the last of the east road, where
// their numbers sat on top of one another by Tin Town).
const markPlaces = (mesa = mesaCrossingPlaces()) => ({bridge: bridgeAt, ships: shipsAt, ford: fordAt,
  mesa: mesa[Math.floor(mesa.length / 2)]?.position});
const mapWays = (scene = {}, numbers = talkNumbers(scene), places = markPlaces()) => DAY_3_WAYS.map(row => ({...row,
  mark: numbers.get(row.id) ?? null, markAt: places[row.id] ?? null, points: row.id === 'mesa'
  ? [crossroads.well.at(-1), ...mesaCrossingPlaces().map(place => place.position), crossroads.home[0]]
  : [wellPath[0], ...crossroads[row.id], ...crossroads.home]}));

function gasRoad(id, key, then, base, extra = {}) {
  const points = sampleLine(crossroads[key], key === 'ford' ? 14 : 70);
  const path = points.map((point, index) => place(point, id + '/' + index));
  const startAlong = key === 'well' ? 36 : 3;
  const speed = key === 'ford' ? 2.25 : mps;
  const actor = {...base.actor, path, speed, start: escortTruckStart(path, startAlong)};
  const car = escortCarStart(path, key === 'ford' ? -13 : 13, key === 'bridge' || key === 'ford' ? 0 : 5, startAlong);
  const light = key === 'ford' ? 'dark' : 'day';
  return {...base, kind: 'day-3-road', id, then, actor, path, speed, destination: {...path.at(-1), name: ROAD_ENDS[key]},
    gasLoad: true, lentWeapon: 'flamethrower', dryEndsRun: true, ambushes: [],
    arrival: null, startLineId: null, gasRaids: [], gasRaiders: [], chapterStage: stage([], light, car),
    what: key === 'ford' ? "Stay on Dace's lantern line. Drive slowly enough for Moss to follow."
      : 'Keep the Ash Men off Big Bess and bring her gas to Tin Town.',
    ...extra};
}

export function day3Riders(path, amount, ridersPerRaid = 3) {
  const points = path.map(row => row.position);
  const length = pathLength(points);
  const shares = [.18, .49, .8].slice(0, amount);
  const raids = shares.map((share, index) => {
    const near = sliceLine(points, length * share, length * share + 10);
    const at = near[0], next = near.at(-1), yaw = Math.atan2(next.x - at.x, next.z - at.z);
    const side = index % 2 === 0 ? 1 : -1;
    const position = night2Point(at.x + Math.cos(yaw) * 165 * side, at.z - Math.sin(yaw) * 165 * side);
    return {id: `day-3-riders-${index + 1}`, share, place: {position}, side};
  });
  const riders = raids.flatMap(raid => Array.from({length: ridersPerRaid}, (_, raidIndex) => ({
    id: `${raid.id}-${raidIndex + 1}`, gasRaid: true, raidId: raid.id, raidIndex,
    start: {position: {...raid.place.position, x: raid.place.position.x + raidIndex * 9, z: raid.place.position.z + raidIndex * 8}},
    stationSide: raid.side * (raidIndex === 1 ? -1 : 1), renderCar: 'dusthawk_rally', vehicleLook: 'ash-raider-buggy', health: 100,
  })));
  return {gasRaids: raids, gasRaiders: riders, gasRaidCount: ridersPerRaid};
}

// DAY-3-BRIDGE-FIGHT: Day 3's own riders turn on the player's car once it hits them (src/world/jobs/day-3-riders.js).
// Day 4 builds its riders with day3Riders too, and they keep going for Bess.
function day3RoadRiders(path, amount) {
  const riders = day3Riders(path, amount);
  return {...riders, gasRaiders: riders.gasRaiders.map(rider => ({...rider, turnsOnCar: true}))};
}

const talk = (id, scene, then, properties = {}) => ({id, kind: 'talk', scene, then, ...properties});

function pointAlong(path, metres) {
  return sliceLine(path.map(row => row.position), metres, metres + .01)[0] ?? path.at(-1).position;
}

export function advanceFordGuide(worldJob, step, progress) {
  if (!step.fordWidth || !worldJob.actors.some(actor => actor.id === step.actorId)) return null;
  const lantern = pointAlong(step.path, progress + 22);
  const light = night2Point(lantern.x, lantern.z);
  const guide = worldJob.storyPeople.find(person => person.id === 'dace');
  if (guide) {
    const dx = light.x - guide.position.x, dz = light.z - guide.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance > .01) {
      guide.distance += distance;
      guide.yaw = Math.atan2(dx, dz);
      guide.action = 'walk';
      Object.assign(guide.position, light);
    }
  }
  return light;
}

function prepareRoad(chapter, step) {
  if (step.id === 'road-ships') return {...step, ...day3RoadRiders(step.path, day3RaidCount(chapter.ledger)),
    chapterStage: {...step.chapterStage, light: chapter.dark ? 'dark' : 'day'}};
  if (step.id === 'road-bridge') return chapter.tollPaid
    ? {...step, barriers: [], blocks: [], ashOnBridge: null,
      chapterStage: {...step.chapterStage, positions: []}, what: 'Follow Bess across the cleared bridge.'}
    : {...step, ...day3RoadRiders(step.path, 1)};
  if (step.id === 'road-home') return {...step,
    chapterStage: {...step.chapterStage, light: chapter.dark ? 'dark' : 'day'}};
  return step;
}

function advanceDay3(worldJob, previous, next) {
  const step = worldJob.job.steps[previous];
  let chapter = worldJob.chapter;
  const choice = next.events.find(event => event.type === 'talkChoice');
  if (choice) {
    const embers = chapter.ledger.stocks.embers;
    chapter = chooseDay3(chapter, choice.id);
    if (choice.id === 'pay-toll') {
      if (chapter.ledger.stocks.embers < embers) chapter = {...chapter, tollPaid: true};
      else {
        next.stepIndex = previous;
        next.stepState = {};
        const scene = day3Bridge({canPay: false, rookAboard: chapter.ledger.marks.includes('rook-car-fetched')});
        next.steps = next.steps.map((item, index) => index === previous ? {...item, scene} : item);
      }
    }
  }
  const cut = next.events.find(event => event.type === 'mesaLesson');
  if (cut && chapter.route === 'mesa') {
    worldJob.mesaCutter = worldJob.job.stepState.borer;
    const {ledger} = applyChoice(chapter.ledger, {id: 'day-3/mesa-cut', effects: mesaStartedEffects(chapter.ledger, cut.lesson)});
    chapter = {...chapter, ledger, gas: 0};
  }
  const road = next.events.find(event => ['day3Arrived', 'day3Wrecked', 'day3Stopped'].includes(event.type));
  if (road) {
    const wrecked = road.type === 'day3Wrecked';
    const stopped = road.type === 'day3Stopped';
    const gas = step.id === 'road-ford' ? Math.min(75, road.gas) : road.gas;
    // DAY-3-LOOKS: a run that stops ends at dawn, so the tow, the kiln count and the page are lit as a dawn.
    chapter = {...chapter, gas, holes: road.holes ?? 0, wrecked, stopped, ...(stopped && {dawnLight: true})};
    if (wrecked || stopped) {
      next.stepIndex = next.steps.findIndex(candidate => candidate.id === (wrecked ? 'wrecked-road' : 'towed-at-dawn'));
      next.done = false;
    } else if (step.id === 'road-well') {
      next.stepIndex = next.steps.findIndex(candidate => candidate.id === `meet-${chapter.route}`);
    } else if (step.id === 'road-bridge' && chapter.tollPaid) {
      next.stepIndex = next.steps.findIndex(candidate => candidate.id === 'road-home');
    }
  }
  if (next.stepIndex !== previous && !next.done) {
    let upcoming = next.steps[next.stepIndex];
    if (upcoming.kind === 'day-3-road') {
      upcoming = prepareRoad(chapter, upcoming);
      next.stepState = {...next.stepState, gas: chapter.gas, holes: chapter.holes, gasLoaded: true};
    }
    if (upcoming.id === 'mesa-bore') worldJob.mesaGround = createMesaGround(chapter.opening.seed);
    if (upcoming.id === 'mesa-dusk') {
      const dusk = finishDay3(chapter, chapter, {holds: worldJob.open?.holds});
      upcoming = {...upcoming, scene: mesaDusk(dusk.ledger.stocks.embers),
        chapterStage: stage([person('auntie-solder', hearth(), .9, 2)], 'dusk', null, pose(hearth()))};
    }
    if (upcoming.id === 'kiln-count') {
      const outcome = day3Outcome(chapter);
      const stage = upcoming.chapterStage;
      const withRell = outcome.stopped && day3Roads(chapter.ledger).includes('ford');
      upcoming = {...upcoming, embers: outcome.embers, seconds: outcome.embers ? 3.5 : 1.25,
        // DAY-3-SCREENS: Rell speaks at the kiln in the towed ending, so she stands at its mouth beside Cinder, facing the
        // player, not at the hearth out of the kiln camera's sight.
        chapterStage: withRell ? {...stage, positions: [...stage.positions, person('rell', kiln, -.9, 4.7, 1.2)]} : stage};
      next.stepState = {...next.stepState, baked: 0};
    }
    if (upcoming.id === 'kiln') {
      const outcome = day3Outcome(chapter);
      upcoming = {...upcoming, scene: day3Kiln({...outcome, walkers: day3Roads(chapter.ledger).includes('ford'),
        gaveWalkersEmber: day3GaveWalkersEmber(chapter.ledger),
        extraHeat: extraHeatTonight(chapter.ledger.extraHeatFrom, chapter.ledger.night)})};
    }
    if (upcoming.chapterStage) chapter = {...chapter, night: upcoming.chapterStage.light === 'dark'};
    next.steps = next.steps.map((item, index) => index === next.stepIndex ? upcoming : item);
  }
  if (next.done) {
    chapter = finishDay3(chapter, chapter, {holds: worldJob.open?.holds});
    chapter = {...chapter, page: day3Page(chapter.ledger, chapter.outcome),
      remembered: day3Remembered(chapter.ledger, chapter.outcome)};
  }
  if (step.kind === 'day-3-road' && next.stepIndex === previous) {
   const length = pathLength(step.path.map(row => row.position));
    const progress = next.stepState.roadMetres ?? 0;
    const watch = day3HasWatch(chapter.ledger, chapter.dark);
    chapter = {...chapter, mapMarks: watch ? (step.gasRaids ?? [])
      .filter(raid => progress < raid.share * length && progress + step.speed * 60 >= raid.share * length)
      .map(raid => ({id: raid.id, kind: 'rider', position: raid.place.position})) : []};
    const lantern = advanceFordGuide(worldJob, step, progress);
    if (lantern) chapter = {...chapter, lantern};
  } else chapter = {...chapter, mapMarks: [], lantern: null};
  worldJob.chapter = chapter;
}

const lifecycle = {
  begin(worldJob) {
    const {chapterWorld, chapterSnapshot} = worldJob.definition;
    worldJob.chapter = {...createDay3(chapterWorld), savedAtStart: chapterSnapshot};
  },
  advance: advanceDay3,
};

export function day3Job(seed, {world, snapshot = null} = {}) {
  const {ledger} = world, started = createDay3(world);
  const roads = started.spent ? [] : day3Roads(ledger);
  const forgeScene = day3Forge(ledger.stocks.embers, roads);
  const base = gasRunJob({road: 'long'}).steps[0];
  const bridge = night1Job(seed).steps.find(step => step.id === 'cross-bridge');
  const forgeStage = stage([person('moss', forge(), 1.8, 1.5), person('cinder', forge(), -.2, 2),
    person('auntie-solder', forge(), -1.7, 1.7), person('odessa', forge(), 3, -.4),
    ...(roads.includes('ford') ? [person('rell', forge(), -3.2, 2.2)] : [])], 'dawn', null, pose(forge()));
  // DAY-3-LOOKS: Bess stands in the forge yard for the morning talk about her run, side on beyond the people where the
  // talk looks, still (a talk asks no one to follow), as The Long Cold parks her for its scene (src/world/jobs/night-5-last.js).
  const yardBessAt = night2Point(forge().x + DAY_3_YARD_BESS.x, forge().z + DAY_3_YARD_BESS.z);
  const yardBess = {...base.actor, path: [place(yardBessAt, 'day-3-yard-bess')], start: {position: yardBessAt},
    speed: 0, heading: DAY_3_YARD_BESS.heading};
  const bridgeFront = {x: bridgeAt.x - 72, z: bridgeAt.z + 12};
  const bridgeHeading = escortCarStart(crossroads.bridge).heading;
  // The car stops 14 m short of Clinker: posed on his own spot, it stood around him through the talk.
  const bridgeCar = {x: bridgeFront.x - Math.sin(bridgeHeading) * 14, z: bridgeFront.z - Math.cos(bridgeHeading) * 14};
  const bridgeStage = stage([person('clinker', bridgeFront, 0, 0, bridgeHeading + Math.PI),
    ...(ledger.marks.includes('rook-car-fetched') ? [person('rook', bridgeFront, 8, 4)] : [])],
    'day', pose(bridgeCar, bridgeHeading), null);
  // Clinker waits at the far end of the bridge for the fought crossing's last word, and the car has just passed him, so
  // the talk looks back at him with the girders behind. The deck ends about 667 m along Bess's bridge road (measured in
  // the game, 8 December 2026), so both stand on the ground past it.
  const farClinker = roadPose(crossroads.bridge, 672), farCar = roadPose(crossroads.bridge, 694);
  const foughtStage = stage([person('clinker', farClinker, 0, 0, farClinker.heading)], 'day', farCar, null);
  const fordStage = stage([person('dace', crossroads.ford[0], 0, -3)], 'dark',
    escortCarStart(crossroads.ford, -13, 0), null);
  const ashBanks = bridge.barriers.map(row => ({...row, burnable: true}));
  const blocks = ashBanks.map(row => ({...row, metres: nearestOnLine(crossroads.bridge, row.position.x, row.position.z).along}));
  const fordRaids = ledger.marks.includes('ash-men-know-south-ford') ? day3RoadRiders(crossroads.ford.map(point => ({position: point})), 1) : {};
  const gapMetres = 603, marker = place(sliceLine(crossroads.bridge, gapMetres, gapMetres + .01)[0], 'rooks-gap');
  const homePath = crossroads.home;
  const ridePath = sampleLine(sliceLine(homePath, pathLength(homePath) - 63, pathLength(homePath) - 5), 18)
    .map((point, index) => place(point, 'day-3-return/' + index));
  const rideStart = escortCarStart(ridePath, 0, -2, 3);
  const riderTruck = {...base.actor, path: ridePath, speed: mps, start: escortTruckStart(ridePath, 3)};
  const atKiln = stage([person('cinder', kiln, 1.5, 3.9, .76)], 'dusk', null, pose(night2Point(kiln.x + 3.8, kiln.z + 6.3), Math.PI));
  return {
    id: DAY_3_ID, seed: ledger.seed, name: 'Bess goes for gas', startsAtOnce: true, escortTruck: 'big-bess',
    chapterWorld: world, chapterSnapshot: snapshot, chapterLifecycle: lifecycle,
    mapWays: mapWays(forgeScene), captions: {
      ...GAS_RAID_LINES, 'gas.flash': GAS_FLASH_LINE, 'gas.dry': GAS_DRY_LINE,
      'day-3-loaded': 'Moss: Bess is full. Stay with us until we are clear of the well.',
      'day-3-last-road': 'Moss: There is nothing moving on the empty road. We are coming up to the last kilometre.',
      'ford-wheel': "Moss: She's dropped a wheel. Show me the lantern line again and I'll pull her out.",
      'ford-free': "Moss: She's free. Keep to the lantern this time.",
      'day-3-rider-turns': 'Moss: You hit one of them, and now he is coming for your car.',
      'day-3-recovered': 'Moss: Back on the road behind Bess.',
    },
    steps: [
      talk('forge', forgeScene, started.spent ? 'kiln-count' : 'road-well',
        {chapterStage: forgeStage, actor: yardBess, showChapterMap: !started.spent, branches: {mesa: 'mesa-arrive'}}),
      ...mesaSteps(ledger),
      gasRoad('road-well', 'well', 'meet-bridge', base, {
        startLineId: 'day-3-loaded', what: 'Leave the well with Big Bess. Keep her in sight.'}),
      talk('meet-bridge', day3Bridge({canPay: ledger.stocks.embers >= 1, rookAboard: ledger.marks.includes('rook-car-fetched')}),
        'road-bridge', {chapterStage: bridgeStage,
          branches: {'pay-toll': 'toll-grey', 'fight-bridge': 'road-bridge', 'turn-back': 'meet-ships'}}),
      talk('toll-grey', DAY_3_SCENES.paid, 'road-bridge'),
      gasRoad('road-bridge', 'bridge', 'bridge-fought', base, {barriers: ashBanks, blocks,
        ashOnBridge: {from: 410, to: 715, gap: ledger.marks.includes('rook-car-fetched'), gapMetres, marker},
        // Where the deck stands over the river channel, in metres along Bess's bridge road: the ground has a second floor
        // under the road from 490 m to 655 m (measured with scablandsFloorsAt, 9 December 2026), widened by 10 m at each end.
        // A rider whose run is over drives off it before it leaves the road (DAY-3-BRIDGE-FIGHT).
        deck: {from: 480, to: 670},
        // The Ash Men up on the girders, who throw the sacks, are drawn by src/world/girder-men-look.js.
        chapterStage: stage([], 'day', escortCarStart(crossroads.bridge, 13, 0, 3), null),
        what: 'Burn both ash banks and get Bess across the Girder Bridge.'}),
      talk('bridge-fought', DAY_3_SCENES.fought, 'road-home', {chapterStage: foughtStage}),
      talk('meet-ships', day3Ships(ledger.stocks.embers >= 1), 'road-ships',
        {chapterStage: stage([], 'day', escortCarStart(crossroads.ships), null), signalLamp: boatLamp.position,
          sceneCamera: shipsCamera(escortCarStart(crossroads.ships)), branches: {'refuse-imre': 'ships-refused'}}),
      talk('ships-refused', DAY_3_SCENES.refused, 'road-ships', {sceneCamera: shipsCamera(escortCarStart(crossroads.ships))}),
      gasRoad('road-ships', 'ships', 'road-home', base),
      talk('meet-ford', DAY_3_SCENES.ford, 'road-ford', {chapterStage: fordStage}),
      gasRoad('road-ford', 'ford', 'ford-end', base,
        {...fordRaids, fordWidth, fordLength: pathLength(crossroads.ford), fordLeak: 25 / pathLength(crossroads.ford),
          chapterStage: {...fordStage, resetActors: true}}),
      talk('ford-end', day3FordEnd(ledger.obligations.some(row => row.id === 'walkers-watch')), 'road-home',
        {chapterStage: stage([person('rell', crossroads.ford.at(-1), 3, 1)], 'dark', null, null),
          branches: {'keep-watch': 'ford-watch'}}),
      talk('ford-watch', DAY_3_SCENES.watch, 'road-home'),
      gasRoad('road-home', 'home', 'kiln-count', base, {
        startLineId: 'day-3-last-road', what: 'Drive the last kilometre with Bess to Tin Town.'}),
      talk('wrecked-road', DAY_3_SCENES.wrecked, 'running-board'),
      {id: 'running-board', kind: 'day-3-ride', then: 'kiln-count', stationary: true, seconds: 6,
        what: "Ride home on Bess's running board.", speed: mps, path: ridePath, actor: riderTruck, rideEscort: 'big-bess',
        chapterStage: stage([], 'dusk', null, pose(rideStart, rideStart.heading))},
      // DAY-3-LOOKS: the town's tow rig is drawn ahead of her (`towRig`, src/world/day-3-tow-look.js), and the light cuts
      // to dawn on the first frame (`lightCut`, src/render3d.js) and stays dawn to the day's end (`chapter.dawnLight`).
      // The player stands beside her road outside the gate, turned up it, so the tow is seen from the side as it comes in.
      {id: 'towed-at-dawn', kind: 'day-3-ride', then: 'kiln-count', stationary: true, seconds: 5.5, towRig: true, lightCut: true,
        what: 'Bess is towed in at dawn.', speed: 5, path: ridePath, actor: riderTruck,
        chapterStage: stage([], 'dawn', null, towWatch(ridePath))},
      {id: 'kiln-count', kind: 'day-3-kiln', then: 'kiln', what: 'Watch Cinder count the embers at the kiln.', stationary: true,
        chapterStage: atKiln, sceneCamera: kilnCamera},
      talk('kiln', day3Kiln(day3Outcome(started)), 'done'),
    ],
  };
}

export function settleDay3(profile, chapter) {
  if (!chapter.completed) return {ok: false, profile, reason: 'Finish the day before keeping it.'};
  const kept = savedLedger(profile);
  const replay = kept && replayTelling(kept, chapter.ledger, 3);
  if (replay) return {ok: true, changed: false, profile, replay: {
    expected: JSON.stringify(kept), differences: replay.differences,
  }};
  if (kept?.night !== 3) return {ok: false, profile, reason: 'The saved day has changed.'};
  return settleOpenWorld(profile, chapter.world, {atStart: chapter.atStart, savedAtStart: chapter.savedAtStart, atBank: true});
}

export const keepDay3Replay = (profile, chapter, expected) => replaceLedgerNight(profile, 3, chapter.ledger, expected);
