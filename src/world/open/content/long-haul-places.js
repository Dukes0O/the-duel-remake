// The long haul in the open land (OPEN-T-ROAD part 1). The written scenes are in docs/story/threads/long-haul.md.
// Every way runs from the Bus Ring to Tin Town on the land as it is: the short way is the Ridge Road itself, the
// Crow's Step way climbs over the Ridge and comes down its east side, and the Whites way crosses the flat salt west of
// the road in the dark. All three meet at the Ridge Road's bend (`meet`), and the haul goes on down the road to the
// axle bend and the town. Every point is worked out from the Ridge, the Ridge Road or a site, so it moves with them.
import story from '../../../story/threads/content/long-haul.js';
import {LAND} from '../../scablands-names.js';
import {ROAD_NET, roadPointFrom} from '../../scablands-road.js';
import {NIGHT_2_SITES} from '../../jobs/night-2-sites.js';
import {siteSpot} from '../site-rule.js';
import {DARK_START} from '../day-rule.js';

export const HAUL_ID = story.id;
const haul = spot => [HAUL_ID, spot];
const road = ROAD_NET.road('ridge-road');
const top = road.points[0];
const along = metres => roadPointFrom(road, top.x, top.z, metres);
const R = (dx, dz) => LAND.at('ridge', dx, dz);
const headingOf = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// A point beside the road at `metres` along it: `side` metres to the right of the way to Tin Town, `ahead` further on.
function beside(metres, side, ahead = 0) {
  const at = along(metres + ahead), next = along(metres + ahead + 5), heading = headingOf(at, next);
  return {x: at.x - Math.cos(heading) * side, z: at.z + Math.sin(heading) * side, heading};
}

const MEET = 1700, AXLE = 2550;
const meet = along(MEET), axleBend = along(AXLE), roadEnd = road.points.at(-1);
const store = NIGHT_2_SITES.storeApproach.position ?? NIGHT_2_SITES.storeApproach;
const board = LAND.at('tin-town', -12, 18);
const ringStop = seed => siteSpot('bus-ring', seed, 'car-stop');
const toward = (from, to, metres) => {
  const span = Math.hypot(to.x - from.x, to.z - from.z);
  return {x: from.x + (to.x - from.x) * metres / span, z: from.z + (to.z - from.z) * metres / span};
};

// The first leg of each way, from the Ring to the bend where the three meet.
const FIRST_LEGS = {
  'haul-mall-first': [top, along(500), along(1000), along(1400), meet],
  'haul-crow-first': [R(-240, -260), R(360, -60), R(760, 340), R(1060, 740), R(1160, 1140), meet],
  'haul-whites-first': [R(-640, 440), R(-340, 940), R(160, 1240), R(560, 1340), meet],
};
const PATHS = {
  'haul-to-break': [meet, along(1900), along(2100), along(2300), axleBend],
  'haul-home': [axleBend, along(2800), along(3200), along(3500), roadEnd],
};

export function longHaulPlace(place, world) {
  const seed = world.open.landSeed;
  if (place === 'tally') return tallyAt(world, world.open.threads[HAUL_ID]);
  if (place === 'haul-meet') return meet;
  if (place === 'haul-axle-bend') return axleBend;
  if (Object.hasOwn(FIRST_LEGS, place)) return [ringStop(seed), ...FIRST_LEGS[place]];
  if (Object.hasOwn(PATHS, place)) return PATHS[place];
  if (Array.isArray(place) && place[0] === 'tin-town' && place[1] === 'store') return store;
  const spot = typeof place === 'string' && place.startsWith('haul-') ? place.slice(5) : Array.isArray(place) && place[0] === HAUL_ID ? place[1] : null;
  if (!spot) return null;
  const stop = ringStop(seed);
  return ({
    'ring-gate': siteSpot('bus-ring', seed, 'gate'),
    'ring-out': stop,
    'mall-way': toward(stop, FIRST_LEGS['haul-mall-first'][0], 200),
    'crow-way': toward(stop, FIRST_LEGS['haul-crow-first'][0], 200),
    'whites-way': toward(stop, FIRST_LEGS['haul-whites-first'][0], 200),
    meet, 'axle-bend': axleBend, 'town-gate': NIGHT_2_SITES.gate,
    // The riders who follow a refused load start behind the convoy at the meeting bend.
    'rider-left': beside(MEET, -12, -90), 'rider-right': beside(MEET, 12, -90),
    'rider-ring-left': beside(MEET, -20, -150), 'rider-ring-right': beside(MEET, 20, -150),
    'rider-gate': beside(MEET, 0, -200),
    // Those who come on foot for the cart come across the ground on either side of the axle bend.
    'axle-left': beside(AXLE, -30, -10), 'axle-right': beside(AXLE, 30, 10),
    'sumps-rider': beside(MEET, 9, 14), 'tally-axle': beside(AXLE, 4, -9),
    'tally-ring': {...siteSpot('bus-ring', seed, 'gate'), x: siteSpot('bus-ring', seed, 'gate').x + 2},
    'tally-board': {x: board.x + 1.6, z: board.z + .8}, 'tally-store': {x: store.x - 2, z: store.z + 1},
  })[spot] ?? null;
}

