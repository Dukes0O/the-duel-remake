import {isHeld, NO_HOLDS} from '../../world/open/holds.js';
import {sees} from '../../world/scablands-ways.js';
import {distanceBetween} from './cast.js';
import {firstBeat} from './thread-rule.js';
import {ROAD_NET} from '../../world/scablands-road.js';

export const SMOKE_HEIGHT = 95;
export const FLARE_HEIGHT = 55;
export const isFresh = (thread, record, night) => night - record.began < (thread.sign.lastsNights ?? (thread.sign.kind === 'thing' ? Infinity : 1));
export function signRecord(thread, record, world) {
  if (!thread.sign.again) return record;
  const latest = world.open.journal.findLast(row => row.type === 'thread' && row.key === thread.id && row.after?.beat === firstBeat(thread));
  return latest ? {...record, began: latest.night} : record;
}
export function isSignAlive(thread, record, night) {
  if (!isFresh(thread, record, night)) return false;
  if (thread.sign.kind === 'smoke') return true;
  return !record.end && record.beat === firstBeat(thread);
}

export function liveSigns(threads, {world, holds = NO_HOLDS, view = {}, placeAt,
  contextCall = () => undefined, signFor = thread => thread.sign}) {
  if (isHeld(holds, 'signs')) return [];
  return threads.flatMap(thread => {
    const record = world.open.threads[thread.id], sign = signFor(thread);
    if (!record || !isSignAlive(thread, signRecord(thread, record, world), world.ledger.night) || (sign.part && sign.part !== (view.partOfDay ?? 'day'))) return [];
    const at = placeAt(sign.at, record.cast);
    const roadIds = sign.kind === 'lights' ? thread.notes?.sign?.seenFromRoads : undefined;
    const call = contextCall(thread, world);
    return [{id: thread.id, sign, at, ...(call ? {call} : {}), ...(roadIds && {roadIds}),
      ...(sign.points ? {points: sign.points.map(key => placeAt(thread.id + ':' + key, record.cast)).filter(Boolean)} : {})}];
  });
}

function witnessStranger(entry, view) {
  const player = view.player?.position ?? view.player;
  return !!view.onFoot && (entry.points ?? [entry.at]).some(point =>
    distanceBetween(player, point) <= (entry.sign.seenWithin ?? 2.5));
}

// A notice is read on foot at the board, where the person who pinned it is still standing.
function witnessNotice({sign, at}, view) {
  const player = view.player?.position ?? view.player;
  return !!view.onFoot && !!at && distanceBetween(player, at) <= (sign.seenWithin ?? 6);
}

// Tracks lie on the ground: seen from the car or on foot, close enough to make out, for three seconds. Tracks that run
// in a line name its length (`along`, metres from their spot along the spot's heading), and are made out from beside any
// part of it (ASH-WAGON-FIXES).
function nearestTrack(at, along, player) {
  if (!(along > 0) || !Number.isFinite(at.heading)) return at;
  const dx = Math.sin(at.heading), dz = Math.cos(at.heading);
  const share = Math.max(0, Math.min(along, (player.x - at.x) * dx + (player.z - at.z) * dz));
  return {x: at.x + dx * share, z: at.z + dz * share};
}
export function witnessTracks({sign, at}, view, elapsed, dt) {
  const player = view.onFoot ? view.player?.position ?? view.player : view.carPosition ?? view.player?.position ?? view.player;
  const near = at && player ? nearestTrack(at, sign.along, player) : null;
  const visible = !!near && distanceBetween(player, near) <= (sign.seenWithin ?? 60) &&
    sees(player, near, {heightAt: view.signHeightAt ?? view.missionHeightAt, eye: view.onFoot ? 1.6 : 2.5, target: .4, step: 8});
  const seconds = visible ? elapsed + dt : 0;
  return {seconds, witnessed: seconds >= 3 - 1e-9};
}

