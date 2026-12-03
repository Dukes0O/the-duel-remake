// The six lumps share the existing pot's loss rule. No view writes this state.
import {EMBER_RULE, EMBER_SCOOP, emberLoss, stepBridgeAsh, BRIDGE_ASH} from './ember-rule.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {stepBrand} from './brand-rule.js';
import {distanceToRoad} from '../scablands-road.js';
const at = p => p?.position ?? p;
const gap = (a, b) => a && b ? Math.hypot(a.x - at(b).x, a.z - at(b).z) : Infinity;
export const NIGHT_1_BRAZIER_NOTICE_METRES = 60;
export function night1BrazierAt(step, here, radius = EMBER_SCOOP.radius) {
  return step?.braziers?.reduce((nearest, brazier) =>
    gap(here, brazier) <= radius && gap(here, brazier) < gap(here, nearest) ? brazier : nearest, null) ?? null;
}
export const freshNight1Pot = () => ({lumps: 6, ember: 100, scoopedBraziers: [], joltCount: 0});
// The larger land takes longer than the old delivery. Six lumps have half an hour
// of quiet heat; rough ground still costs more, and knocks keep their full cost.
export const NIGHT_1_POT_RULE = Object.freeze({...EMBER_RULE, coldPerSecond: 100 / 1800, roughPerMetre: .0003});
export const NIGHT_1_BREAKOUT = Object.freeze({ash: 35, flameCooldown: 4, minimumSeconds: 50, deadlineSeconds: 75});
const deckAshHeat = 50;
export const NIGHT_1_ROAD_RISK = Object.freeze({
  pursuit: {mph: {easy: 42, medium: 56, hard: 63}, shotRange: {easy: 42, medium: 55, hard: 70},
    outrunMetres: 80, outrunSeconds: 2.5, cleanSeconds: 20, cleanAboveKmh: 65,
    matchSeconds: 30, easyEastShotRange: 18, easyHitHeatScale: 3, hitHeatCap: 90},
  wash: {sandRadius: 75, bogAbove: 65, bogSeconds: 3, bogHeat: 12, easyBogHeat: 90,
    crawlKmh: 8, slowSeconds: 1, noticeMetres: 150, dustAbove: 67, dustSeconds: 1, scoutRange: 155},
  boneyard: {range: 40, spawnOffset: {x: -8, z: 8}, count: 3,
    chaseSpeed: 22 / 3.6, grabRange: 2.4, grabSeconds: 1, grabHeat: 8},
});
// Shared approaches do not choose a road. The wide gap between the thresholds
// keeps a driver on one road while crossing a junction or cutting a corner.
export function night1RoadAt(here, route, ways, yard, home) {
  if (!here || !route || gap(here, yard) < 350 || gap(here, home) < 300) return null;
  const distances = ways.map(way => ({id: way.id, distance: distanceToRoad(here.x, here.z, way.points)}));
  const current = distances.find(way => way.id === route);
  const nearby = distances.filter(way => way.id !== route).sort((a, b) => a.distance - b.distance);
  return current?.distance >= 45 && nearby[0]?.distance <= 18 && (nearby[1]?.distance ?? Infinity) >= 45
    ? nearby[0].id : null;
}
export function coolNight1Pot(previous, input, dt) {
  const pot = {...previous, scoopedBraziers: [...previous.scoopedBraziers]};
  const loss = emberLoss(NIGHT_1_POT_RULE, {...input, dt});
  const hitHeat = Math.min(loss.hit * 6 * (input.hitHeatScale ?? 1), input.hitHeatCap ?? Infinity);
  // emberLoss measures the whole pot (100 units). Each of six
  // lumps owns one sixth of that heat; its displayed bar is still 0 to 100.
  let heat = pot.ember - (loss.cold + loss.rough) * 6 - hitHeat -
    (input.ashLoss ?? 0) - (input.bogLoss ?? 0) - (input.grabLoss ?? 0);
  const events = [];
  while (heat <= 0 && pot.lumps > 0) {
    pot.lumps--;
    events.push({type: 'night1Cue', cue: 'night.one.grey'});
    if (pot.lumps) heat += EMBER_RULE.start;
  }
  pot.ember = pot.lumps ? Math.max(0, heat) : 0;
  pot.out = !pot.lumps;
  pot.rate = dt > 0 ? (loss.rough * 6 + hitHeat) / dt : 0;
  if (loss.hit) pot.joltCount++;
  return {pot, events};
}
export function onNight1Bridge(step, here) {
  if (!step.bridge || !here) return false;
  const plan = step.bridgeAsh, dx = here.x - plan.x, dz = here.z - plan.z;
  return Math.abs(dx * plan.tx + dz * plan.tz) <= 145 &&
    Math.abs(dx * plan.tz - dz * plan.tx) <= BRIDGE_ASH.deckHalfWidth &&
    (!Number.isFinite(here.y) || here.y >= scablandsSurfaceHeightAt(here.x, here.z) - 1.5);
}
export function belowNight1Bridge(step, here) {
  if (!step?.bridge || !Number.isFinite(here?.y)) return false;
  const {x, z, tx, tz} = step.bridgeAsh;
  const dx = here.x - x, dz = here.z - z;
  const along = dx * tx + dz * tz;
  return Math.abs(along) <= BRIDGE_ASH.deckHalfLength + 12 &&
    Math.abs(dx * tz - dz * tx) <= BRIDGE_ASH.deckHalfWidth + 6 &&
    here.y < scablandsSurfaceHeightAt(x + along * tx, z + along * tz) - 1.5;
}
export function night1Recovery(step, state, here) {
  if (!step.bridge) {
    const index = Math.min(state.index ?? 0, step.path.length);
    const p = at(step.path[Math.max(0, index - 1)] ?? step.pathStart);
    const next = at(step.path[Math.max(1, index)]) ?? p;
    const previous = next === p ? at(step.path[index - 2] ?? step.pathStart) : p;
    return {...p, heading: previous ? Math.atan2(next.x - previous.x, next.z - previous.z) : 0};
  }
  if (here) {
    const progress = p => (p.x - step.bridgeCentre.x) * step.bridgeAsh.tx + (p.z - step.bridgeCentre.z) * step.bridgeAsh.tz;
    let index = 0;
    while (index < step.path.length && progress(at(step.path[index])) <= progress(here)) index++;
    state = {index};
  }
  const p = at(step.path[Math.max(0, (state.index ?? 0) - 1)] ?? step.bridgeStart);
  // Recover at the last marker, facing forward through the crossing.
  return {...((state.index ?? 0) > 0 ? p : step.bridgeStart), heading: Math.atan2(step.bridgeAsh.tx, step.bridgeAsh.tz)};
}
export function nearNight1Sand(step, here) {
  const wash = NIGHT_1_ROAD_RISK.wash;
  return step.washDanger && gap(here, step.washDanger.sand) <= wash.noticeMetres + wash.sandRadius;
}

