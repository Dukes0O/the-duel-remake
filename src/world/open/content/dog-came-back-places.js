// The dog that came back (OPEN-T-FINDS part 2): its places, its people, the dog's own pose and its mission rows.
// Its row in the finds list (`finds-threads.js`) is DOG_FIND.
import story from '../../../story/threads/content/dog-came-back.js';
import {LAND} from '../../scablands-names.js';
import {tinTownGateFor} from '../../tin-town-gate.js';
import {ROAD_REQUEST} from '../encounter-rule.js';
import {POCKET_ID, POCKET_POSITIONS, pocketWrecks, RADIO_ID} from './radio-hill-voice-places.js';
import {SPOKE_CART_SPOTS} from './finds-sites.js';
import {forgePosts} from './people-forge.js';
import {nameOf} from '../register.js';

export const DOG_ID = story.id;
export const CART_SITE = 'spoke-cart';
const TOWN = LAND.place('tin-town');
const GATE = tinTownGateFor(LAND).gate;
const gap = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

// The storyline's own spots in the Pocket, in metres from the Pocket's centre, as the Radio Hill spots are. The
// wrecks stand three high in a horseshoe whose mouth opens to the south (+z), 29 m from the centre.
export const DOG_POCKET_SPOTS = Object.freeze({
  rim: [-26, 84], 'car-turn': [0, 64], 'wheel-gap': [10, 13], 'wreck-gap': [-9, 13],
  'watch-car': [26, 76], 'first-buggy': [-36, 50], 'second-buggy': [36, 50], spur: [-320, 260],
  vera: [5, 24], ned: [9, 20], 'dog-stack': [3.5, 26], 'dog-track': [-25, 22],
  'vera-gap': [10, 11], 'ned-gap': [11.5, 14], 'dog-gap': [8, 12.5],
});
// Where the family and the dog spend their night at the Tin Town gate: outside it (the gate's +z is the way out of
// town), beside the east post and 7 to 10 m from the road through it, where a car arriving from the south sees them
// to the right of the gate while Vera speaks, clear of the map in the screen's lower left (DOG-FINDS-POLISH). The dog
// left at the gate alone sleeps on Moss's sacks inside it.
export const GATE_SPOTS = Object.freeze({vera: {x: GATE.x + 7.5, z: GATE.z + 3}, ned: {x: GATE.x + 9.5, z: GATE.z + 2.2},
  dog: {x: GATE.x + 7, z: GATE.z + 4.8}, sack: {x: GATE.x + 6, z: GATE.z - 4}});

// The cart's spots belong to the place the Pocket stands in this land.
export function cartSpotsFor(pocket) {
  const index = POCKET_POSITIONS.findIndex(at => {
    const point = LAND.at(...at);
    return point.x === pocket?.x && point.z === pocket?.z;
  });
  return SPOKE_CART_SPOTS[index] ?? null;
}

function pocketSpot(pocket, spot) {
  if (!pocket || !Object.hasOwn(DOG_POCKET_SPOTS, spot)) return null;
  const [x, z] = DOG_POCKET_SPOTS[spot];
  return {x: pocket.x + x, z: pocket.z + z};
}

// The storyline's names: the burnt cart and its two turns, and the spots in the Pocket that the Radio Hill storyline
// does not already name. The road home from the Pocket starts where the cart stands, beside the nearest road.
export function dogPlace(place, position) {
  if (place === CART_SITE) return cartSpotsFor(position(POCKET_ID))?.roadside ?? null;
  if (!Array.isArray(place)) return null;
  const [site, spot] = place;
  if (site === CART_SITE) {
    const point = cartSpotsFor(position(POCKET_ID))?.[spot];
    return point && typeof point === 'object' ? point : null;
  }
  if (site !== POCKET_ID) return null;
  if (spot === 'road-home') return cartSpotsFor(position(POCKET_ID))?.roadside ?? null;
  return pocketSpot(position(POCKET_ID), spot);
}

const post = (id, point, task, home) => {
  const plan = {kind: 'post', at: ['tin-town', point.x - TOWN.x, point.z - TOWN.z], task};
  return {id, figure: id, home, routine: {day: plan, dusk: plan, dark: plan}};
};
// The night the family came home, which they spend at the gate before walking on at daylight.
const homeNight = world => world.open.journal.findLast(row => row.type === 'thread' && row.key === DOG_ID &&
  row.after?.end === 'family-safe')?.night;
export const familyAtGate = world => world.open.threads[DOG_ID]?.end === 'family-safe' &&
  homeNight(world) === world.ledger.night;

