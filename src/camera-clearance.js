import {scablandsActorHeightAt, scablandsDeckRoofAt, scablandsSurfaceHeightAt} from './world/scablands-ground.js';

// Keep the landing in sight during a fall, then return to the usual view in half a second.
export function scablandsLandingCamera(course, position, target, car, heading, back, height, airHeight, airborne, blend, dt, groundAt) {
  if (!course.def?.scablands) return 0;
  const next = airHeight > 3 ? 1 : airborne ? blend : Math.max(0, blend - Math.max(0, dt) / .5);
  if (!next) return 0;
  const sin = Math.sin(heading), cos = Math.cos(heading);
  const x = car.x + sin * 20, z = car.z + cos * 20;
  const ground = groundAt(x, z);
  position.x += (car.x - sin * back - position.x) * next;
  position.z += (car.z - cos * back - position.z) * next;
  position.y += (Math.max(position.y, car.y + height) - position.y) * next;
  position.y = Math.max(position.y, car.y);
  target.x += (x - target.x) * next;
  target.y += (ground - target.y) * next;
  target.z += (z - target.z) * next;
  return next;
}

// FAR-REGION: in a narrow bore (a tube of `radius` metres or less, such as the Far Side's 6 m one) the chase and wide cameras
// come in closer and lower, over `seconds`, so that the car is seen from behind rather than from above (the first look: in the
// 6 m bore the usual chase camera stood close under the roof and the car read tall and boxy; round 2: 6.2 m back and 2.45 m up,
// the car hid the mouth ahead, so it stands a little farther and higher). `back` and `height` are each
// camera's in the bore, metres behind the car and above its feet; `tall` is for the monster trucks.
export const NARROW_BORE = Object.freeze({radius: 3.5, seconds: .6,
  chase: Object.freeze({back: 7, height: 2.8}), wide: Object.freeze({back: 9.5, height: 3.1}),
  tallChase: Object.freeze({back: 8.2, height: 3.3}), tallWide: Object.freeze({back: 11, height: 3.6})});
/** True when the car stands in a narrow bore. */
export function inNarrowBore(tunnels, car, feet) {
  if (!Number.isFinite(feet) || typeof tunnels?.tubeAt !== 'function') return false;
  const bore = tunnels.tubeAt(car, feet, .6);
  return !!bore && bore.tube.radius <= NARROW_BORE.radius;
}
/** How far the narrow bore's camera has come in (0 to 1) after `dt` seconds, moving toward `wanted`. */
export const stepNarrowBore = (share, wanted, dt) =>
  Math.max(0, Math.min(1, share + (wanted ? 1 : -1) * Math.max(0, dt) / NARROW_BORE.seconds));
/** The camera's `back` (negative: behind) and `height` with the narrow bore's share mixed in. The driver's seat is unchanged. */
export function narrowBoreChase(mode, tall, share, back, height) {
  const close = mode === 'chase' ? (tall ? NARROW_BORE.tallChase : NARROW_BORE.chase) : mode === 'wide' ? (tall ? NARROW_BORE.tallWide : NARROW_BORE.wide) : null;
  if (!close || !(share > 0)) return {back, height};
  const t = share * share * (3 - 2 * share);
  return {back: back + (-close.back - back) * t, height: height + (close.height - height) * t};
}

// Keep the camera over the visible ground, while using the car's floor under a roof.
// `rise` (FAR-REGION): how far a sloped bore's floor may climb between the car and the camera behind it. The Far Side's bore
// falls 1 in 10, so 8.7 m behind a car going down it the floor is 0.87 m above the car's feet. Without it the camera there is
// not in the bore and stands on the hill above. Nothing else passes it.
export function raiseScablandsCamera(course, position, car, feet, drawnHeightAt, rise = 0) {
  if (!course.def?.scablands || !Number.isFinite(feet) || !drawnHeightAt) return false;
  const tunnels = course.groundTunnels;
  const carBore = tunnels?.tubeAt(car, feet, .6);
  const cameraBore = carBore && (tunnels.tubeAt(position, feet, .6) ?? (rise > 0 ? tunnels.tubeAt(position, feet, .6 + rise) : null));
  let ground;
  if (cameraBore) {
    ground = cameraBore.floor;
  } else {
    ground = drawnHeightAt(position.x, position.z);
    // On a deck the drawn river bed is below the car's actual floor.
    if (!Number.isFinite(scablandsDeckRoofAt(position.x, position.z, feet)))
      ground = Math.max(ground, scablandsActorHeightAt(position.x, position.z, feet));
  }
  if (!Number.isFinite(ground) || position.y >= ground + 1.2) return false;
  position.y = ground + 1.2;
  return true;
}

