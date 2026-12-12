// The six lumps share the existing pot's loss rule. No view writes this state.
import {EMBER_RULE, EMBER_SCOOP, emberLoss, stepBridgeAsh, BRIDGE_ASH} from './ember-rule.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {stepBrand} from './brand-rule.js';
import {createFootFight, FOOT_FIGHT_RULE as FIGHT, footFightGap, stepFootFight, warmFootFighter} from './foot-fight-rule.js';
import {canUseFrom} from './steps/reach.js';
import {distanceToRoad, ROAD_NET} from '../scablands-road.js';
import {scablandsDriveAt} from '../scablands-regions.js';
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
    matchSeconds: 30, closingSeconds: 20, closingGainKmh: 25, passClearanceMetres: 12, stationMetres: 8, slowBelowKmh: 20, slowSeconds: 2, slowAttackMetres: 12,
    ramSeconds: 1, ramPastMetres: 6, brakeAtKmh: 20, brakeSpeedRatio: .5, riderRestSeconds: 6,
    easyEastShotRange: 18, easyHitHeatScale: 3, hitHeatCap: 90, easyBoltHeat: 60, easyRamHeat: 90, hardBoltHeatCap: 31},
  wash: {sandRadius: 75, bogAbove: 65, bogSeconds: 3, bogHeat: 12, easyBogHeat: 36,
    crawlKmh: 8, slowSeconds: 1, noticeMetres: 150, dustAbove: 67, dustSeconds: 1, scoutRange: 155},
  // The sheet starts sliding when a car comes within `range` metres. 65 since WASH-SAND-SEEN-ALWAYS: with the firm road
  // out to the drawn edge, at 60 the sheet caught the careful driver on 3 drives of 10; at 65 on none, and the plain
  // driver still on all ten.
  boneyard: {range: 65, spawnOffset: {x: -8, z: 8}, count: 3, dragSeconds: 2,
    sheetWidth: 3.2, sheetStart: 3.7, sheetEnd: .55, knockKmh: 20,
    chaseSpeed: 22 / 3.6, grabRange: 2.4, grabSeconds: 2, grabHeat: 8},
});
// Shared approaches do not choose a road. The wide gap between the thresholds
// keeps a driver on one road while crossing a junction or cutting a corner.
export function night1RoadAt(here, route, ways, yard, home) {
  if (!here || !route || gap(here, yard) < 350 || gap(here, home) < 300) return null;
  const distances = ways.map(way => ({id: way.id, distance: distanceToRoad(here.x, here.z, way.points)}));
  const current = distances.find(way => way.id === route);
  const nearby = distances.filter(way => way.id !== route).sort((a, b) => a.distance - b.distance);
  const candidate = nearby[0];
  if (!(current?.distance >= 45 && candidate?.distance <= 14 && (nearby[1]?.distance ?? Infinity) >= 45)) return null;
  const road = ROAD_NET.nearest(here.x, here.z)?.road.id;
  const terrain = scablandsDriveAt(here.x, here.z).id;
  if (candidate.id === 'east') return road === 'east-road' ? 'east' : null;
  if (candidate.id === 'boneyard') return ['mall-road', 'mall-boneyard-road', 'boneyard-road', 'tin-road'].includes(road) ? 'boneyard' : null;
  return terrain === 'river-bed' || terrain === 'steps' || road === 'boneyard-road' ? 'wash' : null;
}
export function coolNight1Pot(previous, input, dt) {
  const pot = {...previous, scoopedBraziers: [...previous.scoopedBraziers]};
  const loss = emberLoss(NIGHT_1_POT_RULE, {...input, dt});
  const hitHeat = input.landedHitHeat ??
    Math.min(loss.hit * 6 * (input.hitHeatScale ?? 1), input.hitHeatCap ?? Infinity);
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
  if (hitHeat > 0) pot.joltCount++;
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
  const danger = step.washDanger;
  if (!danger || !here || gap(here, danger.sand) > wash.noticeMetres + wash.sandRadius) return false;
  const along = (here.x - danger.sand.x) * (danger.sandExit?.x ?? 0) +
    (here.z - danger.sand.z) * (danger.sandExit?.z ?? 0);
  return along <= wash.sandRadius;
}

