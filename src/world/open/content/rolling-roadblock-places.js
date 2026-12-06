// The rolling roadblock in the open land (OPEN-T-ROAD part 2). The written scenes are in
// docs/story/threads/rolling-roadblock.md. The Crow's Step stands almost level with the land, and the only road it can
// see is the East Road below it, about 1.4 km off. So Finch's ditch, the wreck gap and the wreck where the trucks turn
// are on that stretch of the East Road. The burn edge is the Burn Road, which leaves the crossroads at the East Road's
// far end towards the Everburn. Every point is worked out from the Crow's Step or a road, so it moves with them.
import story from '../../../story/threads/content/rolling-roadblock.js';
import {ROAD_NET, roadPointFrom} from '../../scablands-road.js';
import {LAND} from '../../scablands-names.js';
import {NIGHT_2_SITES} from '../../jobs/night-2-sites.js';
import {sitePosition} from '../site-rule.js';
import {DUSK_START} from '../day-rule.js';

export const ROADBLOCK_ID = story.id;
const rr = spot => [ROADBLOCK_ID, spot];
const east = ROAD_NET.road('east-road'), burn = ROAD_NET.road('burn-road');
const burnStart = burn.points[0];
const step = seed => sitePosition('crows-step', seed);
const headingOf = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// A point on the East Road `metres` past the point below the Crow's Step (towards Tin Town), `side` metres to the
// right of the way to Tin Town.
function below(seed, metres, side = 0) {
  const lookout = step(seed);
  const at = roadPointFrom(east, lookout.x, lookout.z, metres), next = roadPointFrom(east, lookout.x, lookout.z, metres + 5);
  const heading = headingOf(at, next);
  return {x: at.x + Math.cos(heading) * side, z: at.z - Math.sin(heading) * side, heading};
}
const onBurn = (metres, side = 0) => {
  const at = roadPointFrom(burn, burnStart.x, burnStart.z, metres), next = roadPointFrom(burn, burnStart.x, burnStart.z, metres + 5);
  const heading = headingOf(at, next);
  return {x: at.x + Math.cos(heading) * side, z: at.z - Math.sin(heading) * side, heading};
};
// The Crow's Step side of the road is the inside of the gap.
const insideSide = seed => {
  const lookout = step(seed), gap = below(seed, GAP);
  return Math.sign((lookout.x - gap.x) * Math.cos(gap.heading) - (lookout.z - gap.z) * Math.sin(gap.heading)) || 1;
};
// The East Road crosses a gully on a bridge just below the Crow's Step, so the gap is on firm road past it.
const DITCH = -150, GAP = 240, EXIT = 300, TURN = 390;
const LUG_ROOM = 60, OUT_OF_TOWN = 800;

export function roadblockPlace(place, world) {
  const seed = world.open.landSeed;
  const spot = typeof place === 'string' ? place : Array.isArray(place) && place[0] === ROADBLOCK_ID ? place[1] : null;
  if (!spot) return null;
  const inside = insideSide(seed), lookout = step(seed), gap = below(seed, GAP);
  const away = Math.hypot(lookout.x - gap.x, lookout.z - gap.z);
  return ({
    'bean-cart-ditch': below(seed, DITCH, -inside * 9), ditch: below(seed, DITCH, -inside * 9),
    finch: below(seed, DITCH, -inside * 6), 'wreck-gap': gap, gap,
    // A Road Rat stands at the turn with the lamps, on the ground (a heap of no height, as the game's lookouts have).
    inside: below(seed, GAP, inside * 30),
    // Its lamp reaches the Crow's Step, about 1.45 km off, and is drawn that long.
    'roadblock-turn': {...below(seed, TURN), heap: {height: 0}, eye: 2.8, range: 1600},
    'roadblock-gap-exit': below(seed, EXIT),
    // The way off the Crow's Step goes down its far side, out of the trucks' lamps.
    'roadblock-watch-exit': {x: lookout.x + (lookout.x - gap.x) / away * 250, z: lookout.z + (lookout.z - gap.z) / away * 250},
    'burn-edge-turn': onBurn(300),
    'roadblock-truck-left': onBurn(210, -5), 'roadblock-truck-middle': onBurn(190), 'roadblock-truck-right': onBurn(170, 5),
    // When Lug knows the driver, his middle truck hangs back once.
    'roadblock-truck-lug': onBurn(190 - LUG_ROOM),
    'roadblock-burn-edge': onBurn(2400),
    rell: NIGHT_2_SITES.washApproach.position,
  })[spot] ?? null;
}

