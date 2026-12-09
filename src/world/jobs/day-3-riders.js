// DAY-3-BRIDGE-FIGHT: the run of an Ash rider car on a Day 3 road (docs/board/cards/DAY-3-BRIDGE-FIGHT.md, "Settled").
// A rider the player has not touched goes for Bess. The first hit turns it on the player's car: it charges the car, pulls
// back along the road and comes again, until its run is over. Then it leaves the road, off the deck first. These are the
// rules; the arena moves the rider (src/arena/modes/world-job.js).
import {EMBER_RULE, emberLoss} from './ember-rule.js';
import {nearestOnLine, pathLength, sliceLine} from '../scablands-ways.js';

export const DAY_3_RIDER_RUN = Object.freeze({
  // How many charges a turned rider makes before its run is over.
  charges: Object.freeze({easy: 2, medium: 3, hard: 4}),
  chargeMetresPerSecond: 18,
  // A charge meets the car when the rider comes this close to it.
  meetingMetres: 3,
  pullBackMetres: 30,
  pullBackSeconds: 3,
  // A rider left this far behind gives up.
  giveUpMetres: 200,
  // Along the road a rider keeps this far to its own side, so that it slides past Bess and the player's car.
  sideMetres: 4,
  // A leaving rider on the deck drives this far past the deck's end before it turns off the road.
  deckClearMetres: 30,
  // Then it stops this far out from the road, and each rider of a raid this much farther than the one before it, so that
  // riders leaving by the same end of the deck do not all stop on one spot.
  leaveSideMetres: 70,
  leaveSpreadMetres: 9,
  // A leaving rider counts as arrived this close to its stopping place, or after standing still this long off the road.
  arrivedMetres: 2,
  stuckSeconds: 1.5,
  stuckFromRoadMetres: 15,
});

export const day3RiderCharges = difficulty => DAY_3_RIDER_RUN.charges[difficulty] ?? DAY_3_RIDER_RUN.charges.medium;

// What one charge costs the car's armour: the bellows riders' rule (src/world/jobs/ember-rule.js), by the meeting speed.
export const day3ChargeCost = (kmh, difficulty) => emberLoss(EMBER_RULE, {lostKmh: kmh, difficulty}).hit;

const roadPoints = step => step.path.map(row => row.position ?? row);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// A place on the road `metres` along, the way the road runs there, and the place `side` metres to its side (positive is
// the side day3Riders calls 1).
export function day3RoadPlace(step, metres, side = 0) {
  const points = roadPoints(step), length = pathLength(points), along = clamp(metres, 0, length);
  const from = Math.min(along, Math.max(0, length - 2));
  const piece = sliceLine(points, from, from + 2);
  const a = piece[0], b = piece.at(-1), yaw = Math.atan2(b.x - a.x, b.z - a.z);
  const at = sliceLine(points, along, along + .01)[0] ?? points.at(-1);
  return {x: at.x + Math.cos(yaw) * side, z: at.z - Math.sin(yaw) * side, heading: yaw, along};
}

export function day3RoadAlong(step, at) {
  return nearestOnLine(roadPoints(step), at.x, at.z).along;
}

// Which side of the road a place is on, as day3Riders counts sides.
export function day3RoadSide(step, at, fallback = 1) {
  const along = day3RoadAlong(step, at), road = day3RoadPlace(step, along);
  const lateral = (at.x - road.x) * Math.cos(road.heading) - (at.z - road.z) * Math.sin(road.heading);
  return Math.abs(lateral) > .01 ? Math.sign(lateral) : Math.sign(fallback) || 1;
}

const onDeck = (deck, along) => deck && along >= deck.from && along <= deck.to;

// The way out for a rider whose run is over: away from the player's car along the road, past the deck's end when it is on
// the deck, then out to its own side.
export function day3LeaveRoute(step, at, car, {sideFallback = 1, place = 0} = {}) {
  const along = day3RoadAlong(step, at), carAlong = day3RoadAlong(step, car);
  const way = along >= carAlong ? 1 : -1, deck = step.deck, length = pathLength(roadPoints(step));
  const exit = onDeck(deck, along) ? (way > 0 ? deck.to : deck.from) + way * DAY_3_RIDER_RUN.deckClearMetres : along;
  return {way, exit: clamp(exit, 0, length), side: day3RoadSide(step, at, sideFallback), phase: 'road',
    out: DAY_3_RIDER_RUN.leaveSideMetres + place * DAY_3_RIDER_RUN.leaveSpreadMetres};
}

// Which side of the road a standing ash bank leaves open: the banks on the bridge each close one half of the deck.
function openSideAhead(step, along, way, banks) {
  for (const bank of banks) {
    const at = day3RoadAlong(step, bank.position), ahead = (at - along) * way;
    if (ahead >= -6 && ahead <= 26) return -day3RoadSide(step, bank.position);
  }
  return null;
}

// Where a leaving rider drives now. Along the road it aims 20 m ahead of itself on its own side, or on the open side of a
// standing ash bank it is coming to, until it reaches the exit; from then on it drives out to its stopping place.
export function day3LeaveAim(step, route, at, banks = []) {
  const {sideMetres, leaveSideMetres} = DAY_3_RIDER_RUN;
  const out = route.out ?? leaveSideMetres;
  if (route.phase === 'road') {
    const along = day3RoadAlong(step, at);
    const left = (route.exit - along) * route.way;
    const side = openSideAhead(step, along, route.way, banks) ?? route.side;
    if (left > 2) return {phase: 'road',
      target: day3RoadPlace(step, along + route.way * Math.min(20, left), side * sideMetres)};
  }
  return {phase: 'off', target: day3RoadPlace(step, route.exit, route.side * out)};
}

// Where a rider pulls back to after a charge: along the road, away from the car, on its own side.
export function day3PullBack(step, at, car, sideFallback = 1) {
  const along = day3RoadAlong(step, at), carAlong = day3RoadAlong(step, car);
  const way = along >= carAlong ? 1 : -1;
  return day3RoadPlace(step, along + way * DAY_3_RIDER_RUN.pullBackMetres,
    day3RoadSide(step, at, sideFallback) * DAY_3_RIDER_RUN.sideMetres);
}

// Is a place off the road: down in a channel below the deck, or this far out from Bess's road? A car chasing a rider off
// the road is often 40 m out, so the far limit is wider than that.
export function day3OffRoad(step, at, {belowMetres = 1.5, roadY = null, awayMetres = 100} = {}) {
  const road = day3RoadPlace(step, day3RoadAlong(step, at));
  const away = Math.hypot(at.x - road.x, at.z - road.z);
  if (away > awayMetres) return true;
  return onDeck(step.deck, road.along) && Number.isFinite(at.y) && Number.isFinite(roadY) && at.y < roadY - belowMetres;
}
