import {talkScreen} from '../../story/talk.js';
import {ledgerPageData} from '../../story/ledger.js';
import {NIGHT_5_HEARTH, NIGHT_5_BELL, NIGHT_5_INSIDE, NIGHT_5_WALL, NIGHT_5_SENT_HOME,
  NIGHT_5_CLINKER, NIGHT_5_RELL, NIGHT_5_DOT, NIGHT_5_PARLEY_OFFER, NIGHT_5_TOWER_TIN_TOWN,
  night5Gate, night5Bo, night5OneShort, night5Parley, night5Tower} from '../../story/scenes/night-5.js';
import {OUTPOST_WORLD_BY_ID} from '../neighbours/content/outposts-world.js';
import {LAND} from '../scablands-names.js';
import {ROAD_NET} from '../scablands-road.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';
import {nearestOnLine, sliceLine} from '../scablands-ways.js';
import {NIGHT_1_SITES} from './night-1.js';
import {NIGHT_2_SITES, night2Point} from './night-2-sites.js';
import {advanceLastNight, enterLastNight, ROAD_WATCH_CAPTIONS} from './night-5-last.js';
import {FURNACE_WORDS_CAPTIONS} from './night-5-furnace-words.js';
import {NIGHT_5_ENDING_NAMES, seeLastNightChoices} from './night-5-last-rule.js';
import {mesaTunnelSegments} from './day-3-mesa-rule.js';
import {OLD_SMOKE} from './old-smoke.js';
import {chooseNight5, createNight5, deliverClinkerEmber, night5Lenders,
  night5FireRule, night5Midnight, seeNight5Lights, warmNight5Hearth} from './night-5-rule.js';

export const NIGHT_5_ID = 'story-night-5';
const FURNACE_ID = 'old-smoke-furnace';
const {gate, hearthApproach, gateOutside, tower, camp} = NIGHT_2_SITES;
const hearth = hearthApproach.position;
const town = gateOutside.position;
const place = (id, point, radius = 4) => ({id, position: night2Point(point.x, point.z), radius});
const offset = (point, x, z) => night2Point(point.x + x, point.z + z);
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const tilt = (point, height) => ({...point, y: point.y + height});
const pose = (point, target) => ({...point, heading: facing(point, target)});
const person = (id, position, yaw, extra = {}) => ({id, position, yaw, ...extra});
const talk = (id, scene, then, extra = {}) => ({id, kind: 'talk', scene, then, ...extra});
const reach = (id, place, what, then, extra = {}) => ({id, kind: 'reach', onFoot: true, radius: place.radius, place, what, then, ...extra});
const action = (id, mode, then, extra = {}) => ({id, kind: 'night-5-action', action: mode, then, stationary: true, ...extra});
const stage = (positions, footStart = null, carStart = null, resetActors = true) =>
  ({positions, footStart, carStart, resetActors});
const atHearth = () => [person('auntie-solder', offset(hearth, 1.8, 1.6), Math.PI),
  person('cinder', offset(hearth, -.7, 2), Math.PI)];

const east = ROAD_NET.road('east-road').points;
const bridge = LAND.at('girder-bridge');
const bridgeAlong = nearestOnLine(east, bridge.x, bridge.z).along;
const gateAlong = nearestOnLine(east, town.x, town.z).along;
const roadAt = along => sliceLine(east, along, along + .1)[0];
const carStart = roadAt(gateAlong - 14);
const nearBridge = roadAt(bridgeAlong + 32);
// NIGHT-5-ROADS: the carry to Clinker is about 1,400 m, not the 2,730 m from the gate. As Day 3's stretches do
// (docs/story/day-3-pace.md), the drive starts partway along the road, at a cut from the boy's run at the gate.
export const BRIDGE_ROAD_METRES = 1400;
const bridgeRoadStart = bridgeAlong + 32 + BRIDGE_ROAD_METRES;
const roadHeading = facing(nearBridge, roadAt(bridgeAlong - 10));
const bridgeSide = (point, metres) => {
  const x = point.x + Math.cos(roadHeading) * metres;
  const z = point.z - Math.sin(roadHeading) * metres;
  return {x, y: scablandsActorHeightAt(x, z), z};
};
const clinkerAt = bridgeSide(nearBridge, 6.3);
const bridgeListener = bridgeSide(roadAt(bridgeAlong + 29), 2.6);
const potAtBridge = bridgeSide(roadAt(bridgeAlong + 30.7), 5.55);
const bridgeRoad = sliceLine(east, bridgeAlong + 32, bridgeRoadStart + 12).reverse();
const bridgeside = place('night-5-bridge-end', nearBridge, 12);
const roadMarks = [];
for (let at = bridgeRoadStart - 44; at > bridgeAlong + 55; at -= 85)
  roadMarks.push(place('night-5-road-' + roadMarks.length, roadAt(at), 37));
