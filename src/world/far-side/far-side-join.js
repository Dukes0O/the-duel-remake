// FAR-REGION: the join between the Scablands and the Far Side (docs/story/the-far-side.md, sections 2 and 6). Pure: no DOM,
// no Three.js, nothing from src/app.js.
//
// The story's tunnel is about 1,200 m. The first 120 m are a real tube bored into the southern Ridge, the last 120 m a real tube
// out of the Teeth on the Far Side, and the middle is a dark stretch with ring lamps where the game changes maps. Here:
//
// - The Scablands tube starts at the first face south of `mabel-portal` (the ground rising the bore's full height, 6 m, within
//   12 m of the head, MACHINE-BORER's rule; docs/MACHINES.md section 6) and runs 400 m south, falling 1 in 10 so that it stays
//   under the gully between the Ridge and the wall.
// - The Far Side tube runs 400 m north from `far-portal` into the Teeth, climbing 1 in 10, so that a car going south falls
//   1 in 10 on both sides of the join.
// - A connector, never driven, joins the two, because a bore is one chain of tubes (src/world/ground-tunnels.js).
// - Each tube's join is 120 m in from its mouth. A car past the Scablands join is moved to the same place past the Far Side's,
//   and the other way, by one fixed offset (`offset`). Nothing else about it changes: heading, speed, spin, armour, dents.
//   The jump is a whole number of the lining's 14 m lamp spacing, so the lamps stand where they stood.
//
// The Far Side's frame is placed so that its tube and the Scablands' are one straight line in plan, south of the wall and
// outside the drawn land (src/world/far-side/far-side-region.js reads `origin` from here).
import {LAND} from '../scablands-names.js';
import {scablandsHeightAt} from '../scablands-height.js';
import {FAR_LAND, farPlace} from './far-side-land.js';

const freeze = Object.freeze;
export const JOIN = freeze({radius: 3, grade: .1, tubeM: 400, joinM: 120, face: 6, faceWithin: 12,
  // Where the Far Side's frame is sought: its middle this far south of mabel-portal, give or take what the lamps need.
  // The lining's lamp spacing (TUNNEL_LAMP_EVERY in src/world/tunnel-look.js, which draws and so cannot be imported here;
  // tools/test-far-region.mjs checks the two agree).
  originFromPortal: 1920, lampEvery: 14});
// The tube's floor is 0.55 of its radius below its centre (the borer's rule).
const centreAbove = JOIN.radius * .55;
// How far the bore's floor climbs between a car and the camera behind it (the wide camera stands 16 m back). The camera's
// test for the bore allows this much (src/camera-clearance.js, raiseScablandsCamera; src/render3d.js passes it).
export const FAR_CAMERA_RISE = JOIN.grade * 17;

// The first face south of a point on the Scablands: where the floor (the lowest of the bore's left edge, middle and right
// edge) has ground at least `face` metres higher within `faceWithin` metres ahead, at all three.
export function findScablandsFace(from, heightAt = scablandsHeightAt, {limit = 900, step = .5} = {}) {
  const r = JOIN.radius;
  for (let ahead = 0; ahead <= limit; ahead += step) {
    const z = from.z + ahead;
    const floor = Math.min(heightAt(from.x - r, z), heightAt(from.x, z), heightAt(from.x + r, z));
    if ([-r, 0, r].every(dx => heightAt(from.x + dx, z + JOIN.faceWithin) - floor >= JOIN.face))
      return freeze({x: from.x, z, y: heightAt(from.x, z)});
  }
  throw new RangeError('No face south of the portal within reach.');
}

const length3 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

function layout(originZ, mouth) {
  const x = mouth.x, slope = Math.hypot(1, JOIN.grade);
  const scablandsEnd = {x, y: mouth.y - JOIN.tubeM * JOIN.grade, z: mouth.z + JOIN.tubeM};
  const farMouthLocal = farPlace('far-portal');
  const farMouth = {x, y: FAR_LAND.mouthFloor, z: originZ + farMouthLocal.z};
  const farEnd = {x, y: farMouth.y + JOIN.tubeM * JOIN.grade, z: farMouth.z - JOIN.tubeM};
  const past = (JOIN.tubeM - JOIN.joinM) * slope;
  return {scablandsEnd, farMouth, farEnd, jump: past + length3(scablandsEnd, farEnd) + past};
}