const AT_MEET = ['offer', 'paid-leg', 'paid-two-leg', 'refused-leg'];
const AT_AXLE = ['paid-break', 'break', 'axle', 'hold-road', 'mended-home', 'truck-home'];
const TALLY_ON_FOOT = ['sign', 'loading', 'paid-break', 'break', 'axle', 'hold-road', 'delivery', 'again'];
function tallyAt(world, record) {
  const at = key => longHaulPlace(haul(key), world);
  if (!record || record.end) return at('tally-store');
  if (record.beat === 'sign') return at('tally-board');
  if (record.beat === 'loading') return at('tally-ring');
  if (AT_AXLE.includes(record.beat)) return at('tally-axle');
  return at('tally-store');
}

// The beat a haul was last moved into, and the choice or outcome that moved it there.
const movedBy = (world, beats) => world.open.journal.findLast(row => row.type === 'thread' && row.key === HAUL_ID &&
  beats.includes(row.after?.beat))?.choiceId ?? '';
// What is still on the cart when the convoy leaves the axle bend: the outcome of the leg that came before it.
export function cartLoadsAtTheBend(world) {
  const by = movedBy(world, ['break', 'paid-break']);
  if (by.includes('/paid-two-leg/')) return 0;
  if (by.includes('/paid-leg/')) return 1;
  return by.endsWith('/none-kept') ? 0 : by.endsWith('/some-kept') ? 1 : 2;
}

const second = world => world.ledger.marks.includes(HAUL_ID + '/second-run');
const keep = (mission, rule) => ({...mission, rule: {...mission.rule, ...rule}});
const atRing = {at: haul('ring-out'), by: 'car', within: 70};
const onRoad = (key, within = 70) => ({at: haul(key), by: 'car', within});
export const longHaul = {
  story,
  place: longHaulPlace,
  sign: {...story.sign, seenWithin: 6},
  // The second haul plays every beat afresh: its lines, its choices and its marks of what was entered.
  visit: world => second(world) ? '/again' : '',
  scenes: {
    loading: {at: haul('ring-gate'), by: 'foot', within: 12, speaker: 'tally', identifyDestinations: true,
      destinations: {
        // Each way names itself on the map (ROUTE-NAMES-NOT-NULL).
        mall: {at: haul('mall-way'), by: 'car', within: 30, name: 'The Mall Road'},
        crow: {at: haul('crow-way'), by: 'car', within: 30, name: "The Crow's Step"},
        whites: {at: haul('whites-way'), by: 'car', within: 30, name: 'Across the Whites'},
      }},
    'mall-leg': atRing, 'crow-leg': atRing,
    'whites-leg': {...atRing, wait: view => view.partOfDay !== 'dark' && DARK_START},
    // The rider and Tally stand on the ground, so the player gets out and walks up to hear each of them.
    offer: {at: haul('sumps-rider'), by: 'foot', within: 2.5, speaker: 'sumps-rider', automatic: true},
    'paid-leg': onRoad('meet'), 'paid-two-leg': onRoad('meet'), 'refused-leg': onRoad('meet'),
    'paid-break': {at: haul('axle-bend'), within: 70}, break: {at: haul('axle-bend'), within: 70},
    axle: {at: haul('tally-axle'), by: 'foot', within: 2.5, speaker: 'tally', automatic: true},
    'hold-road': {at: haul('axle-bend'), by: 'foot', within: 30},
    'mended-home': onRoad('axle-bend'), 'truck-home': onRoad('axle-bend'),
    delivery: {at: ['tin-town', 'store'], within: 15},
    again: {at: haul('tally-store'), by: 'foot', within: 2.5, speaker: 'tally',
      destinations: {'run-again': {at: haul('ring-out'), by: 'car', within: 45, name: 'The Bus Ring road'}}},
  },
  // Gasket answers at his own post in the Ring, where he stands every day.
  reports: {'bus-ring': ['bus-ring', 'gasket']},
  mission(mission, context, record, rule) {
    const {world} = context;
    if (mission.kind !== 'escort') return mission;
    const leg = mission.id.slice(HAUL_ID.length + 1);
    const refused = leg === 'refused-leg';
    const starts = refused ? [haul('rider-left'), haul('rider-right'),
      ...(rule.ask(mission.rule.ringRefused) ? [haul('rider-ring-left'), haul('rider-ring-right')] : []),
      ...(rule.ask(mission.rule.gateGone) && rule.has('chose', 'mall') ? [haul('rider-gate')] : [])] : [];
    let load = mission.rule.load, loadOn = mission.rule.loadOn;
    if (leg === 'mended-home') {
      const onCart = cartLoadsAtTheBend(world);
      load = {...load, count: Math.max(1, onCart), what: 'loads'};
      loadOn = onCart ? 'cart' : 'truck';
    }
    return {...keep(mission, {riderStarts: starts, load, loadOn,
      home: NIGHT_2_SITES.gate}), cars: starts.length};
  },
  // On a paid run the riders keep their word: Tally mends for a quiet minute while the player stays beside her on foot.
  before(record, context, staging, rule, state) {
    if (record.beat !== 'hold-road' || !rule.ask({after: 'paid-break'})) return null;
    const {view, seconds, world} = context;
    const won = story.beats['hold-road'].mission.outcomes.won;
    const beside = view.onFoot && rule.ask({reach: staging.at, within: staging.within});
    state.quietFrom = beside ? state.quietFrom ?? seconds : null;
    if (!beside || seconds - state.quietFrom + 1e-9 < story.beats['hold-road'].mission.rule.holdSeconds) return {};
    const id = HAUL_ID + '/hold-road/quiet' + (second(world) ? '/again' : '');
    return {
      choices: [{id, effects: [...rule.effects(won.effects), ...rule.move(won.next)]}],
      events: [{type: 'threadCue', id, cue: won.cue, position: view.player?.position ?? view.player}],
      requests: won.lines.map((row, index) => ({type: 'say', lineId: id + '/' + index, text: 'Tally: ' + row.words})),
    };
  },
  // Tally stands where she works when she is not driving Patience; Sump's rider stands at the bend to name his price.
  people(world, record) {
    if (record.end) return [];
    if (record.beat === 'offer')
      return [{id: 'sumps-rider', figure: 'road-rat-lookout', position: longHaulPlace(haul('sumps-rider'), world), task: 'stand'}];
    return TALLY_ON_FOOT.includes(record.beat) ? [{id: 'tally', figure: 'marigold', position: tallyAt(world, record), task: 'stand'}] : [];
  },
};

