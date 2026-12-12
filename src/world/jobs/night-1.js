import {NIGHT_1_WALK} from '../night-1-walk-outlines.js';
import {townOutpostWorld} from '../neighbours/town-outpost-world.js';
import {OUTPOSTS_WORLD} from '../neighbours/content/outposts-world.js';
// Carry it in. Section 13's route graph and ledger, separate from presentation.
import {LAND} from '../scablands-names.js';
import {ROAD_NET, roadPointFrom} from '../scablands-road.js';
import {stepsWayFor} from '../scablands-regions.js';
import {HOT_DELIVERY_WAYS, routeFor, nearestOnLine, sliceLine, roadWay} from '../scablands-ways.js';
import {createJob} from './job-engine.js';
import {BRAND_RULE} from './brand-rule.js';
import {NIGHT_2_SITES as town, night2Point} from './night-2-sites.js';
import {FIRST_NIGHT_PLACES as firstNight} from '../../story/chapter-places.js';
import {createStoryPeople, walkerGroupAt} from './story-people.js';
import {createLedger, applyChoice, bankHearth, ledgerPageData} from '../../story/ledger.js';
import {NIGHT_1_SCENES as scenes, NIGHT_1_MARKS, NIGHT_1_BRIDGE_WARNING, night1Arrival, night1Closing} from '../../story/scenes/night-1.js';
import {freshNight1Pot, night1RoadAt, NIGHT_1_ROAD_RISK} from './night-1-rule.js';
import {thingPoint} from '../neighbours/town-world-things.js';
import {NIGHT_1_CHOICE_DETAILS, NIGHT_1_ROAD_RADIO, NIGHT_1_ROAD_HINT, NIGHT_1_ROAD_HEADING} from '../../story/night-1-guidance.js';
import {EMBER_RULE} from './ember-rule.js';
const place = (id, p, radius = 25) => ({id, position: night2Point(p.x, p.z), radius});
const point = p => p.position ?? p;
const east = ROAD_NET.road('east-road');
const bridge = LAND.at('girder-bridge');
const along = nearestOnLine(east.points, bridge.x, bridge.z).along;
const entry = roadPointFrom(east, bridge.x, bridge.z, -145);
const exit = roadPointFrom(east, bridge.x, bridge.z, 145);
export const NIGHT_1_DINER = townOutpostWorld(null, {rows: OUTPOSTS_WORLD.filter(r => r.id === 'dot-diner')}).outposts[0];
const dinerAt = NIGHT_1_DINER.people[0].home;
// Road-facing side of the outpost model, just outside its sheet metal.
const dotWindow = thingPoint(NIGHT_1_DINER, -2.02, .6);
const dinerDoor = thingPoint(NIGHT_1_DINER, -2.02, -1.5);
const diner = place('dot-diner', dinerAt, 12);
// Park before the diner's north wall rather than steering into Dot's doorway.
const dinerStop = night2Point(dinerAt.x, dinerAt.z + 30);
const dinerFront = {x: -Math.cos(NIGHT_1_DINER.heading), z: Math.sin(NIGHT_1_DINER.heading)};
const oven = place('dot-oven', {x: dinerAt.x + dinerFront.x * 5, z: dinerAt.z + dinerFront.z * 5}, 2.5);
const ovenMouth = place('dot-oven-mouth', {x: oven.position.x, z: oven.position.z - 1.375}, oven.radius);
const hearth = {...town.hearthFront, radius: 4.5, name: 'Tin Town hearth'};
// Stand by the lamp on the town side of the fence, next to the main gate.
const lamp = {...place('night-1-gate-lamp', {x: town.gate.x + 8, z: town.gate.z - 2.25}, BRAND_RULE.lampRadius),
  name: 'Tin Town gate lamp', useSolidId: 'town-lamp-night-1-gate-lamp'};
// Clear ground beside the post, within an arm's length of the hanging lantern.
lamp.smotherFoot = night2Point(lamp.position.x + .4, lamp.position.z - .8);
const home = {...place('night-1-town-gate', town.carHome.position, 12), name: 'Tin Town gate'};
export const NIGHT_1_ID = 'story-night-1';
export const NIGHT_1_SITES = {diner, dinerDoor, dotWindow, oven, ovenMouth, hearth, lamp, home, bridge: place('night-1-bridge', bridge), yard: firstNight.cinder.place};
const washBed = routeFor(HOT_DELIVERY_WAYS.find(w => w.id === 'river-bed').legs,
  {start: LAND.yard, destination: home.position, land: LAND, net: ROAD_NET});