// Keep the chase view on the car's floor. Ordinary ground keeps its old path.
export function constrainScablandsCamera(course, position, car, feet) {
  if (!course.def?.scablands || !Number.isFinite(feet)) return false;
  let changed = false;
  const tunnels = course.groundTunnels;
  const bore = tunnels?.tubeAt(car, feet, .6);
  if (bore && Math.abs(tunnels.groundAt(car, feet, scablandsSurfaceHeightAt(car.x, car.z)) - bore.floor) < 1e-6) {
    const start = {x: car.x, y: feet, z: car.z};
    const end = {x: position.x, y: feet, z: position.z};
    const limited = tunnels.constrainMotion(start, end, .3);
    if (limited.hit) { position.x = limited.position.x; position.z = limited.position.z; changed = true; }
    const atCamera = tunnels.tubeAt(position, feet, .6);
    if (atCamera && position.y > atCamera.ceiling - .3) {
      position.y = atCamera.ceiling - .3; changed = true;
    }
  }
  const roof = scablandsDeckRoofAt(position.x, position.z, feet);
  if (position.y > roof - .3) { position.y = roof - .3; changed = true; }
  return changed;
}

// The tunnel roof is an elliptical arch above 3.6 m vertical side walls.
// Apply this after camera damping as well as to its target: otherwise a tall
// camera can interpolate through the roof on the first frame inside a portal.
export function constrainTunnelCamera(course,position,referenceS){
  if(!course.features.tunnels.length)return false;
  const frame=course.nearest(position.x,position.z,referenceS),tunnel=course.tunnelAt(frame.s,frame.lateral);
  if(!tunnel)return false;
  const ratio=Math.min(.995,Math.abs(frame.lateral)/tunnel.width);
  const floor=tunnel.flatRoof?course.groundAt(frame.s,0).y:course.at(frame.s).y;
  // The accepted Gallery retains its visible arched lining beneath the kit.
  // Keep the camera below both roofs without changing ordinary arch arithmetic.
  const ceiling=tunnel.flatRoof
    ?Math.min(floor+tunnel.height,course.at(frame.s).y+3.6+(tunnel.height-3.6)*Math.sqrt(1-ratio*ratio))-.45
    :floor+(3.6+(tunnel.height-3.6)*Math.sqrt(1-ratio*ratio))-.45;
  if(position.y<=ceiling)return false;
  position.y=ceiling;return true;
}

// Return a new chase-camera position with the actual target in clear view.
// Simulation obstacle bounds are read only; the renderer wires this after damping.
function sightlineHit(start,end,box) {
  const cs=Math.cos(box.heading||0),sn=Math.sin(box.heading||0);
  const local=p=>({x:(p.x-box.x)*cs-(p.z-box.z)*sn,y:p.y,z:(p.x-box.x)*sn+(p.z-box.z)*cs});
  const a=local(start),b=local(end),low=box.minY??box.y,high=box.maxY??(box.y+box.height);
  if(![box.halfX,box.halfZ,low,high].every(Number.isFinite))return false;
  let enter=0,leave=1;
  for(const[key,min,max]of[['x',-box.halfX,box.halfX],['y',low,high],['z',-box.halfZ,box.halfZ]]){
    const delta=b[key]-a[key];
    if(Math.abs(delta)<1e-9){if(a[key]<min||a[key]>max)return false;continue;}
    let near=(min-a[key])/delta,far=(max-a[key])/delta;
    if(near>far)[near,far]=[far,near];
    enter=Math.max(enter,near);leave=Math.min(leave,far);
    if(enter>leave)return false;
  }
  return leave>1e-6&&enter<1-1e-6;
}
export function clearCameraSightline(course,position,target,referenceS) {
  const original={...position};
  const blockers=(course.features?.obstacles??[]).filter(row=>row.barrier||row.tunnelWall||row.kitSolid||row.trackWall);
  const blocked=p=>blockers.some(row=>sightlineHit(target,p,row));
  if(!blocked(original))return original;
  const rise=Math.max(1,Math.hypot(position.x-target.x,position.z-target.z)*.25);
  for(let step=1;step<=20;step++){
    const share=1-step/20;
    const candidate={...position,x:target.x+(position.x-target.x)*share,
      z:target.z+(position.z-target.z)*share,y:position.y+rise*(1-share)};
    if(course.features?.tunnels?.length)constrainTunnelCamera(course,candidate,referenceS);
    if(!blocked(candidate))return candidate;
  }
  throw new Error('Camera target has no clear sightline through solid bounds.');
}

// Keep the forward aim unless the actual body falls outside the native frustum.
// Return an existing input; projection and both targets remain read only.
export function selectCameraAim(projected,forward,body) {
  const inside=[projected.x,projected.y,projected.z].every(Number.isFinite)&&
    Math.abs(projected.x)<=1&&Math.abs(projected.y)<=1&&projected.z>=-1&&projected.z<=1;
  return inside?forward:body;
}

// Keep the standing camera above any solid it would otherwise occupy.
export function raiseCameraOutOfSolids(position, solids) {
  for (const solid of solids) {
    const dx = position.x - solid.x, dz = position.z - solid.z;
    const cos = Math.cos(solid.heading || 0), sin = Math.sin(solid.heading || 0);
    const x = dx * cos - dz * sin, z = dx * sin + dz * cos;
    if (Math.abs(x) <= solid.halfX + .3 && Math.abs(z) <= solid.halfZ + .3 &&
        position.y >= solid.y - .3 && position.y <= solid.y + solid.height + .3)
      position.y = solid.y + solid.height + .3;
  }
}
