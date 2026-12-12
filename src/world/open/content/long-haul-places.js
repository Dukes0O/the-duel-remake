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
// `metres` from `from` towards `to`, then `side` metres off that way (the sign picks the side, as for `beside`), facing
// along it.
function offFrom(from, to, metres, side) {
  const at = toward(from, to, metres), heading = headingOf(from, to);
  return {x: at.x - Math.cos(heading) * side, z: at.z + Math.sin(heading) * side, heading};
}

// The first leg of each way, from the Ring to the bend where the three meet.
const FIRST_LEGS = {
  'haul-mall-first': [top, along(500), along(1000), along(1400), meet],
  'haul-crow-first': [R(-240, -260), R(360, -60), R(760, 340), R(1060, 740), R(1160, 1140), meet],
  'haul-whites-first': [R(-640, 440), R(-340, 940), R(160, 1240), R(560, 1340), meet],
};
// The point `metres` along a way of points, `side` metres off it as for `offFrom`, facing along it.
function alongWay(points, metres, side = 0) {
  let left = metres;
  for (let i = 1; i < points.length; i++) {
    const span = Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
    if (left <= span || i === points.length - 1) return offFrom(points[i - 1], points[i], Math.min(left, span), side);
    left -= span;
  }
  return null;
}
// LONG-HAUL-ESCORT-STAKES: the Crow's Step lookout stands beside the climb, where he can see the truck the whole way up.
const CROW_LOOKOUT = offFrom(R(360, -60), R(760, 340), 280, -45);
const SHORE = R(560, 1340);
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
    // Sump's rider stands at the door of his own buggy, and two of his lads wait in theirs behind it.
    'rider-car': beside(MEET, 11.2, 14.5), 'lad-car-1': beside(MEET, 10.5, 25), 'lad-car-2': beside(MEET, 14.5, 32),
    // The lads who ride beside the convoy on its first leg: out from beside the Ridge Road, down off the Crow's Step
    // and out from the shore lamps across the Whites.
    // The Mall Road's lads ride out 30 s into the leg, when the truck is about 100 m from the Ring: from beside the
    // road some 150 m ahead of it, where they wait for the convoy to pass and fall in behind.
    'lads-mall-1': alongWay([stop, ...FIRST_LEGS['haul-mall-first']], 240, -30),
    'lads-mall-2': alongWay([stop, ...FIRST_LEGS['haul-mall-first']], 270, 30),
    'lads-mall-3': alongWay([stop, ...FIRST_LEGS['haul-mall-first']], 300, -40),
    'crow-lookout': CROW_LOOKOUT,
    'lads-crow-1': offFrom(R(360, -60), R(760, 340), 300, -55), 'lads-crow-2': offFrom(R(360, -60), R(760, 340), 260, -60),
    'lads-shore-1': offFrom(meet, SHORE, 140, 18), 'lads-shore-2': offFrom(meet, SHORE, 160, -18),
    // On a paid run two riders wait up the road while Tally mends, and follow the convoy home from there.
    'axle-watch-left': beside(AXLE, -6, -80), 'axle-watch-right': beside(AXLE, 6, -86),
    'tally-ring': {...siteSpot('bus-ring', seed, 'gate'), x: siteSpot('bus-ring', seed, 'gate').x + 2},
    'tally-board': {x: board.x + 1.6, z: board.z + .8}, 'tally-store': {x: store.x - 2, z: store.z + 1},
  })[spot] ?? null;
}

const AT_MEET = ['offer', 'lads-took-one', 'lads-took-two', 'paid-leg', 'paid-two-leg', 'refused-leg'];
const AT_THE_BEND = ['offer', 'lads-took-one', 'lads-took-two'];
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
  if (by.includes('/paid-leg/')) return by.endsWith('/none-kept') ? 0 : 1;
  return by.endsWith('/none-kept') ? 0 : by.endsWith('/some-kept') ? 1 : 2;
}
// What the cart carries home: nothing when the riders took it while the player left Tally mending on a paid run.
const TAKEN = '/hold-road/taken';
export function cartLoadsHome(world) {
  return movedBy(world, ['mended-home']).includes(TAKEN) ? 0 : cartLoadsAtTheBend(world);
}
// A paid stop: the convoy reached the axle bend by a paid passage, so the riders who were paid are still about.
const paidStop = world => /\/paid-(two-)?leg\//.test(movedBy(world, ['break', 'paid-break']));