// Where Patience stands, for the hauler's look: on the road while a leg is driven, parked by the Ring while she is
// loaded, stopped at the axle bend while the cart is mended, and at the store when the haul comes home.
export function longHaulPatience(open) {
  const world = open?.world, record = world?.open.threads[HAUL_ID];
  if (!record || record.end || open.parts.threads?.places?.checkpointsEnabled === false) return null;
  const active = open.parts.missions?.active;
  if (active?.thread === HAUL_ID && active.mission.kind === 'escort') {
    const {rule} = active.mission, onCart = (rule.loadOn ?? 'cart') === 'cart';
    // The truck always carries one load; the escort counts what rides on the cart, or the truck's own load.
    return {at: active.state.truck, cart: !active.mission.id.endsWith('/truck-home'), loads: onCart ? active.state.tyres : 0};
  }
  const lost = world.ledger.marks.includes(HAUL_ID + '/cart-lost') && !second(world);
  const cart = !lost || ['loading', 'mall-leg', 'crow-leg', 'whites-leg'].includes(record.beat);
  // While the notice is up, Patience is wherever The stranded hauler last left her.
  if (record.beat === 'sign') return null;
  if (record.beat === 'loading' || record.beat.endsWith('-leg') && !AT_MEET.includes(record.beat)) {
    const stop = ringStop(world.open.landSeed), first = FIRST_LEGS['haul-mall-first'][0];
    return {at: {...toward(stop, first, 12), heading: headingOf(stop, first)}, cart, loads: 2};
  }
  const loads = cartLoadsAtTheBend(world);
  if (AT_MEET.includes(record.beat)) return {at: {...meet, heading: headingOf(meet, along(MEET + 5))}, cart, loads: 2};
  if (AT_AXLE.includes(record.beat)) return {at: {...axleBend, heading: headingOf(axleBend, along(AXLE + 5))}, cart: cart && !lost,
    broken: record.beat !== 'mended-home', loads: record.beat === 'truck-home' ? 0 : loads};
  if (['delivery', 'again'].includes(record.beat)) return {at: {x: store.x - 8, z: store.z - 14, heading: 0}, cart: !lost, loads: 0};
  return null;
}