roadMarks.push(bridgeside);

const boyAtGate = offset(town, -.9, -4);
const boAtGate = offset(boyAtGate, 2.3, .2);
const gateMeeting = place('night-5-boy-meeting', offset(boyAtGate, 0, -2.9), 2.3);
const towerBase = place('night-5-tower-ladder', offset({x: gate.x, z: gate.z}, 4.7, -4.8), 2.4);
const boyRunPath = [roadAt(gateAlong - 22), roadAt(gateAlong - 45), roadAt(gateAlong - 80)];
const furnacePath = sliceLine(east, bridgeAlong - 185, bridgeAlong - 89).map((point, index) =>
  ({id: 'night-5-smoke-road-' + index, position: {...point, y: 0}}));
const furnace = {id: FURNACE_ID, path: furnacePath, speed: OLD_SMOKE.baseSpeed, health: 3,
  heading: facing(furnacePath[0].position, furnacePath.at(-1).position)};
const smokeFrom = bridgeSide(furnacePath.at(-1).position, 4.1);
const smokeStops = bridgeSide(roadAt(bridgeAlong - 52), 4.3);
const parleyListener = bridgeSide(roadAt(bridgeAlong - 47), 3.2);
const ashLamp = offset(parleyListener, -1.5, .5);
const hearthLight = {...tilt(offset(hearth, .2, 2.6), 1.1), intensity: 27};
const gateLight = {...tilt(offset(gateMeeting.position, -2.2, -1.4), 2.4), intensity: 38};
// NIGHT-5-ROADS round 2: the pot's light on the deck and on Clinker has to show from the road, so it is nearly twice what it was.
const bridgeLight = {...tilt(potAtBridge, .9), intensity: 30};
const parleyLight = {...tilt(ashLamp, 1.15), intensity: 19};
const smokeWalk = sliceLine(east, bridgeAlong - 85, bridgeAlong - 54).map(point => bridgeSide(point, 4.1));
const smokeWalking = person('old-smoke', smokeFrom, facing(smokeFrom, smokeStops),
  {action: 'walk', pace: 2.1, path: [...smokeWalk, smokeStops]});
const smokeSpeaking = person('old-smoke', smokeStops, facing(smokeStops, parleyListener));

const schoolAt = LAND.at(...OUTPOST_WORLD_BY_ID.get('plane-school').at);
const shipsAt = LAND.at('ships-in-sand', 8, 18);
export const NIGHT_5_FIRE_PLACES = {
  dot: tilt(NIGHT_1_SITES.oven.position, 3),
  school: tilt(night2Point(schoolAt.x, schoolAt.z), 4),
  ships: tilt(night2Point(shipsAt.x, shipsAt.z), 8),
  walkers: tilt(camp.position, 1.3),
};
const towerEye = {...tower.position, y: tower.position.y + 3.9};
const fireBearings = Object.values(NIGHT_5_FIRE_PLACES).map(point => facing(towerEye, point));
const bearing = (Math.min(...fireBearings) + Math.max(...fireBearings)) / 2;
const towerTarget = {x: towerEye.x + Math.sin(bearing) * 650,
  y: towerEye.y - 12, z: towerEye.z + Math.cos(bearing) * 650};