// Leave the gorge on the Steps' marked crossing. A straight arrow to town
// cut the corner onto the steep river bank and knocked the pot sixteen times.
const steps = stepsWayFor();
const wash = [...washBed.slice(0, -2), {...washBed.at(-2), radius: 7, name: 'The Steps'},
  ...[20, 40, 60, 80, 110].map(distance => ({x: steps.x + steps.nx * distance,
    z: steps.z + steps.nz * distance, radius: 7, name: 'The Steps'})), home.position];
NIGHT_1_SITES.washTracks = place('night-1-wash-tracks', wash[Math.floor(wash.length / 2) - 1]);
const washSand = LAND.at('the-wash');
const sandNext = wash[nearestOnLine(wash, washSand.x, washSand.z).index + 2];
const sandRun = Math.hypot(sandNext.x - washSand.x, sandNext.z - washSand.z);
const washDanger = {
  sand: washSand, sandExit: {x: (sandNext.x - washSand.x) / sandRun, z: (sandNext.z - washSand.z) / sandRun},
  scout: night2Point(washSand.x + 54, washSand.z + 45),
  pursuit: [-1, 1].map(side => {
    const camp = NIGHT_1_SITES.washTracks.position;
    return {start: night2Point(camp.x + side * 14, camp.z + 18), home: {x: camp.x + side * 42, z: camp.z + 50}};
  }),
};
// The same sand as the Scablands scene draws it in every mode (src/world/night-1-wash.js, WASH-SAND-SEEN-ALWAYS).
export const NIGHT_1_WASH_DANGER = washDanger;
const boneRoad = routeFor([{road: 'mall-road'}, {road: 'mall-boneyard-road', until: 'south-ford'},
  {to: 'south-ford'}, {road: 'mall-boneyard-road', from: 'south-ford', until: 'boneyard'}],
  {start: point(firstNight.cinder.place), destination: dinerAt, land: LAND, net: ROAD_NET});
// Every choice leaves Cinder's back gate. Go around the outside of the
// yard before joining the northbound Mall road; never turn through its wall.
const gateBeyond = {x: firstNight.carStart.x + Math.sin(firstNight.carStart.heading) * 100,
  z: firstNight.carStart.z + Math.cos(firstNight.carStart.heading) * 100, radius: 8};
const mallStart = ROAD_NET.road('mall-road').points[0];
const mallLength = Math.hypot(mallStart.x - LAND.yard.x, mallStart.z - LAND.yard.z);
const mallBeyond = {x: LAND.yard.x + (mallStart.x - LAND.yard.x) / mallLength * 150,
  z: LAND.yard.z + (mallStart.z - LAND.yard.z) / mallLength * 150, radius: 12};
// Stop on the road beside Dot, before the Boneyard wreck field.
const dinerRoad = boneRoad.slice(0, -1);
const dinerAlong = nearestOnLine(dinerRoad, dinerAt.x, dinerAt.z).along;
const bone = [gateBeyond, mallBeyond, ...sliceLine(dinerRoad, 0, dinerAlong).slice(2), dinerStop];
const boneHome = roadWay(dinerStop, home.position).slice(1);
const {x: wreckX, z: wreckZ} = NIGHT_1_ROAD_RISK.boneyard.spawnOffset;
const wreckPassage = LAND.at('boneyard', wreckX, wreckZ);
const wreckLane = nearestOnLine(boneHome, wreckPassage.x, wreckPassage.z).index;
const wreckFrom = boneHome[wreckLane], wreckTo = boneHome[wreckLane + 1];
const wreckRun = Math.hypot(wreckTo.x - wreckFrom.x, wreckTo.z - wreckFrom.z);
const scavengers = {...night2Point(wreckPassage.x, wreckPassage.z),
  tx: (wreckTo.x - wreckFrom.x) / wreckRun, tz: (wreckTo.z - wreckFrom.z) / wreckRun};
export const NIGHT_1_WAYS = [
  {id: 'east', name: 'The East Road and the Girder Bridge', points: [...east.points, home.position]},
  {id: 'wash', name: 'The Wash (rough)', points: wash},
  {id: 'boneyard', name: 'The Boneyard road, by the South Ford', points: [...bone, ...boneHome]},
];
const talk = (id, next, scene = scenes[id]) => ({id, kind: 'talk', scene: scene?.choices ? {...scene,
  ...(id === 'gate' ? {choiceHeading: scene.choiceHeading ?? NIGHT_1_ROAD_HEADING,
    choiceHint: scene.choiceHint ?? NIGHT_1_ROAD_HINT} : {}),
  choices: scene.choices.map(choice => ({...choice, detail: choice.detail ?? NIGHT_1_CHOICE_DETAILS[choice.id]}))} : scene,
  ...(next ? {then: next} : {})});
