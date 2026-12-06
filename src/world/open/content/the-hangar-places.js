import {HANGAR_POSITION} from './finds-sites.js';
import story from '../../../story/threads/content/the-hangar.js';
import {LAND} from '../../scablands-names.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {roadPointFrom, ROAD_NET} from '../../scablands-road.js';
import {BUS_RING_SPOTS} from './site-look-data.js';
import {ROAD_REQUEST} from '../encounter-rule.js';

export const HANGAR_ID = story.id;
export const HANGAR_SITE = 'hangar';

const at = (x, z) => LAND.at(HANGAR_POSITION[0], HANGAR_POSITION[1] + x, HANGAR_POSITION[2] + z);
const boneyard = LAND.at('boneyard');
const culvert = roadPointFrom(ROAD_NET.road('boneyard-road'), boneyard.x, boneyard.z, -430);
const ditch = LAND.at('boneyard', culvert.x - boneyard.x, culvert.z - boneyard.z + 8);
const close = (x, z) => LAND.at('boneyard', ditch.x - boneyard.x + x, ditch.z - boneyard.z + z);

export const HANGAR_PLACES = Object.freeze({
  roof: at(0, 0), 'east-lamp': at(9, -4), 'east-bay': at(9, -2), 'west-bay': at(-8, 2),
  'kit-post': at(12, -4), 'car-stop': at(12, -25), approach: at(12, -95), road: LAND.at('boneyard', -120, 20),
  'left-door': at(4, -10), 'right-door': at(14, -10), 'rider-first': at(-46, -14),
  'rider-second': at(-56, -24), 'rider-third': at(-60, -34),
  'spill-culvert': ditch, 'spill-watch-ridge': close(-85, 30), 'spill-watch-crossing': close(-56, -18),
  'spill-watch-culvert': close(-23, 15),
});
export const HANGAR_YARD = LAND.at('tin-town', -36, 55);

// The Hangar's own site names, which the whole land can resolve once story choices are on.
export function hangarPlace(place) {
  if (place === HANGAR_SITE) return HANGAR_PLACES.roof;
  return Array.isArray(place) && place[0] === HANGAR_SITE ? HANGAR_PLACES[place[1]] ?? null : null;
}

// Names the Hangar shares with the rest of the land resolve to its own spots only inside its own step.
export function hangarStepPlace(place, view, position) {
  if (place === 'gasket') {
    const actual = view.people?.find(person => person.id === 'gasket')?.position;
    const ring = position('bus-ring');
    return actual ?? (ring && {x: ring.x + BUS_RING_SPOTS.gasket.x, z: ring.z + BUS_RING_SPOTS.gasket.z});
  }
  if (Array.isArray(place) && place[0] === 'tin-town' && place[1] === 'yard') return HANGAR_YARD;
  return hangarPlace(place);
}

const resident = (id, where, task) => {
  const p = HANGAR_PLACES[where];
  const post = {kind: 'post', at: ['boneyard', p.x - boneyard.x, p.z - boneyard.z], task};
  return {id, figure: id, home: HANGAR_SITE, routine: {day: post, dusk: post, dark: post}};
};

export const HANGAR_PEOPLE = [
  resident('maud-bolt', 'east-bay', 'stand'),
  resident('kit-bolt', 'kit-post', 'stand'),
];
export function hangarPeople(world, position) {
  const record = world.open.threads[HANGAR_ID];
  const ring = position('bus-ring');
  if (!record || record.beat === 'lamp' || record.end === 'missed') return [];
  const has = id => world.ledger.marks.includes(HANGAR_ID + '/' + id);
  if (has('bought-them-out') && !['loading', 'haul'].includes(record.beat) && ring) {
    return HANGAR_PEOPLE.map((row, index) => {
      const origin = LAND.at('ridge');
      const post = {kind: 'post', at: ['ridge', ring.x - origin.x + 15 + index * 3, ring.z - origin.z - 3], task: 'sit'};
      return {...row, home: 'bus-ring', routine: {day: post, dusk: post, dark: post}};
    });
  }
  if (has('tinkers-moved-in')) {
    const post = resident('gasket', 'west-bay', 'stand');
    return [...HANGAR_PEOPLE, {...post, figure: 'walker-6'}];
  }
  return HANGAR_PEOPLE;
}

