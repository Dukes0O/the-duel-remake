import {canUseFrom} from '../jobs/steps/reach.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';

const grounded = point => point.y == null ? {...point, y: scablandsSurfaceHeightAt(point.x, point.z)} : point;

export function onFootWithinReach(view, point, radius, useSolidId) {
  const from = view.fighter?.position ?? view.player?.position ?? view.player;
  if (!view.onFoot || !from || !point || Math.hypot(from.x - point.x, from.z - point.z) > radius) return false;
  return !view.walkingGrid || canUseFrom(grounded(from), {position: grounded(point), useSolidId}, radius, view.walkingGrid);
}
