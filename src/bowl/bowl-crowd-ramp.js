// BOWL-TOW, insane mode only: the dirt ramp against the stand wall, and the rivals that follow the driver up
// it. The ramp is part of the course only in an insane night (course.def.bowlCrowdRamp), so an ordinary night's
// ground, walls and world signature are the ones it always had. Fixed step, from state alone. It imports nothing,
// because the course reads it while it is being built.

// The Crush Straight, at its head, before the Pit Gate. Lap distance `s`, offsets towards the stands.
export const BOWL_CROWD_RAMP = Object.freeze({
  s: 148, halfWidth: 3, flank: 1.5, from: 16, to: 22.9, height: 3.2, footMph: 25,
});

// How many rivals may be following the driver at once.
export const BOWL_CLIMB_MOST = Object.freeze({easy: 1, medium: 2, hard: 3});

const clamp01 = value => Math.max(0, Math.min(1, value));
const smooth = value => { const t = clamp01(value); return t * t * (3 - 2 * t); };

export function crowdRampHeight(ramp, phase, off) {
  if (off <= ramp.from || off > ramp.to) return 0;
  const across = (Math.abs(phase - ramp.s) - ramp.halfWidth) / ramp.flank;
  if (across >= 1) return 0;
  const up = (off - ramp.from) / (ramp.to - ramp.from);
  return ramp.height * up * (across <= 0 ? 1 : 1 - smooth(across));
}

// The stretch of stand wall and fence that is open at the ramp's head.
export const crowdRampGap = ramp => ({s: ramp.s, width: ramp.halfWidth * 2});

const onRamp = (ramp, phase, lateral) => Math.abs(phase - ramp.s) <= ramp.halfWidth + ramp.flank &&
  lateral > ramp.from && lateral <= ramp.to;

// A truck that reaches the foot at 25 mph or more goes over the top; a slower one rolls back down.
// A rival goes up only while it is following the driver.
export function stepCrowdRamp(duel, truck, dt) {
  const ramp = duel.course.features.bowl?.crowdRamp;
  if (!ramp || truck.combatWrecking || truck.bowlTowed || truck.airborne) return;
  const phase = duel.course.phase(truck.s);
  if (!onRamp(ramp, phase, truck.lateral)) {
    if (truck.lateral <= ramp.from) truck.bowlRampPass = truck.bowlRollBack = false;
    return;
  }
  const player = truck === duel.state;
  if ((truck.prevLateral ?? truck.lateral) <= ramp.from)
    truck.bowlRampPass = Math.abs(truck.speedMph) >= ramp.footMph && (player || !!truck.bowlClimb);
  else if (truck.prevLateral > ramp.to) truck.bowlRampPass = true;
  if (truck.bowlRampPass) return;
  if (truck.lateral > ramp.from + (ramp.to - ramp.from) * .45) truck.bowlRollBack = true;
  if (!truck.bowlRollBack) return;
  truck.speedMph = Math.sign(truck.speedMph) * Math.max(0, Math.abs(truck.speedMph) - 60 * dt);
  truck.pushVelocity = -7;
}

const point = (duel, s, off) => duel.course.worldAt(s, off);
const placeOf = (duel, actor) => point(duel, actor.s, actor.lateral);

// Called once a fixed step in Last Truck Rolling: who is following the driver, and where each follower is.
export function stepClimbers(duel, night) {
  const state = duel.state, outside = duel.course.features.bowl.outside, ramp = duel.course.features.bowl.crowdRamp;
  if (!ramp) return;
  const event = night.event;
  const up = state.lateral > outside.wall && state.lateral <= outside.back;
  // The driver has gone up the ramp: only then may a rival follow. A rival never goes up first.
  if (up && state.bowlRampPass) event.climbed = true;
  if (!up && state.lateral <= ramp.from) event.climbed = false;
  const most = BOWL_CLIMB_MOST[night.cpuDifficulty] ?? BOWL_CLIMB_MOST.medium;
  let following = state.opponents.filter(truck => truck.bowlClimb && truck.bowlClimb !== 'descend').length;
  event.rivals.forEach((entry, index) => {
    const truck = state.opponents[index], participant = state.arena.participants[index + 1];
    if (!truck) return;
    if (entry.out) { truck.bowlClimb = null; return; }
    if (!truck.bowlClimb) {
      // Thrown up there with the driver on the floor, it has its own way back: down the ramp.
      const stranded = !up && !truck.airborne && truck.lateral > outside.wall && truck.lateral <= outside.back &&
        duel.course.groundAt(truck.s, truck.lateral).y > ramp.height - 1;
      if (stranded) truck.bowlClimb = 'descend';
      else if (event.climbed && up && following < most && participant.targetId === 'player') { truck.bowlClimb = 'approach'; following++; }
      return;
    }
    const phase = duel.course.phase(truck.s), at = placeOf(duel, truck);
    if (truck.bowlClimb === 'approach') {
      if (!up) { truck.bowlClimb = null; return; }
      const start = point(duel, ramp.s, ramp.from - 9);
      if (Math.hypot(at.x - start.x, at.z - start.z) < 6) truck.bowlClimb = 'climb';
    } else if (truck.bowlClimb === 'climb') {
      if (truck.lateral > outside.wall + .5) truck.bowlClimb = 'terrace';
      else if (truck.bowlRollBack || Math.abs(phase - ramp.s) > ramp.halfWidth + ramp.flank + 6) truck.bowlClimb = up ? 'approach' : null;
    } else if (truck.bowlClimb === 'terrace') {
      if (!up) truck.bowlClimb = 'descend';
    }
    if ((truck.bowlClimb === 'descend' || truck.bowlClimb === 'terrace') && truck.lateral <= ramp.from) truck.bowlClimb = null;
  });
}

// Where a following rival steers. fixedLine keeps the pilot from turning away from the stand wall.
export function climbGoal(duel, actor, goal) {
  const state = duel.state, ramp = duel.course.features.bowl?.crowdRamp;
  if (!ramp || !actor.bowlClimb) return goal;
  const top = point(duel, ramp.s, ramp.to + 5), start = point(duel, ramp.s, ramp.from - 9);
  if (actor.bowlClimb === 'approach') return {x: start.x, z: start.z, speedMph: 28, boost: false};
  if (actor.bowlClimb === 'climb') return {x: top.x, z: top.z, speedMph: 34, boost: false, fixedLine: true};
  if (actor.bowlClimb === 'terrace') {
    const at = placeOf(duel, state);
    return {x: at.x, z: at.z, speedMph: goal.speedMph, boost: false, fixedLine: true};
  }
  // Far round the stands, it follows them to the ramp rather than aiming across the wall.
  const length = duel.course.length, behind = ramp.s - duel.course.phase(actor.s);
  const gap = ((behind % length) + length * 1.5) % length - length / 2;
  if (actor.lateral > ramp.to && Math.abs(gap) > 8) {
    const next = point(duel, actor.s + Math.sign(gap) * 10, ramp.to + 5);
    return {x: next.x, z: next.z, speedMph: 26, boost: false, fixedLine: true};
  }
  const mouth = point(duel, ramp.s, ramp.to);
  const here = placeOf(duel, actor);
  const near = Math.hypot(here.x - mouth.x, here.z - mouth.z) < 5 || actor.lateral <= ramp.to;
  const aim = near ? start : mouth;
  // Slow at the head of the ramp: a truck coming along the stands too fast swings past the gap.
  return {x: aim.x, z: aim.z, speedMph: actor.lateral > ramp.to - 2 ? 12 : 26, boost: false, fixedLine: true};
}
