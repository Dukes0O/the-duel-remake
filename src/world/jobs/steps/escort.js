import {pathShare} from '../furnace-sightings.js';
import {GAS_LOAD_RULE, gasLoadMeeting, gasLoadBlocks, gasLoadRaids, gasLoadFlash, gasLoadPlug, gasLoadCheckpoint, gasLoadRestart, gasLoadResult} from '../gas-load-rule.js';

// Raids on an escort (docs/board/cards/RUN-GAS.md, "Raids on an escort"). A step may carry `ambushes`: [{id, place, count}].
//   - When the truck comes within AMBUSH_ALERT_METRES of an ambush's place, its raiders appear (a spawnWave request).
//   - Once the truck is AMBUSH_GONE_METRES past it along the road, raiders still standing give up (a clearWave request).
//   - When the truck rests and restarts, the ambushes ahead of the place she restarts from are put back in place.
// Easy has one raider fewer in every ambush, never fewer than one. Everything here comes from the truck's place and the
// step's own state; there is no randomness. The raiders' damage to the truck is applied by the job mode (world-job.js).
export const AMBUSH_ALERT_METRES = 160;
export const AMBUSH_GONE_METRES = 60;
export const AMBUSH_WEAR_METRES = 30;
// The player's car knocks an ambush raider down when it moves at this speed (m/s) or more and its centre is this close (m).
export const AMBUSH_RUN_DOWN_MPS = 4;
export const AMBUSH_RUN_DOWN_METRES = 2.2;
// After a rest Big Bess has at least this much health (she keeps more if she had more when the stretch began).
export const REST_HEALTH_MINIMUM = 60;
// No ambush stands closer than this to the start of the road, measured along it.
export const AMBUSH_MIN_FROM_START_METRES = 180;
// Health a raider still standing within AMBUSH_WEAR_METRES takes off the truck every second.
export const AMBUSH_WEAR_PER_SECOND = Object.freeze({easy: 1.5, medium: 5, hard: 7});

const at = place => place?.position ?? place;

// EVERBURN-PLAY-FIXES, "An escort starts beside what it escorts": the player's car starts this far behind the truck's first
// place and this far to her right, facing along her road, so the truck is in the first picture. `heading` is the game's own
// (the direction of travel is (sin, cos)); her right-hand side is (-cos, sin).
export const ESCORT_START_BEHIND_METRES = 10;
export const ESCORT_START_RIGHT_METRES = 6;
// `along` is how far down her road her own start stands (a road that begins at the well starts her past the well's box, fourth round).
export function escortCarStart(path, behind = ESCORT_START_BEHIND_METRES, right = ESCORT_START_RIGHT_METRES, along = 0) {
  const from = at(path[0]), to = at(path[1]), length = Math.hypot(to.x - from.x, to.z - from.z);
  const forwardX = (to.x - from.x) / length, forwardZ = (to.z - from.z) / length, tenth = value => Math.round(value * 10) / 10;
  const baseX = from.x + forwardX * along, baseZ = from.z + forwardZ * along;
  return Object.freeze({x: tenth(baseX - forwardX * behind - forwardZ * right), z: tenth(baseZ - forwardZ * behind + forwardX * right),
    heading: Math.atan2(forwardX, forwardZ)});
}

// EVERBURN-PLAY-FIXES, fourth round: where the escorted truck herself starts when her road begins inside a solid. Both gas roads and the
// battle begin at the Everburn well, whose derrick box she would stand in. She starts `along` metres down her first piece instead, on the
// road and facing along it; her pathIndex is 1 from the first tick, so she drives on to her second place and never back to the well.
// A rest and restart on her first stretch puts her back here, not in the derrick.
export const ESCORT_TRUCK_START_ALONG_METRES = 36;
export function escortTruckStart(path, along = ESCORT_TRUCK_START_ALONG_METRES) {
  const from = at(path[0]), to = at(path[1]), length = Math.hypot(to.x - from.x, to.z - from.z), tenth = value => Math.round(value * 10) / 10;
  return Object.freeze({id: 'big-bess-start', radius: 3, position: Object.freeze({x: tenth(from.x + (to.x - from.x) / length * along), y: 0,
    z: tenth(from.z + (to.z - from.z) / length * along)})});
}