const reach = (id, p, next, what) => ({id, kind: 'reach', onFoot: true, place: p, radius: p.radius, then: next, what});
const driveName = id => id === 'return-yard' ? 'Cinder at the yard' : id === 'boneyard-road' ? "Dot's Diner"
  : id.includes('bridge') || id === 'east-road' ? 'The Girder Bridge' : id === 'wash-road' ? 'The Wash camp' : 'Tin Town gate';
const drive = (id, points, next, extra = {}) => ({id, kind: 'night-1-drive', ember: EMBER_RULE,
  path: points.map((p, i) => ({...place(id + '-' + i, point(p), p.radius ?? extra.pathRadius ?? 35),
    name: p.name ?? driveName(id), ...(p.bankLane ? {bankLane: true} : {})})), destination: home, radius: 12,
  braziers: firstNight.braziers, townGate: town.gateOutside, then: next, what: 'Carry the fire to Tin Town.', ...extra});
export function night1Job(seed, {dotFriend = false} = {}) {
  const before = sliceLine(east.points, 0, along - 145).slice(1);
  const after = sliceLine(east.points, along + 145, 1e9).slice(1);
  const dx = exit.x - entry.x, dz = exit.z - entry.z, length = Math.hypot(dx, dz), tx = dx / length, tz = dz / length;
  const bridgePoint = (along, side = 0) => ({x: bridge.x + tx * along + tz * side, z: bridge.z + tz * along - tx * side});
  const bridgePath = [bridgePoint(-65, 4.5), bridgePoint(-35, 4.5), bridgePoint(0), bridgePoint(35, -4.5), bridgePoint(65, -4.5), exit];
  // The fight can end before the first bank. Approach each remaining bank
  // in its open lane and stay there until the rear of the car has cleared it.
  const bankLane = (along, side) => ({...bridgePoint(along, side), radius: 5, bankLane: true});
  const escapePath = [bridgePoint(-65, 4.5), bankLane(-47, 4.5), bankLane(-25, 4.5), bridgePoint(0),
    bankLane(23, -4.5), bankLane(45, -4.5), bridgePoint(65, -4.5), exit];
  // Short sections follow the deck's grade all the way across. Sampling the
  // outside edge finds the river bed, so take each height on the centreline.
  const rails = [-1, 1].flatMap(side => Array.from({length: 8}, (_, i) => {
    const along = -77 + i * 22, centre = bridgePoint(along);
    return {id: 'night-1-bridge-kerb-' + side + '-' + i,
      position: {...night2Point(centre.x + tz * side * 7, centre.z - tx * side * 7), y: night2Point(centre.x, centre.z).y},
      heading: Math.atan2(tx, tz), halfWidth: .3, halfDepth: 11, height: .8, burnable: false};
  }));
  const banks = [-1, 1].map((side, i) => {
    const p = bridgePoint(side * 35, side * 4);
    return {id: 'night-1-ash-bank-' + i, position: night2Point(p.x, p.z), heading: Math.atan2(tx, tz),
      halfWidth: 4, halfDepth: 2, height: 1.5, burnable: false, openSide: i === 0 ? 'left' : 'right'};
  });
  const pursuit = [-1, 1].map((side, index) => ({
    start: {...place('rider-post', bridgePoint(160 + index * 12, side * 8)).position, heading: Math.atan2(-tx, -tz)},
    home: bridgePoint(175, side * 22),
  }));
  const eastPursuit = {pursuit, pursuitStart: bridgePoint(115), direction: {tx, tz}};
  const bridgeRun = {bridge: true, bridgeCentre: bridge, bridgeAsh: {...firstNight.bridgeAsh, exitX: tx, exitZ: tz,
    gaps: firstNight.bridgeAsh.gaps.map((gap, index) => ({...gap, halfLength: 6 + index})),
    warningSeconds: 1.5, warningText: 'Cinder (radio): ' + NIGHT_1_BRIDGE_WARNING},
    bridgeStart: entry, barriers: banks, rails,
    lentWeapon: 'flamethrower'};
  // A car taking the open half beside a bank is clear of the falling ash.
  // The break-out keeps its own timing and patch placement.
  const crossBridgeAsh = {...bridgeRun.bridgeAsh, gaps: bridgeRun.bridgeAsh.gaps.map((gap, index) =>
    index === 0 ? gap : {...gap, ...bridgePoint(index === 1 ? -22 : 46)})};
  return {id: NIGHT_1_ID, name: 'Carry it in', title: 'Carry it in', yard: true, startsAtOnce: true, seed,
    dotFriend, steps: [
      {...talk('note'), carStart: firstNight.carStart},
      {...talk('gate'), branches: {east: 'east-road', wash: 'wash-road', boneyard: 'boneyard-road'}},
      drive('east-road', before, 'bridge'), talk('bridge'),
      drive('cross-bridge', bridgePath, 'east-home', {...bridgeRun, bridgeAsh: crossBridgeAsh, eastPursuit, pathRadius: 14}),
      drive('east-home', [...after, home.position], 'walk-hearth', {eastPursuit, stopAtDestination: true, townArrival: true}),
      {...talk('surround'), branches: {'tip-half': 'east-home', 'break-out': 'escape-bridge'}},
      drive('escape-bridge', escapePath, 'east-home', {...bridgeRun, escape: true, pathRadius: 14,
        what: 'Drive off the four riders, then get across the bridge.'}),
      talk('bridge-lost', 'walk-bridge-home', {lines: [
        {speaker: 'clinker', words: "Your car is wrecked, and the fire is mine now. I'm leaving you one lump, so that you can carry it home and tell them who took the rest."},
        {speaker: 'clinker', words: "You'll have to walk from here. Your people can tow your car home at dawn."},
      ]}),
      reach('walk-bridge-home', town.gateOutside, 'walk-hearth', 'Carry the pot to Tin Town on foot. Your car will be towed in at dawn.'),
      drive('wash-road', wash.slice(1, Math.floor(wash.length / 2)).map((p, i, points) =>
        i === points.length - 1 ? {...p, radius: 7} : p), 'tracks', {washDanger}),
      talk('tracks'), drive('wash-home', wash.slice(Math.floor(wash.length / 2)), 'walk-hearth', {washDanger, stopAtDestination: true, townArrival: true}),
      drive('boneyard-road', bone, 'dot', {stopAtDestination: true, dinerStop}),
      {...talk('dot', null, dotFriend ? {...scenes.dot, lines: scenes['dot-friend'].lines} : scenes.dot),
        branches: {'give-dot': 'dot-oven', 'promise-dot': 'promise-dot', 'pass-dot': 'pass-dot'}},
      reach('dot-oven', {...ovenMouth, name: "Dot's oven"}, 'give-dot', "Get out and walk to Dot's oven. It stands outside the diner, on the road side."),
      talk('give-dot', 'bone-home'), talk('promise-dot', 'bone-home'), talk('pass-dot', 'bone-home'),
      drive('bone-home', boneHome, 'walk-hearth', {scavengers, stopAtDestination: true, townArrival: true}),
      drive('return-yard', [point(firstNight.cinder.place)], 'reserve', {yardArrival: firstNight.cinder.place, what: 'The fire in the pot has gone out. Drive back to Cinder at the yard.', reserveTrip: true}),
      talk('reserve'), drive('reserve-home', (roadWay(point(firstNight.cinder.place), home.position) ?? east.points).slice(1), 'walk-hearth', {reserveTrip: true, stopAtDestination: true, townArrival: true}),
      reach('walk-hearth', hearth, 'hearth', 'Get out of the car and carry the pot to the hearth.'),
      talk('hearth'), {id: 'tip-hearth', kind: 'night-1-hearth', hearth, then: 'count', what: 'Tip the red lumps gently into the hearth.'},
      talk('count'), talk('pie', 'moss'), talk('moss'), talk('lamp'),
      talk('company', 'light-gate'),
      {id: 'light-gate', kind: 'night-1-lamp', brand: true, hearth, hearthFront: hearth, places: [lamp], braziers: firstNight.braziers, then: 'walkers',
        what: 'Carry the brand to the gate lamp and stand in the circle around it.'},
      {id: 'carried-in', kind: 'night-1-carried', hearth, hearthFront: hearth, then: 'close'},
      talk('walkers'), talk('close', 'done'),
    ]};
}
function record(chapter, id, effects) {
  const choice = {id: 'night-1/' + id, effects};
  const next = applyChoice(chapter.ledger, choice);
  chapter.ledger = next.ledger;
  if (next.changes.length) chapter.journal.push(choice);
}
const mark = id => ({type: 'mark', id});
export function createNight1(definition) {
  const opening = {seed: definition.seed >>> 0, night: 1, embers: 0};
  return {opening, ledger: createLedger(opening), journal: [], pot: freshNight1Pot(),
    route: null, plannedRoute: null, visitedSteps: [], lamps: {}, routes: [], props: {}, night: false, evening: .05};
}
export function restartNight1Road(worldJob) {
  const previous = worldJob.night1;
  if (!previous?.route || !previous.roadStart) return false;
  worldJob.night1 = {...createNight1(worldJob.definition), ...structuredClone(previous.roadStart),
    route: previous.route, plannedRoute: previous.plannedRoute, roadStart: structuredClone(previous.roadStart)};
  worldJob.job = createJob(worldJob.definition);
  worldJob.job.stepIndex = worldJob.job.steps.findIndex(step => step.id === previous.route + '-road');
  enterNight1(worldJob);
  return true;
}
export function night1Page(ledger) {
  const page = ledgerPageData(ledger);
  return page && {...page, night: 1, gas: null,
    people: page.people.map(person => person.name === 'Moss' ? {...person, last: 'You met him by the hearth.'} : person),
    memories: Object.entries(NIGHT_1_MARKS).filter(([id]) => ledger.marks.includes(id)).map(([, text]) => text)};
}
// A speaker turns to face the car (story-people-view's attendTo), so the talk's camera stands on the car's side of the
// speaker, 2.4 to 3.7 m away and a little to one side. A fixed offset showed the speaker's back whenever the car stood
// on the other side: Cinder at the yard gate and Clinker on the bridge (Claude's hand drive, 2 December 2026).
export function talkCamera(focus, listener) {
  const dx = listener.x - focus.x, dz = listener.z - focus.z, far = Math.hypot(dx, dz);
  const ux = far ? dx / far : 0, uz = far ? dz / far : 1, out = Math.min(3.7, Math.max(2.4, far * .6)), side = out * .3;
  return {position: {...focus, x: focus.x + ux * out + uz * side, z: focus.z + uz * out - ux * side, y: focus.y + 1.8},
    target: {...focus, y: focus.y + 1.4}, fov: 48};
}
export function night1WalkVisible(state, worldJob) {
  const {night1, job} = worldJob;
  const step = job.steps[job.stepIndex];
  if (state === 'closed') return night1.route !== 'boneyard';
  if (state === 'pie') return !!night1.pie && step?.id === 'give-dot';
  const placed = step?.id === 'tip-hearth' ? job.stepState.placed ?? 0 : night1.ledger.stocks.embers;
  return Number(state.slice(5)) < placed;
}