// Vera and Ned are at the wheel stack from the day the dog is met until somebody takes them home. They wait at the gap
// beside the last stack once their toll is paid, or after dark when a night pickup is promised, and they are out of
// sight while they ride in a car or in Bess.
export function dogPeople(world, position, view = {}) {
  const record = world.open.threads[DOG_ID];
  if (!record) return [];
  if (record.end === 'family-safe') return familyAtGate(world)
    ? [post('vera-spoke', GATE_SPOTS.vera, 'stand', 'tin-town'), post('ned-spoke', GATE_SPOTS.ned, 'sit', 'tin-town')] : [];
  if (record.beat === 'homecoming') return [];
  const mission = view.threadMission?.thread === DOG_ID ? view.threadMission : null;
  if (mission?.mission.kind === 'rescue' && mission.state.phase !== 'pickup') return [];
  if (mission?.mission.kind === 'party-rescue' && mission.state.phase === 'escort') return [];
  const pocket = position(POCKET_ID);
  if (!pocket) return [];
  const waiting = record.beat === 'walk-out' || record.beat === 'night-pickup' && view.partOfDay === 'dark';
  const at = spot => pocketSpot(pocket, spot);
  return [post('vera-spoke', at(waiting ? 'vera-gap' : 'vera'), waiting ? 'stand' : 'work', POCKET_ID),
    post('ned-spoke', at(waiting ? 'ned-gap' : 'ned'), waiting ? 'stand' : 'work', POCKET_ID)];
}

// The family as the people table checks them, at the wheel stack of the Pocket's first place.
const FIRST_POCKET = LAND.at(...POCKET_POSITIONS[0]);
export const DOG_PEOPLE = Object.freeze(['vera', 'ned'].map(spot =>
  post(spot + '-spoke', pocketSpot(FIRST_POCKET, spot), 'work', POCKET_ID)));

const ON_THE_TRACK = new Set(['night-pickup', 'party-talk', 'party', 'party-with-rell']);
const BY_VERA = new Set(['walk-down', 'pocket', 'pocket-wait', 'parrots-release']);
// She runs 14 m ahead of the car and 6 m to the side of its line, as fast as a lean dog can, so a car going at the
// 55 km/h of the hand drive keeps her in front of it (DOG-FINDS-POLISH).
const DOG_TRACK_OFFSET = 6;
const DOG_LEAD = 14;
const DOG_WAITS_BEYOND = 70;
const DOG_SPEED = 20;

// Where the dog is, as plain data for the look: {x, z, yaw, moving}, or null when she is out of sight (riding in a
// car or in Bess, or gone). She keeps clear of every moving car: beside the door only while the
// car is near the cart, on her own track beside the line to the rim, and away from the wrecks' mouth while anybody
// drives or fights there.
export const dogPose = (record, world, view, previous, dt, pocket) =>
  !record || record.end === 'missed' ? null : poseAt(record, world, view, previous, dt, pocket);

function poseAt(record, world, view, previous, dt, pocket) {
  const spots = cartSpotsFor(pocket);
  const sit = (at, toward) => at && {x: at.x, z: at.z, yaw: toward ? facing(at, toward) : 0, moving: false};
  if (record.end === 'gate-dog') return sit(GATE_SPOTS.sack, GATE);
  if (record.end === 'family-safe') return familyAtGate(world) ? sit(GATE_SPOTS.dog, GATE_SPOTS.vera) : null;
  if (record.end || record.beat === 'keep' || record.beat === 'homecoming') return null;
  const car = !view.onFoot ? view.carPosition : null;
  if (record.beat === 'cart') {
    if (!spots) return null;
    if (car && gap(car, spots.roadside) <= 60) {
      const heading = view.carHeading ?? car.heading ?? 0;
      return {x: car.x + Math.cos(heading) * 2.6, z: car.z - Math.sin(heading) * 2.6, yaw: heading,
        moving: Math.abs(view.carSpeedMph ?? 0) > 1};
    }
    return sit(spots.roadside, spots['wreck-turn']);
  }
  if (record.beat === 'follow') {
    const from = spots?.['wreck-turn'], rim = pocketSpot(pocket, 'rim');
    if (!from || !rim) return null;
    const length = gap(from, rim), along = {x: (rim.x - from.x) / length, z: (rim.z - from.z) / length};
    const side = {x: along.z * DOG_TRACK_OFFSET, z: -along.x * DOG_TRACK_OFFSET};
    const onTrack = metres => ({x: from.x + along.x * metres + side.x, z: from.z + along.z * metres + side.z});
    const here = previous ?? onTrack(0);
    const carAlong = car ? (car.x - from.x) * along.x + (car.z - from.z) * along.z : 0;
    const goal = onTrack(Math.max(0, Math.min(length, carAlong + DOG_LEAD)));
    const left = gap(here, goal);
    if (!car || gap(car, here) > DOG_WAITS_BEYOND || left < .5) return {...sit(here, car ?? rim), x: here.x, z: here.z};
    const step = Math.min(left, DOG_SPEED * dt);
    return {x: here.x + (goal.x - here.x) * step / left, z: here.z + (goal.z - here.z) * step / left,
      yaw: facing(here, goal), moving: step > 0};
  }
  if (record.beat === 'walk-out') {
    const mission = view.threadMission?.thread === DOG_ID ? view.threadMission : null;
    return mission && mission.state.phase !== 'pickup' ? null : sit(pocketSpot(pocket, 'dog-gap'), pocketSpot(pocket, 'vera-gap'));
  }
  if (BY_VERA.has(record.beat)) return sit(pocketSpot(pocket, 'dog-stack'), pocketSpot(pocket, 'vera'));
  if (ON_THE_TRACK.has(record.beat)) return sit(pocketSpot(pocket, 'dog-track'), pocketSpot(pocket, 'wheel-gap'));
  return null;
}