// How far along `path` the point `place` lies (the nearest point of the road to it), and the road's unit direction there.
export function alongPath(path, place) {
  const points = (path ?? []).map(at), point = at(place);
  let walked = 0, best = {metres: 0, gap: Infinity, direction: {x: 0, z: 1}};
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x, dz = points[i].z - points[i - 1].z, length = Math.hypot(dx, dz);
    if (length > 0) {
      const t = Math.max(0, Math.min(1, ((point.x - points[i - 1].x) * dx + (point.z - points[i - 1].z) * dz) / (length * length)));
      const gap = Math.hypot(point.x - (points[i - 1].x + dx * t), point.z - (points[i - 1].z + dz * t));
      if (gap < best.gap) best = {metres: walked + length * t, gap, direction: {x: dx / length, z: dz / length}};
    }
    walked += length;
  }
  return best;
}

// How far along `path` its place number `index` lies.
export function metresAtPlace(path, index) {
  const points = (path ?? []).map(at);
  let walked = 0;
  for (let i = 1; i <= Math.min(index, points.length - 1); i++) walked += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  return walked;
}

// NIGHT-5-ROADS: an escort step may carry `roadWatch: {behindLineId, behindAgainLineId, ridersLineId, ridersAgainLineId}` (only the last night's East
// Road does). The car more than ROAD_WATCH_AHEAD_METRES ahead of the truck along her road gets one line and the road's marker
// moved back to her (and, far ahead, called back again: ROAD_WATCH_FAR_METRES), and gives the marker up when it is within ROAD_WATCH_BACK_METRES of her again. Riders standing on her
// (`view.ridersOnTruck`, kept by the job mode) get a line the first time each group reaches her, and the marker on them while
// they are on her: she is losing health now, so that mark wins.
export const ROAD_WATCH_AHEAD_METRES = 150;
export const ROAD_WATCH_BACK_METRES = 90;
// NIGHT-5-LAST-NIGHT-MENDS item 4: a car that keeps going (more than ROAD_WATCH_FAR_METRES ahead of her) is called back again every
// ROAD_WATCH_AGAIN_SECONDS (`behindAgainLineId`), so that it is turned round long before the road's end, where Bess is lost behind it
// and her stretch starts again 1.5 km back.
export const ROAD_WATCH_FAR_METRES = 300;
export const ROAD_WATCH_AGAIN_SECONDS = 20;
function stepRoadWatch(step, state, view, truck, requests, dt = 0) {
  const watch = step.roadWatch, next = {};
  const riders = (view.ridersOnTruck ?? []).filter(rider => Number.isFinite(rider.x) && Number.isFinite(rider.z));
  const markerAt = (id, name, x, z, radius) => { requests[1] = {type: 'marker', place: {id, name, position: {x, y: 0, z}, radius}}; };
  if (riders.length) {
    const said = state.ridersSaid ?? [], fresh = riders.filter(rider => !said.includes(rider.key));
    if (fresh.length) {
      next.ridersSaid = [...said, ...new Set(fresh.map(rider => rider.key))];
      requests.push({type: 'say', lineId: said.length ? watch.ridersAgainLineId : watch.ridersLineId, urgent: true});
    }
    markerAt('riders-on-truck', 'The riders on Big Bess', riders.reduce((sum, rider) => sum + rider.x, 0) / riders.length,
      riders.reduce((sum, rider) => sum + rider.z, 0) / riders.length, 14);
  }
  const car = view.player?.position;
  if (car && truck?.position) {
    const lead = alongPath(step.path, car).metres - pathShare(truck.position, truck.pathIndex, step.path).metres;
    const behind = state.trucksBehind === true ? lead > ROAD_WATCH_BACK_METRES : lead > ROAD_WATCH_AHEAD_METRES;
    next.trucksBehind = behind;
    if (behind && state.trucksBehind !== true) requests.push({type: 'say', lineId: watch.behindLineId, urgent: true});
    // Far ahead: the line again after ROAD_WATCH_AGAIN_SECONDS, and every ROAD_WATCH_AGAIN_SECONDS while the car is still that far.
    const far = watch.behindAgainLineId && lead > ROAD_WATCH_FAR_METRES;
    let farSeconds = far ? (state.farSeconds ?? 0) + dt : 0;
    if (far && farSeconds + 1e-9 >= ROAD_WATCH_AGAIN_SECONDS) {
      requests.push({type: 'say', lineId: watch.behindAgainLineId, urgent: true});
      farSeconds = 0;
    }
    next.farSeconds = farSeconds;
    if (behind && !riders.length) markerAt('big-bess', 'Big Bess', truck.position.x, truck.position.z, 10);
  }
  return next;
}