export function enterNight1(worldJob, carAt) {
  const chapter = worldJob.night1, job = worldJob.job, step = job.steps[job.stepIndex];
  if (!step) {chapter.completed = true; chapter.page = night1Page(chapter.ledger); return;}
  if (step.kind === 'night-1-drive') {
    if (carAt) step.pathStart = {...carAt};
    if (step.id === 'return-yard' && carAt) {
      const points = roadWay(carAt, point(firstNight.cinder.place));
      if (points?.length > 1) step.path = points.slice(1).map((p, i) => ({...place('return-yard-' + i, p, 35), name: 'Cinder at the yard'}));
    }
    step.pot = structuredClone(chapter.pot);
    if (step.stopAtDestination) step.path.at(-1).radius = 12;
    if (step.id === 'return-yard') step.reserveTrip = true;
  }
  if (step.id === 'surround' && chapter.pot.lumps === 1) step.scene = {...step.scene,
    lines: [{speaker: 'clinker', words: 'There is only one lump in that pot. Keep it, and tell Tin Town who let you pass.'}],
    choices: step.scene.choices.map(choice => choice.id === 'tip-half' ? {...choice,
      words: 'Keep the lump and drive on.', detail: 'Clinker lets you keep the last lump.'} : choice)};
  if (step.scene?.choices) step.scene = {...step.scene, choices: step.scene.choices.map(choice => ({...choice,
    detail: choice.detail ?? NIGHT_1_CHOICE_DETAILS[choice.id]}))};
  if (step.id === 'dot') step.scene = {...step.scene, choices: step.scene.choices.map(c =>
    c.id === 'give-dot' && chapter.pot.lumps < 1 ? {...c, disabled: 'The fire in the pot has gone out.'} : c)};
  if (step.id === 'tip-hearth') step.lumps = chapter.pot.lumps;
  if (step.id === 'count') step.scene = night1Arrival(chapter.ledger.stocks.embers, chapter.ledger.marks.includes('night-1-reserve'));
  if (step.id === 'light-gate') {
    step.attacked = chapter.ledger.feud === 'Raiding';
    // These men come through the gate, rather than walking from the far wall.
    step.ashEntries = step.attacked ? [-1, 1].map(side => place('night-1-gate-ash-' + side,
      {x: town.gate.x + side * 2, z: town.gate.z + 5})) : [];
    chapter.night = true;
  }
  if (step.id === 'close' && !chapter.bank) {
    const bank = bankHearth(chapter.ledger);
    chapter.ledger = bank.ledger; chapter.bank = {burned: bank.burned, needed: bank.needed};
    step.scene = night1Closing(chapter.ledger.stocks.embers, {
      // The gate's result changes the store and the marks only when the Ash Men saw the pot (routeNight1).
      held: chapter.ledger.feud === 'Raiding' && chapter.ledger.marks.includes('ash-saw-pot') ? chapter.lamps[lamp.id] : undefined,
      reserve: chapter.ledger.marks.includes('night-1-reserve'),
      carried: chapter.carriedFromGate ? chapter.lamps[lamp.id] : undefined,
    });
  }
  let cast = [], focus;
  const person = (id, p, figure = id) => ({id, figure, position: night2Point(p.x, p.z), yaw: 0});
  if (['note', 'gate', 'reserve'].includes(step.id)) cast = [person('cinder', firstNight.cinder.figure.position)];
  else if (step.id === 'bridge') {
    const hit = ROAD_NET.nearest(bridge.x, bridge.z);
    const a = hit.road.points[hit.index], b = hit.road.points[hit.index + 1];
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const at = {x: bridge.x - Math.sin(yaw) * 60 + Math.cos(yaw) * 4.2,
      z: bridge.z - Math.cos(yaw) * 60 - Math.sin(yaw) * 4.2};
    cast = [{...person('clinker', at), yaw: yaw + Math.PI}];
  }
  else if (['surround', 'bridge-lost'].includes(step.id)) {
    // Clinker speaks at the driver's window, on the same floor as the car.
    const car = carAt ?? {...night2Point(exit.x, exit.z), heading: 0}, yaw = car.heading || 0;
    const at = {x: car.x - Math.cos(yaw) * 1.9, z: car.z + Math.sin(yaw) * 1.9};
    cast = [{...person('clinker', at), position: {...at, y: car.y}, yaw: Math.atan2(car.x - at.x, car.z - at.z)}];
  }
  else if (['dot', 'dot-oven', 'give-dot', 'promise-dot', 'pass-dot'].includes(step.id))
    cast = [person('dot', dinerAt)];
  else if (step.id === 'walkers') cast = walkerGroupAt(town.camp.position, Math.PI / 2, (x, z) => night2Point(x, z).y);
  else if (['hearth', 'tip-hearth', 'count', 'pie', 'moss', 'lamp', 'company', 'close', 'light-gate'].includes(step.id))
    cast = [person('auntie-solder', town.auntie.position), person('moss', {x: town.hearth.position.x + 5, z: town.hearth.position.z + 1}),
      person('cinder', {x: town.hearth.position.x - 4, z: town.hearth.position.z + 3})];
  // Standing people remain present between conversations. Their collision bodies
  // follow these same simulation positions, never a renderer's pose.
  const residents = [person('cinder', firstNight.cinder.figure.position), person('dot', dinerAt),
    person('auntie-solder', town.auntie.position), person('moss', {x: town.hearth.position.x + 5, z: town.hearth.position.z + 1})];
  cast.push(...residents.filter(person => !cast.some(present => present.id === person.id)));
  worldJob.storyPeople = createStoryPeople(cast);
  // Auntie Solder is one of the residents above in every scene, so the row of town folk stands without her.
  worldJob.solidGrid?.setTownPeople?.(true, false);
  worldJob.solidGrid?.setStoryPeople(worldJob.storyPeople);
  // Cars keep their original diner, oven and door envelopes. Walkers use the drawing below.
  worldJob.solidGrid?.setCamp([...NIGHT_1_DINER.solids, {
    id: oven.id, kind: 'barricade', x: oven.position.x, z: oven.position.z, base: oven.position.y,
    halfX: .9, halfZ: .9, height: 2.25, verticalClearance: true,
  }, {
    id: 'dot-diner-door', kind: 'barricade', ...dinerDoor, base: NIGHT_1_DINER.base,
    halfX: .18, halfZ: .7, height: 3.3, heading: NIGHT_1_DINER.heading, verticalClearance: true,
  }]);
  // On the other roads Dot is seen at the window, behind the diner's wall.
  worldJob.solidGrid?.setWalkingCamp(NIGHT_1_WALK, state => night1WalkVisible(state, worldJob),
    id => id !== 'dot' || chapter.route === 'boneyard');
  focus = cast.find(p => p.id === step.scene?.lines?.[0]?.speaker)?.position ?? cast[0]?.position;
  chapter.camera = step.kind === 'talk' && focus ? talkCamera(focus, carAt ?? firstNight.carStart) : null;
  if (step.id === 'walkers') chapter.camera = town.tower;
  if (step.id === 'tracks') {
    const p = NIGHT_1_SITES.washTracks.position;
    chapter.camera = {position: {...p, x: p.x + 6, y: p.y + 5, z: p.z + 7},
      target: {...p, x: p.x + 1.5}, fov: 48};
  }
  worldJob.tinTownGateProgress = 1;
}

