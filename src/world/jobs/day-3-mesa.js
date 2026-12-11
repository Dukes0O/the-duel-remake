import {answerMesaRadio, MESA_RADIO_ID, mesaExit, mesaMouth, mesaFinisher, mesaRadioAnswers, mesaRescueEffects,
  mesaTrouble} from './day-3-mesa-rule.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {nearestOnLine, pathLength, sampleLine, sliceLine} from '../scablands-ways.js';
import {EAST_ROAD, ROAD_NET, roadPointFrom} from '../scablands-road.js';
import {LAND} from '../scablands-names.js';

const words = (speaker, words, radio = false) => ({speaker, words, ...(radio ? {radio} : {})});
const finishers = {
  dace: [words('dace', "I can hold a lever. I've been watching how you do it the whole time."),
    words('odessa', "He really has been watching, and it's a bit unsettling.")],
  hesp: [words('rell', 'Hesp will do it. She raked salt in straight lines for twenty years, and digging through a hill is just slower raking.')],
  player: [words('odessa', "Then it's just you and me, and the cut will take two of your days instead of one.")],
};
const talk = (id, lines, then, extra) => ({id, kind: 'talk', scene: {lines}, then, ...extra});

export function mesaSteps(ledger) {
  const {x, z} = mesaMouth, foot = {x: x - 14, z: z + 11, heading: Math.atan2(14, -11)};
  foot.y = scablandsSurfaceHeightAt(foot.x, foot.z);
  const who = mesaFinisher(ledger);
  const speaker = who === 'hesp' ? 'rell' : who;
  const atGround = (x, z) => ({x, z, y: scablandsSurfaceHeightAt(x, z)});
  const people = [{id: 'odessa', position: atGround(foot.x + 2.2, foot.z)}];
  if (speaker !== 'player') people.push({id: speaker, position: atGround(foot.x, foot.z - 2)});
  const site = {chapterStage: {positions: people, light: 'day', footStart: foot, resetActors: true}, showMesa: true};
  return [
    talk('mesa-arrive', [words('odessa', 'You cut the first forty metres yourself, and whoever has been watching you work will learn the rest from that. Nobody learns a machine from being told about it.')],
      'mesa-bore', site),
    {id: 'mesa-bore', kind: 'mesa-bore', then: 'mesa-finisher', stationary: true, showMesa: true,
      chapterStage: {...site.chapterStage, footStart: null, carStart: foot},
      // The road line names the player's own keys for these (mesaCutWords in src/world/world-hud.js); this fallback shows only when those names cannot be read, so it names no key.
      what: 'Raise the thrust lever to cut, lower it to clear a stall, and follow the survey with the slope controls.'},
    talk('mesa-finisher', finishers[who], 'mesa-dusk', site),
    talk('mesa-dusk', [], 'done'),
  ];
}

export function mesaDusk(embers) {
  const count = ['no embers', 'one ember'][embers] ?? embers + ' embers';
  return {lines: [words('auntie-solder', `We have ${count} left and a hole in a hill. I hope it turns out to be a very good hole.`)]};
}

export function mesaRadioScene(ledger, who) {
  const copy = {'go-now': "Hold on. I'm coming to the tunnel now.", 'send-friends': "Stay where you are. I'll send the Walkers to you by the footpaths.",
    'cut-out': 'Start the machine again, and cut your way out through the far side.'};
  return {lines: [words(who, "There are grey men at the mouth of the tunnel. I've shut the machine down, and I'm sitting in the dark with a spanner. There's no hurry. Well, there's some hurry.", true)],
    choices: mesaRadioAnswers(ledger).map(id => ({id, words: copy[id]}))};
}

