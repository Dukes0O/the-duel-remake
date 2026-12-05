import {canUseFrom, canTalkFrom} from '../jobs/steps/reach.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';

const grounded = point => point.y == null ? {...point, y: scablandsSurfaceHeightAt(point.x, point.z)} : point;

export function onFootWithinReach(view, point, radius, useSolidId) {
  return within(view, point, radius, useSolidId, canUseFrom);
}

export function onFootWithinTalk(view, point, radius, speaker) {
  const target = view.walkingGrid?.personPosition?.(speaker) ?? view.peopleGrid?.walkPose?.(speaker)?.position ??
    view.people?.find(person => person.id === speaker)?.position ?? point;
  return within(view, target, radius, speaker, canTalkFrom);
}

function within(view, point, radius, useSolidId, clear) {
  const from = view.fighter?.position ?? view.player?.position ?? view.player;
  if (!view.onFoot || !from || !point || Math.hypot(from.x - point.x, from.z - point.z) > radius) return false;
  return !view.walkingGrid || clear(grounded(from), {position: grounded(point), useSolidId}, radius, view.walkingGrid);
}

// Ratchet's interactions have authored planar ranges and separate checks for
// floors. Use the same hand or speech ray while preserving those envelopes.
export function townClearLine(view, from, point, owner, speech = false) {
  if (!view.walkingGrid) return true;
  if (!point || !from) return false;
  const at = (speech ? view.peopleGrid?.walkPose?.(owner)?.position : null) ?? point;
  return (speech ? canTalkFrom : canUseFrom)(grounded(from), {position: grounded(at), useSolidId: owner}, Infinity, view.walkingGrid);
}