// A positive lateral offset is to the driver's left.
export function night1SheetPosition(passage, progress) {
  const {sheetStart, sheetEnd} = NIGHT_1_ROAD_RISK.boneyard;
  const across = sheetStart + (sheetEnd - sheetStart) * progress;
  return {x: passage.x + passage.tz * across, z: passage.z - passage.tx * across};
}

export function stepNight1Sheet(passage, previous, car, speed, dt) {
  const risk = NIGHT_1_ROAD_RISK.boneyard;
  const dx = car.x - passage.x, dz = car.z - passage.z;
  const along = dx * passage.tx + dz * passage.tz;
  if (previous?.hit || !previous && (along > 0 || Math.hypot(dx, dz) > risk.range))
    return {state: previous, hit: false};
  const progress = Math.min(1, (previous?.progress ?? 0) + dt / risk.dragSeconds);
  const sheet = night1SheetPosition(passage, progress);
  const across = (car.x - sheet.x) * passage.tz - (car.z - sheet.z) * passage.tx;
  // Front of the car meets the sheet first. Its width leaves the right passage open.
  const hit = speed > .5 && Math.abs(along) <= 2.5 &&
    Math.abs(across) <= risk.sheetWidth / 2 + .95;
  return {state: {progress, hit}, hit};
}