export function stepMesaRadio(previous, {world, view, seconds}) {
  const {ledger} = world;
  if (view.featureFlags?.enabled('story-day-3') !== true || ledger.night !== 4) return null;
  if (previous?.talk) {
    const picked = view.jobEvents?.find(event => event.type === 'talkChoice' && event.scene === MESA_RADIO_ID);
    if (picked) {
      const answer = answerMesaRadio(ledger, picked.id);
      return {state: {report: answer?.effects.some(effect => effect.id === 'mesa-apprentice-and-machine-taken')},
        choices: answer ? [{id: MESA_RADIO_ID + '/' + picked.id, effects: answer.effects}] : []};
    }
    if (view.jobEvents?.some(event => ['openTalkClosed', 'openTalkSkipped'].includes(event.type) && event.scene === MESA_RADIO_ID))
      return {state: {retryAt: seconds + 20}};
    return {state: previous};
  }
  if (previous?.report) return {state: {}, requests: [{type: 'talk', id: 'day-4/mesa-taken', speaker: 'auntie-solder',
    scene: {lines: [words('auntie-solder', "The Ash Men have our apprentice and Mabel. We'll have to go and get them.", true)]},
    radio: true, asked: []}]};
  const rescue = mesaRescueEffects(ledger);
  if (rescue.length) {
    const here = view.onFoot ? view.fighter?.position : view.carPosition;
    if (here && Math.hypot(here.x - mesaMouth.x, here.z - mesaMouth.z) < 25)
      return {state: {}, choices: [{id: 'day-4/mesa-reached', effects: rescue}]};
    return {state: {}, requests: [{type: 'marker', place: {id: 'mesa-rescue', name: 'The mesa', position: mesaMouth, radius: 10}}]};
  }
  const who = !view.missionActive && seconds >= Math.max(70, previous?.retryAt ?? 0) ? mesaTrouble(ledger) : null;
  if (!who) return null;
  return {state: {talk: true}, requests: [{type: 'talk', id: MESA_RADIO_ID, speaker: who,
    scene: mesaRadioScene(ledger, who), radio: true, asked: []}]};
}

export function mesaGasPath(start, destination) {
  const crossing = mesaCrossingPlaces();
  const burnRoad = ROAD_NET.road('burn-road').points;
  const west = {x: -350, z: 560};
  const fromBurn = nearestOnLine(burnRoad, west.x, west.z).along;
  const bridge = LAND.at('girder-bridge');
  const bridgeApproach = roadPointFrom(EAST_ROAD, bridge.x, bridge.z, -215);
  const fromEast = nearestOnLine(EAST_ROAD.points, bridgeApproach.x, bridgeApproach.z).along;
  const across = roadPointFrom(EAST_ROAD, bridge.x, bridge.z, 375);
  const toEast = nearestOnLine(EAST_ROAD.points, across.x, across.z).along;
  const approach = sampleLine([start.position, ...sliceLine(burnRoad, pathLength(burnRoad), fromBurn),
    west, {x: 540, z: 550}, {x: 1450, z: 30}, {x: 1950, z: 80}, crossing[0].position], 32);
  const exit = sampleLine([crossing.at(-1).position, {x: 2700, z: -20}, {x: 2870, z: 90}, {x: 3000, z: 290},
    ...sliceLine(EAST_ROAD.points, fromEast, toEast), {x: 4560, z: 170}, {x: 5660, z: 225},
    {x: 5975, z: 112}, {x: 5975, z: 62}, destination.position], 32);
  const place = (point, id) => ({id, position: {...point, y: 0}, radius: 8});
  return [start, ...approach.slice(1, -1).map((point, index) => place(point, 'mesa-in/' + index)),
    ...crossing, ...exit.slice(1, -1).map((point, index) => place(point, 'mesa-out/' + index)), destination];
}

export function mesaCrossingPlaces() {
  const {x, z, heading} = mesaMouth;
  const offset = (at, m) => ({x: at.x + Math.sin(heading) * m, z: at.z + Math.cos(heading) * m});
  return [['mesa-approach', offset({x, z}, -25)], ['mesa-mouth', {x, z}], ['mesa-exit', mesaExit],
    ['mesa-clear', offset(mesaExit, 25)]].map(([id, position]) => ({id, position: {...position, y: 0}, radius: 2}));
}