const smokeAtTower = {
  x: towerEye.x + Math.sin(bearing) * 1.55 + Math.cos(bearing) * 2.02,
  y: towerEye.y - 1.96,
  z: towerEye.z + Math.cos(bearing) * 1.55 - Math.sin(bearing) * 2.02,
};
const countFires = stage([person('old-smoke', smokeAtTower, bearing - .40)]);
const towerCut = {position: towerEye, target: towerTarget, fov: 75, keepFrame: true};
const gateCut = {position: tilt(offset(gateMeeting.position, -1.15, -.75), 1.65),
  target: tilt(offset(boyAtGate, 1, 0), 1.02), fov: 51, keepFrame: true};
const bridgeCut = {position: tilt(bridgeSide(roadAt(bridgeAlong + 33.5), 3.05), 1.08),
  target: tilt(clinkerAt, .73), fov: 49, keepFrame: true, caption: {x: .8, y: .28}};
const parleyCut = {position: tilt(bridgeSide(roadAt(bridgeAlong - 44), 2), 1.55),
  target: tilt(smokeStops, 1.05), fov: 47, keepFrame: true};

export const NIGHT_5_PLACES = {hearth, gateMeeting, carStart, bridgeside, clinkerAt, towerBase, towerEye, smokeStops, ashLamp};
export const night5Page = ledger => ledgerPageData(ledger);
export function night5Remembered(ledger) {
  const ending = ledger?.marks.findLast(id => id.startsWith('long-cold-ending/'))?.slice('long-cold-ending/'.length);
  if (NIGHT_5_ENDING_NAMES[ending]) return NIGHT_5_ENDING_NAMES[ending];
  if (ledger?.marks.includes('old-smoke-at-hearth')) return 'Old Smoke sat down at your hearth.';
  if (ledger?.marks.includes('boy-inside')) return "Clinker's boy is inside the fence.";
  return 'The Long Cold reaches midnight.';
}

function gatePeople(state) {
  return [
    person('clinkers-boy', boyAtGate, facing(boyAtGate, gateMeeting.position), {action: 'show-hands'}),
    // Bo looks at the player's car, where the player left it on the road, and not at whoever speaks.
    ...(state.bo ? [person('bo', boAtGate, facing(boAtGate, gateMeeting.position), {lookAt: carStart})] : []),
  ];
}

// PEOPLE-REBUILD-LATER-NIGHTS: Clinker sits on the deck with his back against the bridge's side girder, a kerb 0.35 m
// high whose middle runs 0.71 m beyond `clinkerAt`, and faces across the road. Sitting, his hips are 0.32 m behind his
// place and his back half a metre behind it, so his place is 0.65 m in from the girder's middle.
const clinkerSeat = {position: bridgeSide(nearBridge, 6.3 + .06), yaw: Math.atan2(-Math.cos(roadHeading), Math.sin(roadHeading))};
const clinker = () => person('clinker', clinkerSeat.position, clinkerSeat.yaw, {action: 'sleep'});
const hearthWithBoy = () => [...atHearth(), person('clinkers-boy', offset(hearth, -1.9, .1), Math.PI / 2,
  {action: 'sit'})];

const nextFromGate = state => state.bo && !state.boAnswer ? 'bo' : {
  'give-boy-ember': 'boy-runs',
  'carry-clinker-ember': 'bridge-road',
  'invite-boy': 'come-inside',
  'send-boy-home': 'go-home',
}[state.gateAnswer];

function redirect(step, destination) {
  const index = step.steps.findIndex(row => row.id === destination);
  if (index < 0) throw new Error('Unknown Night 5 stage ' + destination);
  step.stepIndex = index;
  step.done = false;
  step.stepState = {};
  step.events = step.events.filter(event => event.type !== 'done');
}

function queueCue(job, id, cue, position) {
  job.requests.push({type: 'chapterCue', id, cue, position});
}