const HANGAR_THREAD = {
  onFoot: ['east-bay', 'auntie', 'gasket', 'loading', 'later-load', 'spill-pickup'],
  laterAt: {'bus-room': 'bus-ring', 'bench-work': [HANGAR_SITE, 'west-bay'], 'engines-stayed': [HANGAR_SITE, 'east-bay']},
  talkAt: {
    'east-bay': {by: 'maud-bolt', at: [HANGAR_SITE, 'east-bay']},
    loading: {by: 'kit-bolt', at: [HANGAR_SITE, 'kit-post']},
    'later-load': {by: 'maud-bolt', at: [HANGAR_SITE, 'east-bay']},
    'spill-pickup': {by: 'you', at: [HANGAR_SITE, 'spill-culvert']},
  },
  mission: (mission, beat) => mission.kind === 'drive'
    ? {...mission, rule: {...mission.rule, moments: beat.notes.routeStops}} : mission,
  missionEnd(mission, outcome) {
    if (mission.kind !== 'drive' || outcome !== 'spilled') return [];
    return [{type: ROAD_REQUEST, action: 'recover-car', at: HANGAR_YARD}];
  },
};

export const HANGAR_SOLIDS = [
  ['west-wall', -15, 0, .4, 11, 4], ['east-wall', 15, 0, .4, 11, 4], ['rear-wall', 0, 11, 15, .4, 4],
  ['engines', 0, 5, 10, 1.75, 1.45],
].map(([id, x, z, halfX, halfZ, height]) => {
  const p = at(x, z);
  return {...p, id: HANGAR_ID + '/' + id, kind: 'prop', shape: 'box', heading: 0,
    base: scablandsSurfaceHeightAt(p.x, p.z), halfX, halfZ, height};
});

// Every drive and chase of the Hangar is made with engines on the truck, so the load is drawn on the car only while
// one of them is running. Before the mission starts and after it ends the car is empty.
const LOADED_MISSIONS = new Set(Object.values(story.beats).map(beat => beat.mission)
  .filter(mission => mission?.by === 'car').map(mission => mission.id));
const CARGO_BEHIND = 1.35;

function hangarFrame(record, {world, view}, previous, activeMission) {
  const stocked = record && record.end !== 'missed'
    ? (world.ledger.marks.includes(HANGAR_ID + '/bought-them-out') ? 'empty' : 'stocked') : null;
  const requests = stocked === (previous.solids ?? null) ? [] : [{type: 'solids', id: HANGAR_ID,
    solids: stocked === 'stocked' ? HANGAR_SOLIDS : stocked ? HANGAR_SOLIDS.slice(0, 3) : []}];
  const car = record && LOADED_MISSIONS.has(activeMission) ? view.carPosition : null;
  const heading = car ? view.carHeading ?? car.heading ?? 0 : 0;
  const cargo = car && {...car, x: car.x - Math.sin(heading) * CARGO_BEHIND,
    z: car.z - Math.cos(heading) * CARGO_BEHIND, heading};
  return {state: {solids: stocked, ...(cargo ? {cargo} : {})}, requests};
}

// The Hangar's row in the finds list (`finds-threads.js`).
export const HANGAR_FIND = Object.freeze({
  story, place: hangarPlace, stepPlace: hangarStepPlace, people: hangarPeople, frame: hangarFrame,
  // The lamp is the sign and is seen only after dark, so the director weighs the Hangar only then.
  allowsStart: ({view}) => view.partOfDay === 'dark',
  ...HANGAR_THREAD,
});