const marked = (world, name) => world.ledger.marks.includes(ROADBLOCK_ID + '/' + name);
// The trucks run at dusk. By day the player can wait for it; once dark has come, the next dusk is after the hearth.
const dusk = {wait: view => ['dawn', 'day'].includes(view.partOfDay) && DUSK_START};
const atFinch = {at: rr('finch'), by: 'foot', within: 2.5, speaker: 'finch'};
const byCar = (at, within) => ({at, by: 'car', within});
export const rollingRoadblock = {
  story,
  place: roadblockPlace,
  sign: {...story.sign, at: rr('ditch')},
  scenes: {
    finch: {at: rr('ditch'), within: 40},
    // The driver chooses by driving: the gap is chosen at its inside approach, off the road, so driving along the East
    // Road does not choose it. Leaving the road to the trucks is said to Finch.
    plan: {...atFinch, destinations: {
      watch: byCar('crows-step', 60), borrow: byCar('bus-ring', 90),
      gap: byCar(rr('inside'), 15), burn: byCar('burn-edge-turn', 30),
    }},
    ring: {at: 'bus-ring', within: 90},
    watch: {...byCar('crows-step', 60), ...dusk},
    gap: {...byCar(rr('gap'), 40), ...dusk},
    chase: {...byCar('burn-edge-turn', 40), ...dusk},
    'week-open': {...atFinch, destinations: {'take-gap-again': byCar(rr('inside'), 15)}},
  },
  reports: {glasshouse: ['glasshouse', 'cart'], 'tin-town': rr('rell')},
  // Finch goes into the ditch while the player is out on the roads, so the director offers this trouble to a driver out
  // in the land, well clear of Tin Town, and never at the banked hearth.
  allowsStart: (world, view) => {
    const at = view.carPosition ?? view.player?.position ?? view.player, town = LAND.at('tin-town');
    return view.openRoam === true && !view.onFoot && !!at && Math.hypot(at.x - town.x, at.z - town.z) > OUT_OF_TOWN;
  },
  mission(mission, context, record, rule) {
    const lug = rule.ask(mission.rule.liftOnce) && !marked(context.world, 'ran-the-gap-again');
    if (mission.kind === 'squeeze') {
      const gap = roadblockPlace('wreck-gap', context.world), far = roadblockPlace('roadblock-gap-exit', context.world);
      const along = {x: gap.x + Math.sin(gap.heading) * 3, z: gap.z + Math.cos(gap.heading) * 3, heading: gap.heading};
      const scouted = rule.ask(mission.rule.scouted) && !rule.ask(mission.rule.alerted);
      return {...mission, rule: {...mission.rule,
        // The gap's line is what the trucks press on from either side; the car holds it by blocking them.
        carts: [{id: 'gap', at: gap, promise: true, priority: 1}, {id: 'gap-far', at: along, promise: false, priority: 0}],
        passage: far ? 'roadblock-gap-exit' : mission.rule.passage,
        // A clean scout and Lug's lift each shorten the wait for the trucks to wedge. Alerted Rats line up sooner.
        standing: 3 + (scouted ? 1 : 0) + (lug ? 1 : 0), holdSeconds: 45, lessForEachBeyondThree: 10,
        outOfLineSeconds: rule.ask(mission.rule.alerted) ? 4 : 6, promiseMetres: 30,
        // Gasket's spikes turn the last truck back, so two trucks come instead of three.
        warned: true, extraCarsIfWarned: rule.ask(mission.rule.spikes) ? 0 : 1,
        offerAfter: 1e6, offerWithin: 24}};
    }
    // The trucks' lamps swing slowly enough that a car lingering on the Crow's Step sits in a beam for its eight
    // seconds; at the written twelve-second turn no car could ever be lit for that long.
    if (mission.kind === 'lookout') return {...mission, rule: {...mission.rule, turnsIn: 90}};
    if (mission.kind === 'outrun') {
      const starts = mission.rule.riderStarts.map(start => lug && start === 'roadblock-truck-middle' ? 'roadblock-truck-lug' : start);
      return {...mission, rule: {...mission.rule, riderStarts: starts, delivery: true, escape: 'roadblock-burn-edge',
        escapeWithin: 40, success: 'away', late: 'away', wrecked: 'caught', limitSeconds: 1e6}};
    }
    return mission;
  },
  // Finch stands by his cart in the ditch until the road is settled.
  people(world, record) {
    if (record.end || record.beat === 'sign') return [];
    return [{id: 'finch', figure: 'finch', position: roadblockPlace('finch', world), task: 'stand'}];
  },
};