export const ambushRaiders = (ambush, difficulty) => difficulty === 'easy' ? Math.max(1, ambush.count - 1) : ambush.count;

function stepAmbushes(step, state, view, truck, requests) {
  const ambushes = step.ambushes ?? [];
  const next = {};
  if (!ambushes.length || !truck?.position) return next;
  let spawned = [...(state.spawned ?? [])], gone = [...(state.gone ?? [])];
  const along = pathShare(truck.position, truck.pathIndex, step.path).metres;
  for (const ambush of ambushes) {
    const where = alongPath(step.path, ambush.place).metres, place = at(ambush.place);
    if (spawned.includes(ambush.id)) {
      if (!gone.includes(ambush.id) && along >= where + AMBUSH_GONE_METRES) {
        gone.push(ambush.id);
        requests.push({type: 'clearWave', key: `ambush:${ambush.id}`});
      }
    } else if (along < where + AMBUSH_GONE_METRES && Math.hypot(truck.position.x - place.x, truck.position.z - place.z) <= AMBUSH_ALERT_METRES) {
      spawned.push(ambush.id);
      const direction = alongPath(step.path, ambush.place).direction;
      requests.push({type: 'spawnWave', ambush: true, key: `ambush:${ambush.id}`, n: ambushRaiders(ambush, view.difficulty),
        at: ambush.place, direction});
      if (step.raidLineId && !state.raidSaid && !next.raidSaid) {
        next.raidSaid = true;
        requests.push({type: 'say', lineId: step.raidLineId});
      }
    }
  }
  return {...next, spawned, gone};
}

