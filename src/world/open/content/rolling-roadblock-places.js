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
// The gap (ROADBLOCK-PLAN-AND-GAP): four wreck stacks across the road leave an opening about 6.5 m wide, one truck wide.
// At dusk the trucks come back from their turn abreast, from 230 m beyond the gap, and stop jammed 9 m short of it.
const GAP_WRECK_SIDES = [-10.5, -5.2, 5.2, 10.5];
const TRUCKS_FROM = 230, SCOUTED_ROOM = 60, ALERTED_ROOM = -60, LUG_GAP_ROOM = 30, TRUCK_LANES = [-3.6, 0, 3.6];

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

// The wreck stacks either side of the opening, each lying along the road.
export const roadblockGapWrecks = world => GAP_WRECK_SIDES.map(side => below(world.open.landSeed, GAP, side));
export const roadblockGapSolids = (world, heightAt) => roadblockGapWrecks(world).map((at, index) => ({
  ...at, id: ROADBLOCK_ID + '/wreck/' + index, kind: 'prop', shape: 'box', base: heightAt(at.x, at.z),
  halfX: 1.85, halfZ: 3, height: 2}));

const marked = (world, name) => world.ledger.marks.includes(ROADBLOCK_ID + '/' + name);
// The trucks run at dusk. By day the player can wait for it; once dark has come, the next dusk is after the hearth.
const dusk = {wait: view => ['dawn', 'day'].includes(view.partOfDay) && DUSK_START};
// Finch's plan opens once his lines have been heard at the ditch, from the car or on foot; what is said to him is said
// on foot beside him. Each driven plan is marked on the map by name (ROADBLOCK-PLAN-AND-GAP).
const atFinch = {at: rr('ditch'), within: 40, talkAt: rr('finch'), talkWithin: 2.5, speaker: 'finch',
  identifyDestinations: true};
const byCar = (at, within, name) => ({at, by: 'car', within, ...(name ? {name} : {})});
const GAP_NAME = 'The gap, past the Girder Bridge';
export const rollingRoadblock = {
  story,
  place: roadblockPlace,
  sign: {...story.sign, at: rr('ditch')},
  scenes: {
    finch: {at: rr('ditch'), within: 40},
    // The driver chooses by driving there or by saying it to Finch: the gap is chosen at its inside approach, off the
    // road, so driving along the East Road does not choose it.
    plan: {...atFinch, destinations: {
      watch: byCar('crows-step', 60, "The Crow's Step"), borrow: byCar('bus-ring', 90, 'The Bus Ring'),
      gap: byCar(rr('inside'), 15, GAP_NAME), burn: byCar('burn-edge-turn', 30, 'The burn edge'),
    }},
    ring: {at: 'bus-ring', within: 90},
    watch: {...byCar('crows-step', 60), ...dusk},
    gap: {...byCar(rr('gap'), 40), ...dusk},
    chase: {...byCar('burn-edge-turn', 40), ...dusk},
    'week-open': {...atFinch, destinations: {'take-gap-again': byCar(rr('inside'), 15, GAP_NAME)}},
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
    if (mission.kind === 'gap') {
      const seed = context.world.open.landSeed, alerted = rule.ask(mission.rule.alerted);
      const scouted = rule.ask(mission.rule.scouted) && !alerted;
      // The trucks' road back from their turn to the gap: a clean scout sees them coming sooner, alerted Rats sooner still.
      const from = TRUCKS_FROM + (scouted ? SCOUTED_ROOM : 0) + (alerted ? ALERTED_ROOM : 0);
      const path = Array.from({length: Math.round(from / 5) + 1}, (_, i) => below(seed, GAP + from - i * 5));
      // Gasket's spikes turn the last truck back, so two trucks come instead of three. Lug's middle truck hangs back once.
      const lanes = rule.ask(mission.rule.spikes) ? TRUCK_LANES.slice(0, 2) : TRUCK_LANES;
      const standing = (scouted ? 1 : 0) + (lug ? 1 : 0);
      // OPEN-T-ROAD-SECOND-DRIVE: the trucks bear down on the gap at 20 m/s and ease up over their last 30 m, so a car
      // already in the opening waits about 16 s for them after a clean scout (it was 28 s), 13 s without one and 10 s
      // when the Rats were alerted.
      return {...mission, rule: {...mission.rule, path, lanes, lags: lanes.map((_, i) => lug && i === 1 ? LUG_GAP_ROOM : 0),
        speed: 20, brakeMetres: 30, stopMetres: 9, inGapMetres: 3.5, holdMetres: 6,
        // A clean scout and Lug's lift each take five seconds off the hold.
        holdSeconds: 20 - 5 * standing, outOfLineSeconds: alerted ? 4 : 6}};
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