// Called by the simulation before a drive tick. Already played encounters and
// the carried pot survive a change of mind; only the route's next step changes.
export function followNight1Road(worldJob, here) {
  const chapter = worldJob.night1, job = worldJob.job, step = job.steps[job.stepIndex];
  if (!chapter || step?.kind !== 'night-1-drive' || step.reserveTrip || step.escape) return null;
  const route = night1RoadAt(here, chapter.route, NIGHT_1_WAYS, firstNight.cinder.place, home);
  if (!route) return null;
  chapter.pot = structuredClone(job.stepState.pot ?? chapter.pot);
  chapter.route = route;
  const way = NIGHT_1_WAYS.find(way => way.id === route);
  const progress = nearestOnLine(way.points, here.x, here.z).along;
  const milestone = route === 'east' ? bridge : route === 'wash' ? NIGHT_1_SITES.washTracks.position : dinerStop;
  const passed = progress > nearestOnLine(way.points, milestone.x, milestone.z).along + (route === 'east' ? 145 : 25);
  const encounter = route === 'east' ? 'bridge' : route === 'wash' ? 'tracks' : 'dot';
  const visited = chapter.visitedSteps.includes(encounter);
  const destination = passed || visited ? {east: 'east-home', wash: 'wash-home', boneyard: 'bone-home'}[route] : route + '-road';
  job.stepIndex = job.steps.findIndex(step => step.id === destination);
  job.stepState = {};
  enterNight1(worldJob, here);
  const following = job.steps[job.stepIndex];
  // Join at the car's place on that road, rather than sending it back to its start.
  job.stepState.index = Math.min(following.path.length - 1,
    nearestOnLine(following.path.map(point), here.x, here.z).index + 1);
  return NIGHT_1_ROAD_RADIO[route];
}