export function stepEscort(step, state, view, dt = 0) {
  if (step.gasLoad) {
    state = {gas: GAS_LOAD_RULE.start, holes: GAS_LOAD_RULE.startHoles, ...state};
    const meeting = gasLoadMeeting(step, state, view);
    if (meeting) return meeting;
    state = {...state, gasLoaded: true};
  }
  const actors = view.actors ?? [];
  const truck = actors.find(actor => actor.id === step.actorId);
  const lessonHurt = step.measureGas && (state.lessonHurt === true || (truck && truck.health < step.health));
  const lesson = lessonHurt ? {lessonHurt: true} : {};
  // TOWN-JOBS-2: a truck that can be stolen (`stolen: {belowHealth, lineId, goto}`). Hurt that badly, the raiders stop her and take
  // her: the step ends there and the job goes on at the step `goto` names (a chase). Such a truck never rests.
  if (step.stolen && truck && (state.stolen === true || (truck.health ?? 100) <= step.stolen.belowHealth)) {
    const clear = (step.ambushes ?? []).filter(ambush => (state.spawned ?? []).includes(ambush.id) && !(state.gone ?? []).includes(ambush.id))
      .map(ambush => ({type: 'clearWave', key: `ambush:${ambush.id}`}));
    return {state: {...state, stolen: true, gone: [...(state.spawned ?? [])]}, complete: true, goto: step.stolen.goto, closingLines: [],
      events: state.stolen ? [] : [{type: 'escortStolen', actorId: step.actorId, cue: 'raider.warning', result: {kind: 'escort', stolen: true}}],
      requests: [{type: 'follow', path: step.path, speed: 0}, ...(state.stolen ? [] : [...clear, {type: 'say', lineId: step.stolen.lineId}])]};
  }
  if (!step.gasLoad && truck && (truck.health ?? 1) <= 0) {
    // Rests are counted for the stretch she is on (the place she is heading for), so a run can never loop for ever (RUN-GAS).
    const stretch = String(truck.pathIndex ?? 1);
    if (!state.rested) return { state: { ...lesson, rested: true, restLeft: step.restSeconds ?? 0, stretchRests: {...(state.stretchRests ?? {}), [stretch]: (state.stretchRests?.[stretch] ?? 0) + 1} }, events: [{ type: 'rest', actorId: step.actorId }], requests: [{ type: 'say', lineId: step.restLineId }, { type: 'follow', path: step.path, speed: 0 }] };
    const restLeft = state.restLeft ?? 0;
    if (restLeft > 0) return { state: { restLeft: Math.max(0, restLeft - dt) }, complete: false, events: [], requests: [{ type: 'follow', path: step.path, speed: 0 }] };
    // The stretch starts again from the last place she reached; its ambush, and every ambush ahead of it, is back in place.
    const requests = [{ type: 'follow', path: step.path, speed: step.speed }, { type: 'marker', place: step.path?.[0] }];
    const from = metresAtPlace(step.path, Math.max(0, (truck.pathIndex ?? 1) - 1));
    const spawned = [], gone = [], gaveUp = [...(state.gaveUp ?? [])];
    // Rested twice on this stretch: the raiders at this stretch's ambush (and any still standing behind it) give up as she sets off
    // for the third time, and do not come back.
    const to = metresAtPlace(step.path, Math.min(truck.pathIndex ?? 1, (step.path?.length ?? 1) - 1));
    const giveUp = (state.stretchRests?.[stretch] ?? 0) >= 2;
    let gaveUpNow = false;
    for (const ambush of step.ambushes ?? []) {
      const where = alongPath(step.path, ambush.place).metres, wasSpawned = (state.spawned ?? []).includes(ambush.id), wasGone = (state.gone ?? []).includes(ambush.id);
      // In the battle (a step with a furnace) the furnace can finish her after she has passed an ambush, so an ambush on this
      // stretch that she had already passed gives up too; without that she would meet it again on every restart for ever.
      if (giveUp && where <= to + 1e-6 && (!wasGone || step.furnaceActor && where >= from - 1e-6)) {
        if (wasSpawned) requests.push({type: 'clearWave', key: `ambush:${ambush.id}`});
        spawned.push(ambush.id); gone.push(ambush.id); gaveUpNow = true;
      } else if (where < from - 1e-6 && wasSpawned) { spawned.push(ambush.id); if (wasGone) gone.push(ambush.id); }
      else if (wasSpawned) requests.push({type: 'clearWave', key: `ambush:${ambush.id}`});
    }
    if (gaveUpNow && step.giveUpLineId && !gaveUp.includes(stretch)) { gaveUp.push(stretch); requests.push({type: 'say', lineId: step.giveUpLineId}); }
    return { state: { ...lesson, rested: false, restLeft: 0, spawned, gone, gaveUp }, restart: true, events: [{ type: 'restarted', actorId: step.actorId }, ...(gaveUpNow ? [{type: 'ambushGaveUp', actorId: step.actorId}] : [])], requests };
  }
  // A missing truck is still being spawned. Never let an absent objective
  // count as a successful escort.
  const requests = [{ type: 'follow', path: step.path, speed: step.speed }, { type: 'marker', place: step.destination }];
  if (!truck) return {state, complete: false, requests};
  if (step.gasLoad) {
    const restart = gasLoadRestart(step, state);
    if (restart) return restart;
  }
  if (step.gasLoad && (truck.atDestination === true || truck.atDestination === undefined && truck.pathProgress >= 1)) {
    const result = state.gasArrivalResult ?? gasLoadResult(state.gas);
    requests[0].speed = 0;
    return {state:{...state, gasArrivalResult:result}, complete:true, requests,
      events:state.gasArrivalResult ? [] : [{type:'gasArrived', ...result}]};
  }
  let blockEvents = [];
  if (step.gasLoad) {
    const truckAlong = pathShare(truck.position, truck.pathIndex, step.path).metres;
    const blocks = gasLoadBlocks(step, state, view, truckAlong, dt);
    state = gasLoadCheckpoint(step, state, blocks.state, truckAlong);
    requests[0].speed = blocks.speed;
    const raids = gasLoadRaids(step, state, view, truck,
      pathShare(truck.position, truck.pathIndex, step.path).share, dt);
    const flash = gasLoadFlash(step, raids.state, view, truck, dt);
    const restart = gasLoadRestart(step, flash.state);
    if (restart) return {...restart, events:[...blocks.events, ...raids.events, ...flash.events, ...restart.events]};
    const plug = gasLoadPlug(step, flash.state, blocks.speed, dt);
    state = plug.state;
    requests[0].speed = plug.speed;
    requests.push(...raids.requests, ...flash.requests, ...plug.requests);
    blockEvents = [...blocks.events, ...raids.events, ...flash.events, ...plug.events];
  }
  const ambushState = stepAmbushes(step, state, view, truck, requests);
  const watchState = step.roadWatch ? stepRoadWatch(step, state, view, truck, requests, dt) : {};
  const complete = truck.atDestination === true || (truck.atDestination === undefined && truck.pathProgress >= 1);
  // A step with `arrival` closes with Moss's line for how Big Bess comes in (whole or hurt), then any extra lines it names.
  const arrival = complete ? step.arrival : null;
  // FIELD-BATTLE-ASH: the battle closes on Auntie Solder's line for how it ended, as the step saw it the moment Big Bess arrived:
  // the furnace dead ('won') or still rolling ('arrived'). The ending is kept in the step's state so that a door broken while the
  // line plays cannot change it.
  let ending = state.ending ?? null;
  if (arrival?.battle) {
    const furnace = actors.find(actor => actor.id === arrival.battle.furnaceId);
    ending ??= furnace && (furnace.health ?? 1) <= 0 ? 'won' : 'arrived';
  }
  const closingLines = arrival?.battle ? [...(ending === 'won' ? arrival.battle.wonLineIds : arrival.battle.arrivedLineIds)] :
    arrival ? [(truck.health ?? 0) >= arrival.hurtBelow ? arrival.wholeLineId : arrival.hurtLineId, ...(arrival.thenLineIds ?? [])] : null;
  let gasMeasured = state.gasMeasured;
  if (complete && step.measureGas && !gasMeasured) {
    const health = Math.max(0, Math.min(step.health, truck.health));
    if (Number.isFinite(health)) {
      gasMeasured = true;
      const tank = step.plated ? step.health - (step.health - health) / 2 : health;
      blockEvents.push({type: 'routineGasArrived', load: Math.floor(step.measureGas * tank / step.health), clean: !lessonHurt});
    }
  }
  return { state: {...state, ...ambushState, ...watchState, ...lesson, ...(gasMeasured ? {gasMeasured} : {}), ...(ending ? {ending} : {})}, complete, requests, events: blockEvents, ...(closingLines ? {closingLines} : {}) };
}