export function stepNight1Drive(step, state, view, dt = 0) {
  const here = view.carPosition ?? view.player?.position;
  let pot = state.pot ?? step.pot ?? freshNight1Pot();
  const wash = step.washDanger, washRule = NIGHT_1_ROAD_RISK.wash;
  const speed = Math.abs(view.speedKmh ?? 0);
  const driving = !view.onFoot && dt > 0;
  const softSand = wash && (view.softGround || gap(here, wash.sand) <= washRule.sandRadius && view.groundRegion === 'river-bed');
  const bogged = driving && softSand && speed > washRule.bogAbove && !(state.bogSeconds > 0) &&
    !(view.difficulty === 'easy' && state.boggedThisCrossing);
  const bogRemaining = state.bogSeconds ?? 0;
  const bogSeconds = bogged ? washRule.bogSeconds : Math.max(0, bogRemaining - dt);
  const bogEntryKmh = bogged ? speed : state.bogEntryKmh;
  const boggedThisCrossing = Boolean(softSand && (bogged || state.boggedThisCrossing));
  const makingDust = driving && wash && gap(here, wash.scout) <= washRule.scoutRange &&
    speed >= washRule.dustAbove && view.washScoutCanSee;
  const dustSeconds = makingDust ? (state.dustSeconds ?? 0) + dt : 0;
  const scoutSaw = !view.washScoutSaw && dustSeconds >= washRule.dustSeconds;
  const onBridge = onNight1Bridge(step, here);
  const ash = stepBridgeAsh(state.bridgeAsh, step.bridgeAsh, {car: here, loaded: true, inBed: onBridge}, dt);
  const rough = ['river-bed', 'scab-plates'].includes(view.groundRegion);
  const coolingFast = !step.reserveTrip && bogSeconds === 0 && pot.lumps > 0 && emberLoss(NIGHT_1_POT_RULE, {
    kmh: view.speedKmh ?? 0, safeKmh: rough ? Math.min(view.safeKmh ?? Infinity, 45) : view.safeKmh,
    difficulty: view.difficulty, dt: 1}).total * 6 > 100 / 60;
  const cooled = step.reserveTrip ? {pot, events: []} : coolNight1Pot(pot, {kmh: view.speedKmh ?? 0, lostKmh: view.hitKmh ?? 0,
    safeKmh: rough ? Math.min(view.safeKmh ?? Infinity, 45) : view.safeKmh,
    difficulty: view.difficulty, severeHit: view.severeHit,
    ...(view.night1EastPursuit && view.difficulty === 'easy' ? {
      hitHeatScale: NIGHT_1_ROAD_RISK.pursuit.easyHitHeatScale,
      hitHeatCap: NIGHT_1_ROAD_RISK.pursuit.hitHeatCap} : {}),
    grabLoss: (view.night1ScavengerGrabs?.length ?? 0) * NIGHT_1_ROAD_RISK.boneyard.grabHeat,
    bogLoss: bogged ? view.difficulty === 'easy' ? washRule.easyBogHeat : washRule.bogHeat : 0, ashLoss: ash.loss > 0
      ? view.difficulty === 'easy' ? deckAshHeat / 2 : step.escape ? NIGHT_1_BREAKOUT.ash : deckAshHeat : 0}, dt);
  pot = cooled.pot;
  const events = [...cooled.events, ...ash.events];
  if (bogged) events.push({type: 'night1Cue', cue: 'world.ground.river-soft'});
  if (scoutSaw) events.push({type: 'night1ScoutSaw'});
  for (const id of view.night1ScavengerTakes ?? []) {
    if (!(pot.lumps > 0)) break;
    pot = {...pot, lumps: pot.lumps - 1, ember: pot.lumps > 1 ? pot.ember : 0, out: pot.lumps === 1};
    events.push({type: 'night1Danger', cue: 'world.ember.spark', text: 'A scavenger took a lump from the pot.', id});
  }
  if (coolingFast && !state.coolingFast) events.push({type: 'night1Cooling', cue: 'night.one.grey',
    text: 'Slow down. The pot is losing heat at this speed.'});
  const recoveryAnchor = state.recoveryAnchor ?? here;
  const moved = here && recoveryAnchor && gap(here, recoveryAnchor) >= 2;
  const brazier = night1BrazierAt(step, here);
  const stuckSeconds = moved || !here || view.onFoot || brazier ? 0 : (state.stuckSeconds ?? 0) + dt;
  const stopping = pot.lumps > 0 && brazier && !view.onFoot && speed < EMBER_SCOOP.stoppedKmh;
  const sameStop = stopping && state.scoopBrazier === brazier.id;
  const scoopTime = stopping ? (sameStop ? state.scoopTime ?? 0 : 0) + dt : 0;
  if (scoopTime >= EMBER_SCOOP.seconds && !(sameStop && state.scoopTime >= EMBER_SCOOP.seconds)) {
    pot = {...pot, ember: 100, scoopedBraziers: [...new Set([...pot.scoopedBraziers, brazier.id])]};
    events.push({type: 'emberRelit'});
  }
  let index = state.index ?? 0;
  const points = step.path;
  while (!view.onFoot && index < points.length && gap(here, points[index]) <= (points[index].radius ?? 25)) index++;
  // Passing a marker on the road cannot leave the arrow pointing backwards.
  while (!view.onFoot && index < points.length && here && (!step.stopAtDestination || index < points.length - 1)) {
    const p = at(points[index]), previous = at(points[index - 1] ?? step.pathStart ?? step.bridgeStart);
    const next = at(points[index + 1]);
    if (!previous && !next) break;
    const dx = previous ? p.x - previous.x : next.x - p.x,
      dz = previous ? p.z - previous.z : next.z - p.z;
    const length = Math.hypot(dx, dz), forward = ((here.x - p.x) * dx + (here.z - p.z) * dz) / (length || 1);
    const across = Math.abs((here.x - p.x) * dz - (here.z - p.z) * dx) / (length || 1);
    if (forward <= 0 || across > 35 || points[index].bankLane && forward < 25 && across > points[index].radius) break;
    index++;
  }
  // A driver who re-joins the route past a missed marker can pick it up there.
  // During a break-out the riders steer the fight on the deck before the exit run.
  if (!view.onFoot && index === (state.index ?? 0) && (!step.bridge || onBridge) &&
      (!step.escape || view.riderFight?.outcome === 'won')) {
    for (let i = points.length - 1; i > index; i--) {
      if (gap(here, points[i]) > Math.min(25, points[i].radius ?? 25)) continue;
      index = i + 1;
      break;
    }
  }
  const stalled = !brazier && !view.onFoot && onBridge && Math.abs(view.speedKmh ?? 0) < 1 ? (state.stalled ?? 0) + dt : 0;
  const elapsed = (state.elapsed ?? 0) + dt;
  const surrounded = onBridge && (stalled >= 6 || view.combatWrecking);
  const escapeLost = step.escape && (view.combatWrecking || !pot.lumps || elapsed >= NIGHT_1_BREAKOUT.deadlineSeconds);
  const escapeWon = step.escape && view.riderFight?.outcome === 'won' && elapsed >= NIGHT_1_BREAKOUT.minimumSeconds;
  let destination;
  if (escapeLost) destination = 'bridge-lost';
  else if (!pot.lumps && !step.reserveTrip && !step.escape) destination = 'return-yard';
  else if (surrounded && !step.escape) destination = 'surround';
  // Entering the town approach latches arrival even if the car keeps moving.
  // The following foot step owns the pot until it reaches the hearth.
  const townArrival = step.townArrival && (gap(here, step.destination) <= 45 ||
    view.onFoot && gap(view.player?.position, step.townGate) <= 45);
  const yardArrival = step.yardArrival && !view.onFoot && gap(here, step.yardArrival) <= 25;
  const markersComplete = !view.onFoot && !step.yardArrival && index >= points.length &&
    (!step.escape || escapeWon && gap(here, points.at(-1)) <= 14) &&
    (!step.stopAtDestination || speed < 1 && gap(here, points.at(-1)) <= points.at(-1).radius);
  const complete = Boolean(destination || townArrival || yardArrival || markersComplete);
  if (complete) events.push({type: 'night1Drive', pot, ...(escapeLost ? {lost: true} : {})});
  return {state: {...state, bogSeconds, bogEntryKmh, boggedThisCrossing, inSoftSand: Boolean(softSand), passedSand: state.passedSand || state.inSoftSand && !softSand, dustSeconds,
    pot, ember: pot.ember, lumps: pot.lumps, out: pot.out === true, rate: pot.rate ?? 0, joltCount: pot.joltCount, loaded: true, index, elapsed,
    stalled, rough, coolingFast, stuckSeconds, recoveryAnchor: moved ? {...here} : recoveryAnchor, bridgeAsh: ash.state, scoopTime, scoopBrazier: stopping ? brazier.id : null},
    complete, ...(destination ? {goto: destination} : {}), events,
    requests: [{type: 'marker', draw: false, place: points[Math.min(index, points.length - 1)]}]};
}
// Use the existing brand and ash rules for the gate. Dawn is a rule clock,
// not a renderer event. The job settles a smothered lamp's stock cost.
export function stepNight1Lamp(step, state, view, dt = 0) {
  const starting = step.attacked && !state.defendersStarted;
  if (starting) state = {...state, defendersStarted: true, brandAsh: {wave: 2, seen: [], men: {
    'night-1-thrower-1': {role: 'smother', throwWait: 0}, 'night-1-thrower-2': {role: 'throw', throwWait: 0}}}};
  const outcome = stepBrand({...step, townEnding: false}, state, view, dt);
  if (starting) outcome.events.push({type: 'night1Cue', cue: 'night.whistle'});
  if (starting) outcome.requests.push(...step.ashEntries.slice(0, 2).map((from, i) =>
    ({type: 'spawnBrandAsh', id: 'night-1-thrower-' + (i + 1), from})));
  const elapsed = (state.elapsed ?? 0) + dt;
  const smothered = state.smothered || outcome.events.some(e => e.type === 'lampSmothered');
  const complete = step.attacked ? smothered || elapsed >= 120 : outcome.complete;
  return {...outcome, complete, state: {...outcome.state, elapsed, smothered},
    events: [...outcome.events, ...(complete ? [{type: 'night1Lamp', held: !smothered && Boolean(outcome.state.lamps?.[step.places[0].id])}] : [])]};
}

export function stepNight1Hearth(step, state, view, dt) {
  const elapsed = (state.elapsed ?? 0) + dt;
  const placed = Math.min(step.lumps, Math.floor(elapsed / .6));
  return {state: {elapsed, placed}, complete: placed === step.lumps, events: [], requests: []};
}