// The Far Side's middle: the place nearest `originFromPortal` south of mabel-portal at which the jump is a whole number of
// lamp spacings, so that the lining's lamps and plates stand where they stood.
function solveOrigin(mouth) {
  const portal = LAND.at('mabel-portal');
  const first = portal.z + JOIN.originFromPortal, want = Math.ceil(layout(first, mouth).jump / JOIN.lampEvery) * JOIN.lampEvery;
  let low = first, high = first + 200;
  for (let i = 0; i < 80; i++) {
    const middle = (low + high) / 2;
    if (layout(middle, mouth).jump < want) low = middle; else high = middle;
  }
  return (low + high) / 2;
}

function buildJoin() {
  const portal = LAND.at('mabel-portal');
  const mouth = findScablandsFace(portal);
  const originZ = solveOrigin(mouth);
  const {scablandsEnd, farMouth, farEnd, jump} = layout(originZ, mouth);
  const floorAt = (from, metres, fall) => ({x: from.x, y: from.y - fall * metres * JOIN.grade, z: from.z + metres});
  const joinScablands = floorAt(mouth, JOIN.joinM, 1);
  const joinFar = floorAt(farMouth, -JOIN.joinM, 1);
  const centre = point => freeze({x: point.x, y: point.y + centreAbove, z: point.z});
  const offset = freeze({x: joinFar.x - joinScablands.x, y: joinFar.y - joinScablands.y, z: joinFar.z - joinScablands.z});
  return freeze({
    radius: JOIN.radius, grade: JOIN.grade, joinM: JOIN.joinM, jumpM: jump,
    origin: freeze({x: mouth.x, z: originZ}),
    scablands: freeze({mouth: freeze({...mouth}), end: freeze(scablandsEnd), join: freeze(joinScablands)}),
    farSide: freeze({mouth: freeze(farMouth), end: freeze(farEnd), join: freeze(joinFar)}),
    offset,
    // The bore as one chain, as src/world/ground-tunnels.js takes it: centre points, open at both mouths.
    segments: freeze([
      freeze({start: centre(mouth), end: centre(scablandsEnd), radius: JOIN.radius, startOpen: true}),
      freeze({start: centre(scablandsEnd), end: centre(farEnd), radius: JOIN.radius}),
      freeze({start: centre(farEnd), end: centre(farMouth), radius: JOIN.radius, endOpen: true}),
    ]),
  });
}
export const FAR_JOIN = buildJoin();

/** A fresh copy of the bore's segments, for a course (src/course.js setGroundTunnels). */
export function farSideTunnelSegments() {
  return FAR_JOIN.segments.map(segment => ({start: {...segment.start}, end: {...segment.end}, radius: segment.radius,
    ...(segment.startOpen === undefined ? {} : {startOpen: segment.startOpen}),
    ...(segment.endOpen === undefined ? {} : {endOpen: segment.endOpen})}));
}

// Inside one of the tubes, between its join and its far end: the floor there, given how far along it is.
function insideTube(x, z, feet, tube, from, to) {
  if (Math.abs(x - tube.mouth.x) >= JOIN.radius) return false;
  if (z < Math.min(from, to) || z > Math.max(from, to)) return false;
  const floor = tube.mouth.y - (z - tube.mouth.z) * JOIN.grade;
  return !Number.isFinite(feet) || feet > floor - 2 && feet < floor + JOIN.radius * 1.5;
}

/**
 * Where the join sends a car at world (x, z) with its feet at `feet`: null where it stays, or
 * {to: 'far-side' or 'scablands', offset: {x, y, z}} to be added to its position.
 */
export function joinMove(x, z, feet, join = FAR_JOIN) {
  if (insideTube(x, z, feet, join.scablands, join.scablands.join.z, join.scablands.end.z) && z > join.scablands.join.z)
    return {to: 'far-side', offset: join.offset};
  if (insideTube(x, z, feet, join.farSide, join.farSide.end.z, join.farSide.join.z) && z < join.farSide.join.z)
    return {to: 'scablands', offset: {x: -join.offset.x, y: -join.offset.y, z: -join.offset.z}};
  return null;
}
