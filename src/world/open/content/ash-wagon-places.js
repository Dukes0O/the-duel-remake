// The ash wagon in the open land (OPEN-T-ROAD part 3). The written scenes are in docs/story/threads/ash-wagon.md.
// The Walkers camp where the game's second night left them, on the Tin Town approach west of the gate. The Grey Camp,
// where the Ash Men unload, is about 1.6 km to the north-west. The wagon's road runs from the Grey Camp's gate down to
// the camp and crosses the East Road on the way (`crossing`). The back road leaves behind the Grey Camp's yard and comes
// out on the road from Tin Town to the Boneyard. Every point is worked out from the camp, the Grey Camp or a road, so it
// moves with them.
import story from '../../../story/threads/content/ash-wagon.js';
import {ROAD_NET} from '../../scablands-road.js';
import {NIGHT_2_SITES} from '../../jobs/night-2-sites.js';
import {sitePosition} from '../site-rule.js';
import {DUSK_START, DARK_START} from '../day-rule.js';
import {threadMark} from '../../../story/threads/thread-rule.js';
import {DACE_ID} from './dace-goes-looking-places.js';

export const ASH_ID = story.id;
const ash = spot => [ASH_ID, spot];
const camp = NIGHT_2_SITES.camp.position;
const store = NIGHT_2_SITES.storeApproach.position;
const unit = (from, to) => {
  const span = Math.hypot(to.x - from.x, to.z - from.z);
  return {x: (to.x - from.x) / span, z: (to.z - from.z) / span};
};
const from = (point, dir, metres, side = 0) =>
  ({x: point.x + dir.x * metres + dir.z * side, z: point.z + dir.z * metres - dir.x * side});
const headingOf = dir => Math.atan2(dir.x, dir.z);
// The point of a road nearest to a segment (or to a point, when both ends are the same), sampled every few metres.
function nearestOnRoad(road, a, b = a) {
  let best = null;
  const dx = b.x - a.x, dz = b.z - a.z, span = dx * dx + dz * dz;
  for (let i = 0; i < road.points.length - 1; i++) {
    const p = road.points[i], q = road.points[i + 1], length = Math.hypot(q.x - p.x, q.z - p.z);
    for (let t = 0; t <= length; t += 4) {
      const at = {x: p.x + (q.x - p.x) * t / length, z: p.z + (q.z - p.z) * t / length};
      const share = span ? Math.max(0, Math.min(1, ((at.x - a.x) * dx + (at.z - a.z) * dz) / span)) : 0;
      const gap = Math.hypot(at.x - (a.x + dx * share), at.z - (a.z + dz * share));
      if (!best || gap < best.gap) best = {gap, at};
    }
  }
  return best.at;
}

const layouts = new Map();
function layout(seed) {
  if (layouts.has(seed)) return layouts.get(seed);
  const grey = sitePosition('grey-camp', seed);
  const G = (dx, dz) => ({x: grey.x + dx, z: grey.z + dz});
  // A flat-topped hill with sheer sides stands between the Grey Camp and the camp, so the wagon's road leaves the gate
  // to the south-west, runs down the hill's west side and turns east along its foot before it crosses the East Road.
  const bends = [G(-95, -160), G(-125, -420), G(-95, -700)];
  const crossing = nearestOnRoad(ROAD_NET.road('east-road'), bends.at(-1), camp);
  const out = unit(camp, crossing), up = unit(crossing, bends.at(-1)), down = unit(bends.at(-1), crossing);
  const gate = unit(grey, bends[0]);
  const ruts = from(camp, out, 16);
  // The back road leaves behind the yard, away from the gate, rounds a bend below the higher ground and comes out
  // on the Tin Town road.
  const yardBack = from(grey, gate, -55), bend = G(75, 280);
  const exit = nearestOnRoad(ROAD_NET.road('tin-road'), bend);
  const spots = {
    rell: {x: camp.x + 4, z: camp.z - 1.5}, wim: {x: camp.x + 5.6, z: camp.z + .6}, dace: {x: camp.x + 2.4, z: camp.z + 1.8},
    ruts: {...ruts, heading: headingOf(out)},
    // Three Ash Men come on foot: one down the wagon's road, two through the dark either side of it.
    'camp-road': from(ruts, out, 40), 'camp-left': from(ruts, out, 30, -26), 'camp-right': from(ruts, out, 30, 26),
    crossing,
    // At dusk the wagon is coming along the hill's foot towards the crossing, an escort ahead and one close behind.
    wagon: {...from(crossing, up, 100), heading: headingOf(down)},
    'escort-front': {...from(crossing, up, 70), heading: headingOf(down)},
    'escort-back': {...from(crossing, up, 125), heading: headingOf(down)},
    // A lamp at the Grey Camp's gate sweeps the wagon's road. The shade beside the road is where a tail watches the
    // jars come down.
    lookout: {...from(grey, gate, 35), heading: headingOf(gate), heap: {height: 0}, eye: 2.8, range: 260},
    'yard-shade': from(grey, gate, 150, 45),
    'yard-back': yardBack, 'back-road-bend': bend, 'back-road-exit': exit,
    'store-rell': {x: store.x - 1.4, z: store.z + 1.6}, 'store-auntie': {x: store.x - 2.2, z: store.z - .6},
  };
  // The wagon's whole road, from the crossing up to the gate, for the wagon to drive.
  spots.road = [crossing, ...[...bends].reverse(), from(grey, gate, 20)];
  layouts.set(seed, spots);
  return spots;
}