export function routeNight1(worldJob, previous, next) {
  const chapter = worldJob.night1;
  const step = worldJob.job.steps[previous];
  const warnedAboutAsh = () => next.events.push({type: 'night1Danger', cue: 'story.seen',
    text: 'The Ash Men saw you. They will come looking.'});
  if (next.events.some(event => event.type === 'night1ScoutSaw') && !chapter.washScoutSaw) {
    const before = chapter.ledger.feud;
    chapter.washScoutSaw = true;
    if (before === 'Watching') {
      record(chapter, 'wash-seen', [{type: 'feud', by: 1}]);
      warnedAboutAsh();
    }
  }
  // Copy the pot on every tick, including the final tick of a drive.
  const arrived = next.events.find(e => e.type === 'night1Drive');
  if (arrived) chapter.pot = arrived.pot;
  else if (next.stepIndex === previous && next.stepState.pot) chapter.pot = next.stepState.pot;
  if (next.stepIndex === previous) return;
  if (step.townArrival && next.steps[next.stepIndex]?.id === 'walk-hearth') next.events.push({type: 'night1Cue', cue: 'night.one.lamp'});
  chapter.visitedSteps = [...new Set([...chapter.visitedSteps, step.id])];
  const chosen = next.events.find(e => e.type === 'talkChoice');
  if (step.id === 'gate') {
    chapter.route = chapter.plannedRoute = chosen.id;
    record(chapter, 'cinder', [{type: 'met', person: 'cinder', text: "She gave you the last of the Everburn's fire to carry."}]);
    chapter.roadStart = structuredClone({ledger: chapter.ledger, journal: chapter.journal});
  }
  if (step.id === 'bridge') {
    const before = chapter.ledger.feud;
    record(chapter, 'seen', [...(before === 'Watching' ? [{type: 'feud', by: 1}] : []), mark('ash-saw-pot'),
      {type: 'met', person: 'clinker', text: 'He saw you on the Girder Bridge.'}]);
    if (chapter.ledger.feud !== before) warnedAboutAsh();
  }
  if (step.id === 'tracks') record(chapter, 'wash', [mark('know-wash')]);
  if (step.id === 'moss') record(chapter, 'moss', [{type: 'met', person: 'moss', text: 'He looks after Big Bess, the town tanker.'}]);
  if (step.id === 'surround' && chosen.id === 'tip-half' && chapter.pot.lumps > 1) {
    chapter.pot = {...chapter.pot, lumps: Math.floor(chapter.pot.lumps / 2)};
    record(chapter, 'took-half', [mark('ash-took-fire')]);
  }
  if (arrived?.lost) {
    chapter.pot = {...chapter.pot, lumps: 1, ember: 100, out: false}; chapter.carUnavailable = true;
    record(chapter, 'took-rest', [mark('ash-took-fire'), mark('night-1-car-at-dawn')]);
    next.events.push({type: 'night1Cue', cue: 'story.gate.latch'}, {type: 'night1Cue', cue: 'night.one.grey'});
  }
  if (step.id === 'reserve') {
    chapter.pot = {...freshNight1Pot(), lumps: 1};
    record(chapter, 'reserve', [mark('night-1-reserve')]);
  }
  if (step.id === 'dot') record(chapter, 'met-dot', [{type: 'met', person: 'dot', text: "You met her at her diner on the Boneyard road."}]);
  if (step.id === 'dot' && chosen.id === 'give-dot') chapter.dotGift = true;
  if (step.id === 'dot-oven') {
    chapter.pot = {...chapter.pot, lumps: chapter.pot.lumps - 1, ember: 100}; chapter.pie = true;
    record(chapter, 'dot-lit', [{type: 'word', person: 'dot', set: 'Friendly'}, {type: 'roadWord', by: 1}, mark('dot-oven-lit')]);
    next.events.push({type: 'night1Cue', cue: 'night.one.oven'});
  }
  if (step.id === 'dot' && chosen.id === 'promise-dot') record(chapter, 'dot-promise', [
    {type: 'promise', id: 'dot-ember', person: 'dot', due: 4, text: 'You promised Dot an ember by the fourth night.'}]);
  if (step.id === 'dot' && chosen.id === 'pass-dot') record(chapter, 'dot-passed', [mark('passed-dot-oven')]);
  if (step.id === 'walk-hearth') {
    record(chapter, 'auntie', [{type: 'met', person: 'auntie-solder', text: 'She was stirring cold soup over a cold hearth.'}]);

    if (chapter.pie) record(chapter, 'pie', [{type: 'word', person: 'auntie-solder', set: 'Friendly'}]);
  }
  if (step.id === 'tip-hearth') record(chapter, 'delivery', [{type: 'stock', stock: 'embers', by: chapter.pot.lumps}]);
  if (step.id === 'count' && !chapter.pie) next.stepIndex = next.steps.findIndex(s => s.id === 'moss');
  if (step.id === 'lamp' && chapter.ledger.feud !== 'Raiding') next.stepIndex = next.steps.findIndex(s => s.id === 'light-gate');
  const lampResult = next.events.find(e => e.type === 'night1Lamp');
  if (step.id === 'carried-in') chapter.night = false;
  if (lampResult) {
    if (lampResult.carried) chapter.carriedFromGate = true;
    chapter.lamps = {...worldJob.job.stepState.lamps, [lamp.id]: lampResult.held};
    if (chapter.ledger.marks.includes('ash-saw-pot')) {
      const effects = lampResult.held ? [mark('held-town-gate'), {type: 'word', person: 'auntie-solder', set: 'Friendly'}] : [];
      if (!lampResult.held && !chapter.ledger.marks.includes('night-1-reserve'))
        effects.push({type: 'stock', stock: 'embers', by: -1});
      record(chapter, 'gate', effects);
      if (!lampResult.carried) next.stepIndex = next.steps.findIndex(s => s.id === 'close');
    }
  }
  next.done = next.stepIndex >= next.steps.length;
}