export function stepNight1Drive(step, state, view, dt = 0) {
  const here = view.carPosition ?? view.player?.position;
  const priorPot = state.pot ?? step.pot ?? freshNight1Pot();
  let pot = priorPot;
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
  // Keep the fall on screen for half a second after the longer Easy warning.
  const ashPlan = step.bridgeAsh && !step.escape && view.difficulty === 'easy'
    ? {...step.bridgeAsh, warningSeconds: 2, fallSeconds: 2.5} : step.bridgeAsh;
  const ash = stepBridgeAsh(state.bridgeAsh, ashPlan, {car: here, loaded: true, inBed: onBridge}, dt);
  const rough = ['river-bed', 'scab-plates'].includes(view.groundRegion);
  const coolingFast = !step.reserveTrip && bogSeconds === 0 && pot.lumps > 0 && emberLoss(NIGHT_1_POT_RULE, {
    kmh: view.speedKmh ?? 0, safeKmh: rough ? Math.min(view.safeKmh ?? Infinity, 45) : view.safeKmh,
    difficulty: view.difficulty, coldFactor: step.coldFactor, roughFactor: step.roughFactor, dt: 1}).total * 6 > 100 / 60;
  const cooled = step.reserveTrip ? {pot, events: []} : coolNight1Pot(pot, {kmh: view.speedKmh ?? 0, lostKmh: Math.max(view.hitKmh ?? 0, view.night1SheetHit ?? 0),
    safeKmh: rough ? Math.min(view.safeKmh ?? Infinity, 45) : view.safeKmh,
    difficulty: view.difficulty, severeHit: view.severeHit, coldFactor: step.coldFactor, roughFactor: step.roughFactor,
    ...(step.hitHeatScale !== undefined && {hitHeatScale: step.hitHeatScale}),
    ...(view.night1EastRiderHit && view.difficulty === 'easy' ? {
      hitHeatScale: NIGHT_1_ROAD_RISK.pursuit.easyHitHeatScale,
      hitHeatCap: NIGHT_1_ROAD_RISK.pursuit.hitHeatCap,
      landedHitHeat: view.night1EastRiderHit === 'ram' ? NIGHT_1_ROAD_RISK.pursuit.easyRamHeat
        : NIGHT_1_ROAD_RISK.pursuit.easyBoltHeat} : {}),
    // A Hard station rider can land repeated bolts. Keep the pot loss tied to
    // a real hit without charging the full speed shed by each bolt.
    ...(view.night1EastRiderHit === 'bolt' && view.difficulty === 'hard' ? {
      hitHeatCap: NIGHT_1_ROAD_RISK.pursuit.hardBoltHeatCap} : {}),
    grabLoss: (view.night1ScavengerGrabs?.length ?? 0) * NIGHT_1_ROAD_RISK.boneyard.grabHeat,
    bogLoss: bogged ? view.difficulty === 'easy' ? washRule.easyBogHeat : washRule.bogHeat : 0, ashLoss: ash.loss > 0
      ? view.difficulty === 'easy' ? deckAshHeat / 2 : step.escape ? NIGHT_1_BREAKOUT.ash : deckAshHeat : 0}, dt);
  pot = cooled.pot;
  const events = [...cooled.events, ...ash.events];
  if (pot.lumps < priorPot.lumps) {
    const cause = ash.loss > 0 ? 'Falling ash put out a lump in the pot.'
      : bogged ? 'A lump went grey while the car was stuck in the soft sand.'
        : view.night1SheetHit ? 'The door knocked a lump out of the pot.'
          : view.night1RiderHit ? 'A rider knocked a lump out of the pot.'
            : view.night1ScavengerGrabs?.length ? 'A scavenger shook a lump out of the pot.'
              : view.hitKmh > EMBER_RULE.hitFreeKmh ? 'A knock cost you a lump from the pot.' : null;
    if (cause) events.push({type: 'night1LumpLost', text: cause});
  }
  if (bogged) events.push({type: 'night1Cue', cue: 'world.ground.river-soft'});
  if (scoutSaw) events.push({type: 'night1ScoutSaw'});
  for (const id of view.night1ScavengerTakes ?? []) {
    if (!(pot.lumps > 0)) break;
    pot = {...pot, lumps: pot.lumps - 1, ember: pot.lumps > 1 ? pot.ember : 0, out: pot.lumps === 1};
    events.push({type: 'night1LumpLost', cue: 'story.ember.taken', text: 'A scavenger took a lump from the pot.', id});
  }
  if (coolingFast && !state.coolingFast) events.push({type: 'night1Cooling', cue: 'story.ember.cooling',
    text: 'Slow down. The pot is losing heat at this speed.'});
  const recoveryAnchor = state.recoveryAnchor ?? here;
  const moved = here && recoveryAnchor && gap(here, recoveryAnchor) >= 2;
  const brazier = night1BrazierAt(step, here);
  const stuckSeconds = moved || !here || view.onFoot || brazier ? 0 :
    (state.stuckSeconds ?? 0) + (view.night1RoadRunning === false ? 0 : dt);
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
const lampFoes = Object.freeze([
  {id: 'night-1-thrower-1', kind: 'ash-smotherer', guardsLamp: true},
  {id: 'night-1-thrower-2', kind: 'ash-thrower', guardsLamp: false},
]);

export function stepNight1Lamp(step, state, view, dt = 0) {
  const lamp = step.places[0];
  const elapsed = (state.elapsed ?? 0) + dt;
  const swing = view.brandSwing ? [{type: 'night1Cue', cue: 'world.brand.swing'}] : [];
  if (!step.attacked) {
    const outcome = stepBrand(step, state, view, dt);
    return {...outcome, state: {...outcome.state, elapsed},
      events: [...outcome.events, ...swing, ...(outcome.complete ? [{type: 'night1Lamp', held: true}] : [])]};
  }

  const starting = !state.defendersStarted;
  const foes = lampFoes.slice(0, step.ashEntries?.length ?? 0);
  const fighter = view.onFoot ? view.fighter : null;
  const here = !fighter?.knockedDown && fighter?.health !== 0 ? fighter?.position : null;
  const guard = foes.find(foe => foe.guardsLamp);
  const guardActor = view.ashMen?.find(actor => actor.id === guard?.id);
  const atFoot = footFightGap(at(guardActor), lamp.smotherFoot) < .02;
  const orders = Object.fromEntries(foes.map(foe => [foe.id, foe.guardsLamp
    ? (atFoot ? null : lamp.smotherFoot) : footFightGap(here, lamp.position) <= FIGHT.lamp.guardReach ? here : lamp]));
  const onPost = state.lamps?.[lamp.id] && atFoot ? {id: guard.id, useSolidId: lamp.useSolidId} : null;
  const fight = stepFootFight(state.brandAsh ?? createFootFight(foes),
    {...view, brandSeconds: state.brandSeconds, onPost}, orders, dt);
  const knockout = fight.events.some(event => event.type === 'footKnockout');
  const smothering = Boolean(!knockout && onPost && view.stunnedId !== guard.id && fight.state.men[guard.id]?.health > 0);
  const smotherSeconds = smothering ? (state.smotherSeconds ?? 0) + dt : 0;
  const smothered = smotherSeconds + 1e-9 >= FIGHT.lamp.smotherSeconds;
  const warmth = [step.hearth, ...(step.braziers ?? []),
    ...(state.lamps?.[lamp.id] && !smothering ? [lamp] : [])];
  const down = Boolean(fighter?.knockedDown || fight.health === 0);
  const prior = {...state, brandKnockdown: false};
  if (down) prior.brandSeconds = 0;
  const outcome = stepBrand({...step, ashEntries: []}, prior,
    {...view, onFoot: view.onFoot && !down, brandWarmth: {sources: warmth, reach: FIGHT.warmth.reach}, brandAshed: fight.brandAshed}, dt);
  // Finish putting the lamp out after the brand step so relighting starts on the next step.
  if (smothered) {
    outcome.state.lamps[lamp.id] = false;
    outcome.events.push({type: 'lampSmothered', id: lamp.id});
  }
  const health = warmFootFighter(fighter, fight.health, warmth, view.walkingGrid, dt);
  const healthChanged = health !== fighter?.health;
  // With nobody left to fight, the lamp is held: the player does not wait out the clock beside two fallen men.
  const held = knockout
    ? Boolean(state.lamps?.[lamp.id] && fight.state.men[guard?.id]?.health === 0)
    : Boolean(outcome.state.lamps[lamp.id]);
  if (knockout) outcome.state.lamps[lamp.id] = held;
  const clear = held && foes.length > 0 && foes.every(foe => fight.state.men[foe.id]?.health === 0);
  const clearSeconds = clear ? (state.clearSeconds ?? 0) + dt : 0;
  const complete = Boolean(knockout || elapsed + 1e-9 >= FIGHT.lamp.deadline ||
    clearSeconds + 1e-9 >= FIGHT.lamp.clearSeconds);
  const events = [...outcome.events, ...fight.events, ...swing];
  if (starting) events.push({type: 'night1Cue', cue: 'night.whistle'});
  if (knockout && state.brandSeconds > 0) events.push({type: 'brandOut'});
  if (smothering) events.push({type: 'lampSmothering', id: lamp.id, actorId: guard.id,
    position: lamp.position, seconds: smotherSeconds, duration: FIGHT.lamp.smotherSeconds,
    ...(state.smothering ? {} : {cue: 'night.lamp.gutter'})});
  if (complete) events.push({type: 'night1Lamp', held, ...(knockout && {carried: true})});
  const requests = [...outcome.requests];
  if (!complete) {
    requests.push(...fight.requests);
    if (starting) requests.push(...foes.map(({id, kind}, index) =>
      ({type: 'spawnBrandAsh', id, kind, from: step.ashEntries[index]})));
  }
  if (knockout || healthChanged) requests.push({type: 'footFightHealth', health: knockout ? 0 : health, knockout});
  return {complete, ...(knockout && {goto: 'carried-in'}), state: {...outcome.state, elapsed, defendersStarted: true,
    smothering: smothering && !smothered, smotherSeconds: smothered ? 0 : smotherSeconds, clearSeconds,
    brandAsh: fight.state}, events, requests};
}

export function night1HearthReachable(step, here, walkingGrid) {
  return canUseFrom(here, step.hearth, step.hearth.radius, walkingGrid);
}

export function stepNight1Hearth(step, state, view, dt) {
  if (step.lumps > 0 && (!(view.onFoot && night1HearthReachable(step, view.player?.position, view.walkingGrid)) ||
      (view.heldTool !== undefined && view.heldTool !== 'ember-pot')))
    return {state, complete: false, requests: [{type: 'marker', place: step.hearth}]};
  const elapsed = (state.elapsed ?? 0) + dt;
  const placed = Math.min(step.lumps, Math.floor(elapsed / .6));
  return {state: {elapsed, placed}, complete: placed === step.lumps, events: [], requests: []};
}
