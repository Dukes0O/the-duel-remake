// Steps by distance (PEOPLE-MOTION-CREW, Kyle 8 December 2026). A person walks up to WALK_SPEED_LIMIT and runs above it
// (the 'sprint' movement, or 'haul' with a load in both hands). One cycle of the walk or the run carries a person the
// stride the rig measured from that person's own leg and wrote on the skeleton (tools/blender/crew_gait.py); one cycle
// of the turn on the spot turns the person that many radians. The game moves people at the speeds its rules set, and these counters move the feet by the
// distance and the turn actually drawn, so a foot on the ground keeps still in the world at any speed.
export const WALK_SPEED_LIMIT = 2; // metres a second: GAIT.walkSpeedLimit in tools/people-limits.mjs
const LEAP = 2;                    // metres between two drawn frames: a cut or a jump back in a replay, not a step
const TURN_HOLD = .2;              // seconds a turn on the spot still shows after the heading last changed

// The strides a body's file carries ({walk, sprint, haul, turn}), or null for a file made before they were measured.
export function gaitOf(scene) {
  let found = null;
  scene?.traverse?.(node => { if (!found && node.userData?.gait) found = node.userData.gait; });
  return found && found.walk > 0 && found.sprint > 0 ? found : null;
}

export const footClip = speed => speed > WALK_SPEED_LIMIT ? 'sprint' : 'walk';

// A person holding a load in both hands (src/hold-pose.js HOLDS with two grips) runs shorter and keeps the knees
// under it.
const TWO_HANDED = new Set(['crate', 'crates', 'panels', 'whistler', 'bonnet']);
export const haulClip = (clip, hold, gait) =>
  clip === 'sprint' && TWO_HANDED.has(hold) && gait?.haul > 0 ? 'haul' : clip;

export function createSteps() {
  return {key: undefined, x: 0, z: 0, yaw: 0, time: 0, phase: 0, turn: 0, turnedAt: -Infinity};
}

// Count the steps one person has taken up to the place drawn now, in the movement `clip` the figure is drawn in.
// `phase` is how far the person is through a walking or running cycle; `turn`, through a turning one.
export function countSteps(steps, key, x, z, yaw, time, gait, clip) {
  if (steps.key !== key || !(time >= steps.time)) {
    const same = steps.key === key;
    Object.assign(steps, {key, x, z, yaw, time, phase: same ? steps.phase : 0, turn: same ? steps.turn : 0,
      turnedAt: -Infinity});
    return steps;
  }
  const moved = Math.hypot(x - steps.x, z - steps.z);
  const stride = clip === 'sprint' || clip === 'haul' ? gait?.[clip] : gait?.walk;
  if (moved < LEAP && stride > 0) steps.phase = (steps.phase + moved / stride) % 1;
  const turned = Math.atan2(Math.sin(yaw - steps.yaw), Math.cos(yaw - steps.yaw));
  if (Math.abs(turned) > 1e-6 && Math.abs(turned) < 1) {
    if (gait?.turn > 0) steps.turn = ((steps.turn + turned / gait.turn) % 1 + 1) % 1;
    steps.turnedAt = time;
  }
  steps.x = x; steps.z = z; steps.yaw = yaw; steps.time = time;
  return steps;
}

export const turningOnTheSpot = (steps, time) => time - steps.turnedAt < TURN_HOLD;