const second = world => world.ledger.marks.includes(HAUL_ID + '/second-run');
// LONG-HAUL-ESCORT-STAKES: Tally's minute on a paid run. It counts only while the player is beside her. After AWAY_CALL
// seconds away she calls the player back; after AWAY_TAKEN the riders have had what was on the cart, and the convoy goes
// home with the cart empty.
export const PAID_MINUTE = Object.freeze({awayCall: 10, awayTaken: 20});
const MINUTE_WORDS = {
  45: "That's the old pin out. Give me another forty-five seconds.",
  30: "The new pin's in. I need half a minute more to tighten the hub.",
  15: 'Fifteen more seconds and the wheel will be back on.',
};
const STOPPED_WORDS = "I've stopped until you come back. If those riders can't see you, they'll start thinking about the cart.";
const CALL_WORDS = "Come back where they can see you! They're looking at the cart now, not at me.";
const TAKEN_WORDS = "They've had the load off the cart while you were away. The wheel's on well enough, so let's get going.";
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
    // The lads' take is told at the bend from the car, as the paid break is told at the axle.
    'lads-took-one': onRoad('meet'), 'lads-took-two': onRoad('meet'),
    'paid-leg': onRoad('meet'), 'paid-two-leg': onRoad('meet'), 'refused-leg': onRoad('meet'),
    // From the break at the bend to the end of the fight there, a radio call waits (OPEN-T-ROAD-SECOND-DRIVE).
    'paid-break': {at: haul('axle-bend'), within: 70, quiet: true},
    break: {at: haul('axle-bend'), within: 70, quiet: true},
    axle: {at: haul('tally-axle'), by: 'foot', within: 2.5, speaker: 'tally', automatic: true, quiet: true},
    'hold-road': {at: haul('axle-bend'), by: 'foot', within: 30, quiet: true},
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
    const leg = mission.id.slice(HAUL_ID.length + 1), written = mission.rule;
    // Every leg's riders are written in the storyline: the Ring's refusal adds two to the refused leg, the missing gate
    // one on the Mall Road, and after a paid stop the two who watched the mending follow the convoy home.
    const starts = [...written.riderStarts,
      ...(written.extraIfRingRefused && rule.ask(written.ringRefused) ? written.extraIfRingRefused : []),
      ...(written.extraIfGateGone && rule.ask(written.gateGone) && rule.has('chose', 'mall') ? [written.extraIfGateGone] : []),
      ...(written.ridersIfPaid && paidStop(world) ? written.ridersIfPaid : [])];
    let load = mission.rule.load, loadOn = mission.rule.loadOn;
    if (leg === 'mended-home') {
      const onCart = cartLoadsHome(world);
      load = {...load, count: Math.max(1, onCart), what: 'loads'};
      loadOn = onCart ? 'cart' : 'truck';
    }
    return {...keep(mission, {riderStarts: starts, load, loadOn,
      home: NIGHT_2_SITES.gate}), cars: starts.length};
  },
  // On a paid run the riders keep their word while somebody watches: Tally mends for a minute, which counts only while
  // the player stays beside her on foot. Two riders wait in sight up the road. A player who walks off stops the minute,
  // is called back after AWAY_CALL seconds, and after AWAY_TAKEN the riders take what is on the cart (the convoy then
  // goes home with the cart empty).
  before(record, context, staging, rule, state) {
    if (record.beat !== 'hold-road' || !rule.ask({after: 'paid-break'})) return null;
    const {view, world, seconds} = context;
    const won = story.beats['hold-road'].mission.outcomes.won;
    const hold = story.beats['hold-road'].mission.rule.holdSeconds;
    const again = second(world) ? '/again' : '';
    const say = (key, words) => ({type: 'say', lineId: HAUL_ID + '/hold-road/' + key + again, text: 'Tally: ' + words});
    const requests = [];
    // Each hold starts its own minute (`state.since` is when this beat began).
    if (state.minuteSince !== state.since) {
      Object.assign(state, {minuteSince: state.since, clock: seconds, mended: 0, away: 0, told: hold, stopped: false,
        called: false});
      requests.push(say('minute', 'Stay where those riders can see you. I need a minute.'));
    }
    const dt = Math.max(0, seconds - state.clock);
    state.clock = seconds;
    const beside = view.onFoot && rule.ask({reach: staging.at, within: staging.within});
    const onCart = cartLoadsAtTheBend(world) > 0;
    if (beside) {
      Object.assign(state, {mended: state.mended + dt, away: 0, stopped: false, called: false});
      const left = hold - state.mended, next = Object.keys(MINUTE_WORDS).map(Number).find(mark => mark < state.told && left <= mark);
      if (next !== undefined) {
        state.told = next;
        requests.push(say('left-' + next, MINUTE_WORDS[next]));
      }
    } else {
      state.away += dt;
      if (!state.stopped) {
        state.stopped = true;
        requests.push(say('stopped', STOPPED_WORDS));
      }
      if (onCart && !state.called && state.away + 1e-9 >= PAID_MINUTE.awayCall) {
        state.called = true;
        requests.push(say('call', CALL_WORDS));
      }
      if (onCart && state.away + 1e-9 >= PAID_MINUTE.awayTaken) {
        const id = HAUL_ID + TAKEN + again;
        return {
          choices: [{id, effects: [...rule.effects([{type: 'mark', id: HAUL_ID + '/lost-a-load'}]), ...rule.move(won.next)]}],
          events: [{type: 'threadCue', id, cue: 'open.tyres.lost', position: view.player?.position ?? view.player}],
          requests: [...requests, say('taken', TAKEN_WORDS)],
        };
      }
    }
    if (state.mended + 1e-9 < hold) return {requests};
    const id = HAUL_ID + '/hold-road/quiet' + again;
    return {
      choices: [{id, effects: [...rule.effects(won.effects), ...rule.move(won.next)]}],
      events: [{type: 'threadCue', id, cue: won.cue, position: view.player?.position ?? view.player}],
      requests: [...requests, ...won.lines.map((row, index) => ({type: 'say', lineId: id + '/' + index, text: 'Tally: ' + row.words}))],
    };
  },
  // The riders the player can see: Sump's rider's buggy and two of his lads' at the bend, and the two who watch Tally
  // mend on a paid run. Nobody sits in the rider's buggy, because he stands at its door.
  stage({world}, record, state) {
    const want = record.end ? '' : AT_THE_BEND.includes(record.beat) ? 'bend'
      : record.beat === 'hold-road' && paidStop(world) ? 'axle' : '';
    if ((state.parked ?? '') === want) return [];
    state.parked = want;
    const at = key => longHaulPlace(haul(key), world);
    const posts = want === 'bend' ? [{...at('rider-car'), empty: true}, at('lad-car-1'), at('lad-car-2')]
      : want === 'axle' ? [at('axle-watch-left'), at('axle-watch-right')] : [];
    return [{type: 'missionLookouts', id: HAUL_ID + '/parked', group: 'road-rats', posts}];
  },
  // Tally stands where she works when she is not driving Patience; Sump's rider stands at the bend to name his price.
  people(world, record) {
    if (record.end) return [];
    // Until PEOPLE-REBUILD-BORROWERS-5 builds their own bodies, Tally is drawn with Walker 7's old drawing (a woman in a
    // leather apron) and Sump's rider with Walker 2's (a man in a hooded poncho) (LONG-HAUL-ESCORT-STAKES).
    if (AT_THE_BEND.includes(record.beat))
      return [{id: 'sumps-rider', figure: 'walker-2', position: longHaulPlace(haul('sumps-rider'), world), task: 'stand'}];
    if (record.beat === 'crow-leg')
      return [{id: 'crow-lookout', figure: 'road-rat-lookout', position: CROW_LOOKOUT, yaw: CROW_LOOKOUT.heading, task: 'stand'}];
    return TALLY_ON_FOOT.includes(record.beat) ? [{id: 'tally', figure: 'walker-7', position: tallyAt(world, record), task: 'stand'}] : [];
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
  const loads = record.beat === 'mended-home' ? cartLoadsHome(world) : cartLoadsAtTheBend(world);
  // At the bend the cart carries what the lads left on it, and on the way on what the rider was paid.
  const atBend = {'lads-took-one': 1, 'lads-took-two': 0, 'paid-leg': 1, 'paid-two-leg': 0}[record.beat] ?? 2;
  if (AT_MEET.includes(record.beat)) return {at: {...meet, heading: headingOf(meet, along(MEET + 5))}, cart, loads: atBend};
  if (AT_AXLE.includes(record.beat)) return {at: {...axleBend, heading: headingOf(axleBend, along(AXLE + 5))}, cart: cart && !lost,
    broken: record.beat !== 'mended-home', loads: record.beat === 'truck-home' ? 0 : loads};
  if (['delivery', 'again'].includes(record.beat)) return {at: {x: store.x - 8, z: store.z - 14, heading: 0}, cart: !lost, loads: 0};
  return null;
}