function prepareStep(state, job) {
  const step = job.steps[job.stepIndex];
  if (!step) return state;
  let scene = step.scene;
  switch (step.id) {
    case 'gate':
      scene = night5Gate(state);
      job.requests.push({type: 'marker', draw: false});
      break;
    case 'bo': scene = night5Bo(state.ledger.stocks.embers); break;
    case 'one-short': scene = night5OneShort(state); break;
    case 'parley': scene = night5Parley({...state.world, ledger: state.ledger}); break;
    case 'tower-view': {
      state = seeNight5Lights(state);
      scene = night5Tower(state);
      queueCue(job, 'far-fires', 'story.lights.far', towerEye);
      if (!scene) {
        job.steps[job.stepIndex] = action('tower-view', 'still', 'midnight', {seconds: 7, camera: towerCut,
          farFires: [], chapterStage: step.chapterStage});
        return {...state, camera: towerCut, farFires: []};
      }
      break;
    }
    default: break;
  }
  const farFires = ['tower-view', 'tower-tin-town'].includes(step.id) ? state.tower.fires : null;
  job.steps[job.stepIndex] = {...step, scene};
  return {...state, camera: step.camera ?? null, farFires, farLamp: step.farLamp ?? null, pot: step.pot ?? null, potHeat: step.potHeat ?? null, potEmbers: step.potEmbers ?? null, blanket: step.blanket ?? null,
    sceneLight: step.sceneLight === hearthLight && state.hearth?.low ? {...hearthLight, intensity: 9} : step.sceneLight ?? null,
    ...(step.id === 'walk-to-gate' && {night: true}),
    greyDawn: step.greyDawn === true,
    ...(step.id === 'last-dawn' && {night: false, dawn: true})};
}

function advanceNight5(worldJob, previous, job) {
  let state = worldJob.chapter;
  const before = worldJob.job.steps[previous];
  if (state.lastNight) {
    state = advanceLastNight(state, worldJob, before, job);
    worldJob.chapter = job.stepIndex === previous ? state : prepareStep(state, job);
    return;
  }
  if (job.stepIndex === previous) {
    if (before.id === 'climb-tower') {
      const share = Math.min(1, (job.stepState.elapsed ?? 0) / before.seconds);
      const ground = towerBase.position, top = towerEye;
      const climb = key => ground[key] + (top[key] - ground[key]) * share;
      state.camera = {position: {x: climb('x'), y: climb('y') + (1 - share) * 1.65, z: climb('z')},
        target: towerTarget, fov: 75, keepFrame: true};
    } else if (before.id === 'boy-runs') {
      const boy = worldJob.storyPeople?.find(person => person.id === 'clinkers-boy');
      if (boy) state.camera = {...gateCut, target: tilt(boy.position, .8)};
    }
    return;
  }
  const choice = job.events.find(event => event.type === 'talkChoice');
  if (choice) state = chooseNight5(state, choice.id, choice.asked);
  if (before.id === 'gate' || before.id === 'bo') {
    if (!state.gateAnswer || (before.id === 'bo' && !state.boAnswer)) {
      redirect(job, before.id);
      worldJob.chapter = prepareStep(state, job);
      const talk = worldJob.job.stepState.talk;
      const scene = job.steps[job.stepIndex].scene;
      job.stepState = talk ? {talk, screen: talkScreen(scene, talk)} : {};
      job.events = job.events.filter(event => event.type !== 'talkChoice');
      delete job.talkResult;
      return;
    }
    redirect(job, nextFromGate(state));
    if (choice?.id === 'give-boy-ember' || choice?.id === 'give-bo-ember')
      queueCue(job, choice.id, 'world.ember.scoop', boyAtGate);
  } else if (before.id === 'bridge-talk') {
    state = deliverClinkerEmber(state);
    const returning = job.steps[job.stepIndex];
    const returnWalk = pose(offset(hearth, -5, 5), hearth);
    job.steps[job.stepIndex] = {...returning, chapterStage: stage(atHearth(), returnWalk)};
    queueCue(job, 'set-pot-down', 'world.ember.scoop', potAtBridge);
  } else if (before.id === 'one-short') {
    if (choice?.id === 'light-long-cold-hearth') redirect(job, 'light-hearth');
    if (choice?.id === 'borrow-ships' || choice?.id === 'call-favour')
      redirect(job, night5Lenders(state).length ? 'one-short' : 'light-hearth');
    if (choice?.id === 'borrow-dot' || choice?.id === 'borrow-ships')
      queueCue(job, choice.id, 'world.ember.scoop', hearth);
  } else if (['walk-hearth', 'dot-lends'].includes(before.id) && !night5Lenders(state).length) {
    redirect(job, 'light-hearth');
  } else if (before.id === 'tower-view' && choice?.id === 'invite-smoke') {
    if (state.tower.oldSmokeIn) redirect(job, 'smoke-at-hearth');
    else if (night5FireRule(state.ledger) === 'tin-town') redirect(job, 'tower-tin-town');
  }
  if (before.id === 'light-hearth') {
    state = warmNight5Hearth(state);
    queueCue(job, 'long-cold-hearth', state.hearth.low ? 'world.brand.out' : 'world.brand.catch', hearth);
    if (!state.emberDelivered) redirect(job, 'midnight');
  }
  if (choice) state = seeLastNightChoices(state, [choice.id, ...choice.asked]);
  if (before.id === 'midnight' && job.done) state = enterLastNight(night5Midnight(state), job);
  if (before.id === 'furnace-arrives') queueCue(job, 'furnace-stops', 'story.furnace.doors', furnacePath.at(-1).position);
  worldJob.chapter = prepareStep(state, job);
}