export function witnessSign(entry, view, elapsed, dt) {
  if (!entry) return {seconds: 0, witnessed: false};
  const {id, sign, at} = entry;
  const player = view.player?.position ?? view.player;
  if (sign.kind === 'words') return {seconds: 0, witnessed: (view.jobEvents ?? []).some(event =>
    event.type === 'talkChoice' && event.id === `${id}/heard-sign`)};
  if (sign.kind === 'stranger') return {seconds: 0, witnessed: witnessStranger(entry, view)};
  if (sign.kind === 'notice') return {seconds: 0, witnessed: witnessNotice(entry, view)};
  if (sign.kind === 'tracks') return witnessTracks(entry, view, elapsed, dt);
  const inRange = !at || distanceBetween(player, at) <= (sign.seenWithin ?? Infinity);
  if (sign.kind === 'call') return witnessCall(entry, view, inRange);
  if (sign.kind === 'wreckage') return witnessWreckage(entry, view, elapsed, dt);
  if (sign.kind === 'lights') return witnessLights(entry, view, elapsed, dt);
  if (sign.kind === 'thing') return witnessThing(entry, view, elapsed, dt);
  if (sign.kind === 'flare') {
    const visible = inRange && at && player &&
      sees(player, at, {heightAt: view.signHeightAt ?? view.missionHeightAt, eye: view.onFoot ? 1.6 : 2.5, target: FLARE_HEIGHT});
    const seconds = visible ? elapsed + dt : 0;
    return {seconds, witnessed: seconds >= 1 - 1e-9};
  }
  if (sign.kind !== 'smoke' || !at || !player || !inRange) return {seconds: 0, witnessed: false};
  const visible = sees(player, at, {heightAt: view.missionHeightAt, eye: view.onFoot ? 1.6 : 2.5, target: SMOKE_HEIGHT * .7});
  const seconds = visible ? elapsed + dt : 0;
  return {seconds, witnessed: seconds >= 3 - 1e-9};
}

export function witnessThing({sign, at}, view, elapsed, dt) {
  const player = view.player?.position ?? view.player;
  const visible = player && at && distanceBetween(player, at) <= (sign.seenWithin ?? Infinity) &&
    sees(player, at, {eye: view.onFoot ? 1.6 : 2.5, target: sign.targetHeight ?? (sign.at?.checkpoint ? 2.8 : 24), heightAt: view.signHeightAt ?? view.missionHeightAt});
  const seconds = visible ? elapsed + dt : 0;
  return {seconds, witnessed: seconds >= 3 - 1e-9};
}


export function lightsVisible({sign, at, roadIds}, player, {onFoot, missionHeightAt} = {}) {
  if (!at || !player || distanceBetween(player, at) > (sign.seenWithin ?? Infinity)) return false;
  if (roadIds && !roadIds.includes(ROAD_NET.nearest(player.x, player.z)?.road.id)) return false;
  return sees(player, at, {eye: onFoot ? 1.6 : 2.5, target: 2.2, heightAt: missionHeightAt, step: 20});
}

export function witnessLights(entry, view, elapsed, dt) {
  const visible = lightsVisible(entry, view.player?.position ?? view.player, view);
  const seconds = visible ? elapsed + dt : 0;
  return {seconds, witnessed: seconds >= 3 - 1e-9};
}

function witnessCall({at, call}, view, inRange) {
  if (!call) return {seconds: 0, witnessed: inRange};
  // A call held by a fight nearby is heard once the player has gone from it (OPEN-T-ROAD-SECOND-DRIVE).
  if (call.held) return {seconds: 0, witnessed: false};
  const car = view.carPosition;
  const witnessed = !!car && !view.onFoot && (call.anywhere || view.onRoad === true && !!at &&
    distanceBetween(at, car) <= call.range && sees(at, car, {
      heightAt: view.signHeightAt ?? view.missionHeightAt, eye: 5, target: 2.5, step: 12,
    }));
  return {seconds: 0, witnessed};
}

export function witnessWreckage({sign, at}, view, elapsed, dt) {
  const car = view.carPosition ?? view.player?.position ?? view.player;
  const visible = !view.onFoot && at && car && distanceBetween(car, at) <= sign.seenWithin &&
    sees(car, at, {heightAt: view.signHeightAt ?? view.missionHeightAt, eye: 2.5, target: 6.6, step: 8});
  const seconds = visible ? elapsed + dt : 0;
  return {seconds, witnessed: seconds >= 3 - 1e-9};
}
