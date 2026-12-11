import {IRON_LINE, IRON_LOOP_ARCS, IRON_RAIL_GATE_SPUR} from '../../iron-line.js';
import {MULE_HALT, MULE_PLACES, muleLine} from './home-mule.js';
import {LAND} from '../../scablands-names.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {FILTER_PLACES} from './home-filter.js';
import {IRON_NOTES} from '../../../story/iron-lines.js';

const place = (id, p) => ({id, position: {...p, y: scablandsSurfaceHeightAt(p.x, p.z)}, radius: 7});
const rail = id => IRON_LINE.find(p => p.id === id);
const haltIndex = IRON_LINE.findIndex(p => p.id === 'rail-halt');
const loopIndex = IRON_LINE.findIndex(p => p.id === 'rail-loop-west');
const bridgeIndex = IRON_LINE.findIndex(p => p.id === 'rail-bridge');
export const MULE_TWO_PLACES = Object.freeze({bridge: place('mule-lookout', rail('rail-bridge').position),
  forge: place('mule-forge', LAND.at('tin-town', 25, 10)),
  plate: MULE_PLACES.rods, boneyard: place('mule-tanks', LAND.at('boneyard', 10, 10)),
  imre: place('mule-imre', FILTER_PLACES.shore),
  teach: place('mule-teach', {...MULE_HALT.position, x: MULE_HALT.position.x + 10}),
  deck: place('mule-deck-run', {...MULE_HALT.position, x: MULE_HALT.position.x - 10})});
export const MULE_CHASE_PATH = IRON_LINE.slice(haltIndex, bridgeIndex + 1);
export const MULE_BOARD_PATH = IRON_LINE.slice(bridgeIndex);
const outward = [...IRON_LINE.slice(haltIndex, loopIndex), ...IRON_LOOP_ARCS.south];
const gateward = [...IRON_LOOP_ARCS.north.toReversed(), ...IRON_LINE.slice(4, loopIndex).toReversed(), ...IRON_RAIL_GATE_SPUR];
const homeward = [...IRON_RAIL_GATE_SPUR.toReversed(), ...IRON_LINE.slice(haltIndex, 4).toReversed()];
const drive = (path, full = false, fields = {}) => ({kind: 'drivetrain', path, massTonnes: full ? 180 : 100,
  tractiveKn: 80, brakeKn: 100, maxSpeed: full ? 18 : 26, ...fields});
export const muleChaseJob = extra => ({id: 'iron-before-the-bridge', name: 'Before the Bridge', steps: [{kind: 'chase',
  targetId: 'iron-mule', path: MULE_CHASE_PATH, targetSpeed: 15, leashDistance: 220, contactRadius: 12,
  actor: {id: 'iron-mule', model: 'iron-mule', path: MULE_CHASE_PATH, speed: 15, health: 9999},
  extraGuards: extra, lentCrew: 'jax', leashLineId: 'story.iron.3.far',
  sayNear: [{place: rail('rail-loop-west'), lineId: 'story.iron.3.imre'}]}]});
export const muleBoardJob = extra => ({id: 'iron-the-coupling', name: 'The Coupling', steps: [{kind: 'board',
  path: MULE_BOARD_PATH, speed: 8, lentCrew: 'jax', boardUnderKmh: 90,
  roofWalk: ['tank-wagon-2', 'tank-wagon-1'], plantSeconds: 1, roofGuards: 1 + extra, easyRoofGuards: extra,
  clearDistance: 15, roofLineId: 'story.iron.4.nell', walkLineId: 'story.iron.4.walk', guardLineId: 'story.iron.4.guard',
  fallLineId: 'story.iron.4.fall', plantedLineId: 'story.iron.4.planted'}]});
export const muleDefendJob = extra => ({id: 'iron-the-yellow-line', name: 'The Yellow Line', steps: [{kind: 'defend',
  place: MULE_HALT, placeId: 'rail-halt-boiler', health: 120, extraGuards: extra,
  waves: [2, 2, 3].map(count => ({count: count + extra})), easyWaves: [1, 2, 2].map(count => ({count: count + extra})),
  restartLineId: 'story.iron.5.restart'}]});
export const MULE_ON_TIME = Object.freeze({id: 'iron-on-time', name: 'On Time', steps: [
  drive(outward, false, {sayAt: [{progress: .05, lineId: 'story.iron.6.loop'}, {progress: .9, lineId: 'story.iron.6.imre'}]}),
  drive(gateward, false, {gate: {place: IRON_RAIL_GATE_SPUR[1], speed: 20, easySpeed: 14,
    tooSlowLineId: 'story.iron.6.slow', throughLineId: 'story.iron.6.through'},
    crushOnTrack: [{id: 'clean-pickup-1', progress: .55}, {id: 'clean-pickup-2', progress: .7}],
    sayAt: [{progress: .02, lineId: 'story.iron.6.flat'}, {progress: .48, lineId: 'story.iron.6.trucks'}, {progress: .52, lineId: 'story.iron.6.keepgoing'}]}),
  drive(homeward, true, {stopAtEnd: true, brakeBoardMetres: 320,
    sayAt: [{progress: .01, lineId: 'story.iron.6.home'}]}),
]});
export const muleMilkJob = destination => ({id: 'iron-milk-run', name: 'The Milk Run', steps: [
  drive(destination === 'deck-town' ? outward : IRON_LINE.slice(haltIndex), true,
    {stopAtEnd: true, brakeBoardMetres: 320})]});

// Only Home Ground's adaptation is changed. Older chapter scripts keep their registered lines.
export function muleTwoLine(id) {
  if (id === 'story.iron.6.letter') return IRON_NOTES[id].text;
  if (id === 'story.iron.b3.nell') return "A coupling that thick needs a proper charge. Bring twenty kilograms of steel to Tin Town's forge. I will have it ready next sitting. Don't ask me how it works. Ask me how it goes bang.";
  if (id === 'story.iron.b4.boiler') return "Her boiler's split and her tubes are solid with scale. It needs two people, two tonnes of plate and two real days. I won't rush it. A boiler mended quickly kills people.";
  if (id === 'story.iron.b5.wagons') return 'A cab with no wagons is only a very loud shed. Bring two old fuel tanks on two flat wagons from the Boneyard, forty thousand litres each. They weigh six tonnes. Rook and Wren need two real days. Stop asking.';
  if (id === 'story.iron.b5.ready') return "That's the lot. She's tested to full pressure and she held. We have steam up. Here is your train, driver.";
  if (id === 'story.iron.6.aboard') return 'I have never once said this to anyone at this halt. All aboard.';
  if (id === 'story.iron.6.won') return 'It is two fifteen, and she is on time. I have kept a timetable for trains that do not exist. Tuesday, sit up. We have a railway.';
  if (id === 'story.iron.milk.start') return "Today's working leaves the Halt on the single line. Here is the token. Mind your speed past Deck Town. They will not report it, but I will.";
  return muleLine(id);
}

export function muleTwoVisitLines(before, after) {
  const lines = [], add = (speaker, id) => lines.push({speaker, words: muleTwoLine(id)});
  if (!before.mule.charge.ready && after.mule.charge.ready) add('nell', 'story.iron.b3.ready');
  if (after.mule.owned !== null && before.mule.kiosks === 0 && after.mule.kiosks > 0) {
    add('odessa', 'story.iron.6.freight'); add('bo', 'story.iron.6.bo'); add('mrs-vane', 'story.iron.6.letter');
    if (after.mule.pell) add('mr-pell', 'story.iron.6.pell');
  }
  return lines;
}