const NAMES = {
  rell: 'rell', 'ash-wagon-ruts': 'ruts', 'ash-wagon-crossing': 'crossing',
  'ash-wagon-escort-front': 'escort-front', 'ash-wagon-escort-back': 'escort-back',
  'ash-wagon-camp-left': 'camp-left', 'ash-wagon-camp-road': 'camp-road', 'ash-wagon-camp-right': 'camp-right',
  'ash-wagon-lookout': 'lookout', 'ash-wagon-back-road-bend': 'back-road-bend', 'ash-wagon-back-road-exit': 'back-road-exit',
  // In this storyline the Grey Camp is its unloading yard, and the back road leaves from behind it.
  'grey-camp': 'yard-back',
};

// Strings are this storyline's own names, answered only inside its own steps. Arrays are asked by every storyline, so
// only `['ash-wagon', spot]` is answered.
export function ashWagonPlace(place, world) {
  const spot = typeof place === 'string' ? NAMES[place] : Array.isArray(place) && place[0] === ASH_ID ? place[1] : null;
  return spot ? layout(world.open.landSeed)[spot] ?? null : null;
}
export const ashWagonSpot = (world, spot) => layout(world.open.landSeed)[spot];

const has = (world, id) => world.ledger.marks.includes(id);
// The Walkers have their own camp outside Tin Town unless they came inside, went with Clinker or were driven off it.
const NO_CAMP = ['walkers-inside', 'walkers-with-clinker', 'wash-camp-taken'];
// The wagon comes at dusk the night after the count, so a driver waiting by day at the crossing waits until dusk.
const collection = (view, rule) => rule?.ask({nights: 1, since: 'count'}) && ['dawn', 'day'].includes(view.partOfDay) && DUSK_START;
const atRell = {at: ash('rell'), by: 'foot', within: 2.5, speaker: 'rell', automatic: true};
// Rell's later lines are said at the camp while one of them is still to be heard.
const laterOwed = world => story.later.some(row => has(world, row.when.id) &&
  !has(world, threadMark(ASH_ID, 'later', row.id)));

export const ashWagon = {
  story,
  place: ashWagonPlace,
  sign: {...story.sign, at: ash('ruts')},
  scenes: {
    count: atRell,
    intercept: {at: ash('crossing'), by: 'car', within: 40, wait: collection},
    // Back at the camp at dusk, Rell says the Ash Men come once it is dark, and a talk offers to wait with her. The answer
    // is heard within the same 4 m (ASH-WAGON-FIXES).
    // Near the camp from the answer to the end of the fight, a radio call waits (OPEN-T-ROAD-SECOND-DRIVE).
    answer: {...atRell, within: 4, quiet: true, wait: view => view.partOfDay === 'dusk' && DARK_START,
      waitTalk: {within: 4, words: "I'll wait here with you until dark."}},
    defend: {at: ash('ruts'), by: 'foot', within: 40, quiet: true},
    follow: {at: ash('crossing'), by: 'car', within: 40, wait: collection},
    'back-road': {at: ash('yard-back'), by: 'car', within: 40},
    store: {at: ['tin-town', 'store'], by: 'foot', within: 2.5, speaker: 'auntie-solder'},
  },
  // Rell's later lines are heard where she stands, by the carts at the head of the ruts.
  reports: {'ash-wagon-ruts': ash('rell')},
  // Rell says the wagon is due tomorrow, so the director offers this feud only on the night before a collection, and
  // only while the Walkers keep their own camp outside Tin Town.
  allowsStart: world => {
    const {firstPlayableCollectionNight: first, collectionEveryNights: every} = story.notes;
    const night = world.ledger.night, eve = first - 1;
    return night >= eve && (night - eve) % every === 0 && !NO_CAMP.some(id => has(world, id));
  },
  // A driver who stopped the wagon and never came back that night leaves the Walkers to a double tenth. A sign nobody
  // answered for three banked nights lets the tenth go on.
  expired(record, rule) {
    const [missed, unanswered] = story.ignored;
    if (record.beat === 'answer' && rule.has('chose', missed.afterChoice.id) && rule.ask(missed.when)) return missed;
    if (record.beat === 'sign' && rule.ask({nights: unanswered.afterNights})) return unanswered;
    return null;
  },
  mission(mission) {
    // The lamp at the gate turns once in 90 seconds: at the written twelve no car could stay lit for eight. The tail
    // ends in the shade beside the road, where the jars can be seen coming down, not in the Ash Men's yard.
    if (mission.kind === 'lookout') return {...mission, rule: {...mission.rule, turnsIn: 90, destination: ash('yard-shade')}};
    // The back road is learned in order: the bend first, then the low exit.
    if (mission.kind === 'reach') {
      const {rule} = mission;
      return {...mission, rule: {...rule, moments: [
        {id: 'bend', at: rule.via, within: rule.viaWithin}, {id: 'exit', at: rule.destination, within: rule.within}]}};
    }
    return mission;
  },
  people(world, record) {
    const at = spot => ashWagonSpot(world, spot);
    if (record.end) return record.end !== 'stood' && laterOwed(world) ? [{id: 'rell', figure: 'rell', position: at('rell'), task: 'stand'}] : [];
    const paying = record.beat === 'store';
    const rows = [{id: 'rell', figure: 'rell', position: at(paying ? 'store-rell' : 'rell'), task: 'stand'},
      {id: 'wim', figure: 'wim', position: at('wim'), task: 'stand'}];
    const daceAway = has(world, 'dace-sent-away') || world.open.threads[DACE_ID] && !world.open.threads[DACE_ID].end;
    if (['sign', 'count'].includes(record.beat) && !daceAway) rows.push({id: 'dace', figure: 'dace', position: at('dace'), task: 'stand'});
    if (paying) rows.push({id: 'auntie-solder', figure: 'auntie-solder', position: at('store-auntie'), task: 'stand'});
    return rows;
  },
};