const lifecycle = {
  begin(worldJob) {
    worldJob.chapter = {...createNight5(worldJob.definition.chapterWorld), sceneLight: hearthLight,
      savedAtStart: worldJob.definition.chapterSnapshot};
  },
  advance: advanceNight5,
};

export function night5Job(seed, {world, snapshot = null}) {
  const state = createNight5(world);
  const bothBoys = gatePeople(state);
  const poseAtHearth = pose(hearth, offset(hearth, 1.8, 1.6));
  const approachBridge = pose(bridgeListener, clinkerAt);
  const parleyPose = pose(parleyListener, smokeStops);
  return {id: NIGHT_5_ID, seed, name: 'The Long Cold', startsAtOnce: true,
    chapterWorld: world, chapterSnapshot: snapshot, chapterLifecycle: lifecycle,
    furnaceActor: FURNACE_ID, escortTruck: 'big-bess',
    // NIGHT-5-ROADS: the East Road's three watch lines (see roadWatch in night-5-last.js), each a whole sentence with one job.
    captions: {...ROAD_WATCH_CAPTIONS, ...FURNACE_WORDS_CAPTIONS},
    ...(world.ledger.marks.includes('tunnel-open') && {groundTunnels: mesaTunnelSegments()}),
    mapWays: [{id: 'bridge', name: 'East Road to the Girder Bridge', points: bridgeRoad}],
    steps: [
      talk('hearth', NIGHT_5_HEARTH, 'bell', {sceneLight: hearthLight, chapterStage: stage(atHearth(), poseAtHearth)}),
      talk('bell', {...NIGHT_5_BELL, lines: NIGHT_5_BELL.lines.map((line, index) => index ? line : {...line, cue: 'town.gate.bell'})}, 'walk-to-gate', {sceneLight: hearthLight}),
      reach('walk-to-gate', gateMeeting, 'Go to the gate and see who rang the bell.', 'gate', {sceneLight: gateLight, chapterStage: stage(bothBoys)}),
      talk('gate', night5Gate(state), 'walk-hearth', {camera: gateCut, sceneLight: gateLight}),
      talk('bo', night5Bo(state.ledger.stocks.embers), 'walk-hearth', {camera: gateCut, sceneLight: gateLight}),
      action('boy-runs', 'still', 'walk-hearth', {seconds: 4.5, camera: gateCut, sceneLight: gateLight,
        chapterStage: stage([person('clinkers-boy', boyAtGate, facing(boyAtGate, boyRunPath[0]),
          {action: 'run', path: boyRunPath})])}),
      {id: 'bridge-road', kind: 'night-5-road', then: 'bridge-talk', path: roadMarks, ember: {start: 100}, braziers: [],
        what: 'Carry the ember to Clinker along the East Road.',
        // NIGHT-5-ROADS: Clinker's pot-light is up on the bridge from the first metre, with Clinker beside it, so the road
        // has a goal in sight (the far halo is drawn over the pot while it is a speck).
        pot: potAtBridge, sceneLight: bridgeLight, blanket: {...clinkerSeat.position, yaw: clinkerSeat.yaw}, farLamp: potAtBridge,
        chapterStage: stage([clinker()], null, pose(roadAt(bridgeRoadStart), roadAt(bridgeRoadStart - 12)))},
      talk('bridge-talk', NIGHT_5_CLINKER, 'walk-hearth',
        {camera: bridgeCut, pot: potAtBridge, sceneLight: bridgeLight, blanket: {...clinkerSeat.position, yaw: clinkerSeat.yaw},
          chapterStage: stage([clinker()], approachBridge)}),
      talk('come-inside', NIGHT_5_INSIDE, 'over-the-wall', {chapterStage: stage(hearthWithBoy(), poseAtHearth)}),
      talk('over-the-wall', NIGHT_5_WALL, 'walk-hearth'),
      talk('go-home', NIGHT_5_SENT_HOME, 'boy-runs', {camera: gateCut, sceneLight: gateLight}),
      reach('walk-hearth', hearthApproach, 'Go back to the hearth.', 'one-short'),
      talk('one-short', night5OneShort(state), 'light-hearth', {chapterStage: stage(atHearth(), poseAtHearth),
        branches: {'borrow-dot': 'dot-lends', 'ask-rell': 'rell-answers'}}),
      talk('dot-lends', NIGHT_5_DOT, 'one-short',
        {chapterStage: stage([...atHearth(), person('dot', offset(hearth, -1.7, 1), Math.PI)], poseAtHearth)}),
      talk('rell-answers', NIGHT_5_RELL, 'one-short',
        {chapterStage: stage([...atHearth(), person('rell', offset(hearth, -1.7, 1), Math.PI)], poseAtHearth)}),
      action('light-hearth', 'still', 'furnace-arrives', {seconds: 2, what: 'Tend the hearth.', sceneLight: hearthLight, chapterStage: stage(atHearth(), poseAtHearth)}),
      action('furnace-arrives', 'furnace', 'smoke-walks', {actor: furnace, path: furnace.path,
        what: 'The furnace is coming up the East Road.', sceneLight: parleyLight, chapterStage: stage([], parleyPose)}),
      action('smoke-walks', 'still', 'parley-offer', {seconds: 20, what: 'Old Smoke is walking over alone.', sceneLight: parleyLight,
        chapterStage: stage([smokeWalking], null, null, false)}),
      talk('parley-offer', NIGHT_5_PARLEY_OFFER, 'parley', {camera: parleyCut, sceneLight: parleyLight, branches: {'refuse-parley': 'midnight'},
        chapterStage: stage([smokeSpeaking], null, null, false)}),
      talk('parley', night5Parley(world), 'tower-ladder', {camera: parleyCut, sceneLight: parleyLight}),
      reach('tower-ladder', towerBase, 'Go to the gate tower ladder.', 'climb-tower', {chapterStage: stage([
        person('old-smoke', offset(towerBase.position, 1.8, -1), Math.PI),
      ], pose(offset(towerBase.position, -4, -7), towerBase.position))}),
      action('climb-tower', 'still', 'tower-view', {seconds: 3.2, what: 'Climb the gate tower.'}),
      talk('tower-view', NIGHT_5_PARLEY_OFFER, 'midnight', {camera: towerCut, chapterStage: countFires}),
      talk('tower-tin-town', NIGHT_5_TOWER_TIN_TOWN, 'midnight', {camera: towerCut}),
      action('smoke-at-hearth', 'still', 'midnight', {seconds: 3, sceneLight: hearthLight,
        chapterStage: stage([...atHearth(), person('old-smoke', offset(hearth, -1.8, 1.4), Math.PI,
          {action: 'sit'})], poseAtHearth)}),
      action('midnight', 'still', 'done', {seconds: 1.5, what: 'Midnight.', chapterStage: stage(atHearth(), poseAtHearth)}),
    ],
  };
}
