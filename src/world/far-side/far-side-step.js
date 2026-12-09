// FAR-REGION: the Far Side at run time: opening it for a drive, and the join that moves a car between the two tubes
// (docs/story/the-far-side.md, section 6; the design on docs/board/cards/FAR-REGION.md). Pure: no DOM, no Three.js, nothing
// from src/app.js.
//
// Only a world job that asks for the Far Side (`farSide: true`) opens it, and only while the switch `far-side-open` is on
// (src/game.js). With the switch off nothing here runs: no mark, no bore, no join.
import {farSideTunnelSegments, joinMove} from './far-side-join.js';
import {FAR_SIDE_MARK, FAR_SIDE_SWITCH, inFarSide} from './far-side-region.js';
import {getScablandsOpenMarks, scablandsActorFeet, setScablandsOpenMarks} from '../scablands-ground.js';

const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

/** True when this arena event opens the Far Side: the switch is on, the venue is the Scablands and the job asks for it. */
export function farSideWanted(flags, venue, job) {
  return !!venue?.scablands && job?.farSide === true && flags?.enabled?.(FAR_SIDE_SWITCH) === true;
}

/**
 * Opens the Far Side on a Scablands course made with tunnels enabled: its mark (so the ground there is the Far Side's) and then
 * the bore (whose mouths cut that ground, so the mark comes first).
 */
export function openFarSide(course) {
  setScablandsOpenMarks([...getScablandsOpenMarks(), FAR_SIDE_MARK]);
  course.farSide = true;
  course.setGroundTunnels(farSideTunnelSegments());
  return course;
}

// A car's heights in the world: moved with it, so that its feet stay the same height above the tube's floor.
const HEIGHTS = ['groundHeight', 'prevGroundHeight', '_jumpY'];

/** Moves a car (the player's state or an opponent) across the join if it is past one. Returns the move, or null. */
export function moveCarAcross(course, car) {
  if (course?.farSide !== true || !car) return null;
  const at = course.worldAt(car.s, car.lateral);
  const move = joinMove(at.x, at.z, scablandsActorFeet(car, NaN));
  if (!move) return null;
  const heading = course.at(car.s).heading + (car.headingError || 0);
  const to = course.nearest(at.x + move.offset.x, at.z + move.offset.z, car.s);
  car.s = car.prevS = to.s;
  car.lateral = car.prevLateral = to.lateral;
  car.headingError = wrap(heading - course.at(to.s).heading);
  for (const key of HEIGHTS) if (Number.isFinite(car[key])) car[key] += move.offset.y;
  return move;
}

/** Moves a person on foot ({x, y, z}) across the join if they are past one. Returns the move, or null. */
export function moveFighterAcross(course, fighter) {
  if (course?.farSide !== true || !Number.isFinite(fighter?.x) || !Number.isFinite(fighter?.z)) return null;
  const move = joinMove(fighter.x, fighter.z, fighter.y);
  if (!move) return null;
  fighter.x += move.offset.x; fighter.z += move.offset.z;
  if (Number.isFinite(fighter.y)) fighter.y += move.offset.y;
  return move;
}

/**
 * One step of the join for a world job on a course with the Far Side open. Whoever the player is (the car, or a person on
 * foot) is moved if they are past a join; the count and the last offset are kept on the state (`farSideJoin`), so that the
 * camera can move by the same offset (src/render3d.js), and an event says so. The rain's region is set while the player is
 * in the Far Side (src/render/rain-regions.js reads `weatherRegion` first).
 */
export function stepFarSideJoin(duel) {
  const {state, course} = duel;
  if (course?.farSide !== true) return null;
  const move = state.onFoot ? moveFighterAcross(course, state.fighter) : moveCarAcross(course, state);
  if (move) {
    const count = (state.farSideJoin?.count ?? 0) + 1;
    state.farSideJoin = {count, to: move.to, offset: {...move.offset}, at: state.stageTimeSec ?? 0};
    duel.emit?.({farSideJoin: {to: move.to, offset: {...move.offset}, count}});
  }
  const at = state.onFoot && state.fighter ? state.fighter : course.worldAt(state.s, state.lateral);
  if (inFarSide(at.x, at.z)) state.weatherRegion = 'far-side';
  else if (state.weatherRegion === 'far-side') delete state.weatherRegion;
  return move;
}