// What the storyline keeps in the land from frame to frame: the dog, and the Pocket's wrecks from the moment she leads
// the player there, before the Pocket is found and the Radio Hill rows put them up.
const LEADS_TO_POCKET = new Set(['follow', 'walk-down']);
function dogFrame(record, {world, view, seconds = 0}, previous, _activeMission, position) {
  const pocketAt = position(POCKET_ID);
  const theirs = world.open.found.includes(POCKET_ID) || !!world.open.threads[RADIO_ID];
  const leading = !!record && !record.end && LEADS_TO_POCKET.has(record.beat);
  const ours = leading && !theirs;
  const requests = ours !== !!previous.pocket && !theirs
    ? [{type: 'solids', id: POCKET_ID, solids: ours ? pocketWrecks(pocketAt) : []}] : [];
  const dt = Math.max(0, Math.min(.25, seconds - (previous.seconds ?? seconds)));
  const dog = dogPose(record, world, view, previous.dog ?? null, dt, pocketAt);
  return {state: {seconds, pocket: ours, shown: leading || theirs, ...(dog ? {dog} : {})}, requests};
}

// The night watch comes out after the unpaid pickup, as Parrot warned, and chases the car on the road home. After a
// paid walk-out, Vera says the family is aboard.
const NIGHT_RESCUE = DOG_ID + '/night-rescue';
const WALK_OUT = DOG_ID + '/walk-out';
const WATCH = ['first-buggy', 'second-buggy'];
function missionRequests(mission, context, place) {
  const aboard = context.previousEvents?.some(event => event.type === 'threadMissionMoment' && event.id === mission.id &&
    event.moment === 'aboard');
  if (mission.id === WALK_OUT) return aboard ? (mission.lines ?? []).filter(row => row.moment === 'aboard').map((row, index) =>
    ({type: 'say', lineId: mission.id + '/aboard/' + index, group: DOG_ID,
      text: (nameOf(row.speaker) ?? row.speaker) + ': ' + row.words})) : [];
  if (mission.id !== NIGHT_RESCUE) return [];
  const car = context.view?.carPosition;
  if (!aboard || !car) return [];
  return [{type: 'riders', id: mission.id, group: 'road-rats', fightToEnd: true,
    vehicles: WATCH.map(spot => place([POCKET_ID, spot])).filter(Boolean).map(start =>
      ({start: {...start, heading: facing(start, car)}, home: start}))}];
}
function missionEnd(mission) {
  return mission.id === NIGHT_RESCUE ? [{type: ROAD_REQUEST, action: 'clear', id: mission.id}] : [];
}

// The sign is a dog running beside the car at the burnt cart, so it is seen from the car, not on foot.
function witness(entry, view) {
  const car = !view.onFoot ? view.carPosition ?? view.player?.position ?? view.player : null;
  return {seconds: 0, witnessed: !!car && !!entry.at && gap(car, entry.at) <= (entry.sign.seenWithin ?? 25)};
}

const DOG_THREAD = {
  onFoot: ['pocket', 'parrots-release', 'party-talk'],
  talkAt: {
    pocket: 'parrot',
    'parrots-release': 'parrot',
    'party-talk': 'moss',
  },
  laterAt: {'paid-our-toll': ['tin-town', 'gate'], 'heard-you-stop': ['tin-town', 'gate']},
  // While the family waits on Parrot's release, the dusk scene needs Parrot at her own post in the Pocket.
  waitsAtPost(world) {
    const record = world.open.threads[DOG_ID];
    return record && !record.end && record.beat === 'parrots-release' ? ['parrot'] : [];
  },
  // Vera speaks her later lines at the gate only on the night the family spends there.
  hereOnly: ['vera-spoke', 'ned-spoke'],
  missionRequests,
  missionEnd,
  witness,
};

// Moss is met where he works, beside Bess in her shed by the gate.
function dogStepPlace(place, view) {
  if (place !== 'moss') return null;
  return view.people?.find(person => person.id === 'moss')?.position ?? MOSS_AT_WORK;
}
const MOSS_AT_WORK = forgePosts('day', () => 0).find(row => row.id === 'moss').position;

export const DOG_FIND = Object.freeze({
  story, place: dogPlace, stepPlace: dogStepPlace, people: dogPeople, frame: dogFrame,
  // The dog runs beside a car, so the director weighs her only while the player drives into a new part of the land,
  // never at the banked hearth or on foot in Tin Town at dawn.
  allowsStart: ({view, bankedHearth}) => !bankedHearth && !view.onFoot,
  ...DOG_THREAD,
});
