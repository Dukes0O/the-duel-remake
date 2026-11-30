import {nearestIronLineDistance, sampleIronLine} from '../../world/iron-line.js';

export const homeMuleJob = world => world.definition.id === 'open-roam' && world.open?.parts.home?.on
  ? world.open.parts.home.collectionWork?.recoveryJob ?? world.open.parts.home.muleWork?.job : null;

export function prepareHomeMuleControls(duel, world, input) {
  const job = homeMuleJob(world), step = job?.steps[job.stepIndex];
  if (step?.kind !== 'drivetrain') return false;
  const state = duel.state;
  world.mulePark ??= {s: state.s, lateral: state.lateral, headingError: state.headingError, onFoot: state.onFoot};
  state.onFoot = false;
  if (state.footTransition) { state.footTransition.heldSeconds = 0; state.footTransition.needsRelease = true; }
  Object.assign(world.controls, {throttle: input.throttle ?? 0, brake: input.brake ?? 0});
  Object.assign(input, {throttle: 0, brake: 0, steer: 0, boost: false});
  state.speedMph = 0; state.pushVelocity = 0;
  return true;
}

export function applyHomeMuleRequest(duel, world, request) {
  if (request.type === 'muleRailEnd') {
    world.actors = world.actors.filter(a => !a.train);
    if (world.mulePark) {
      Object.assign(duel.state, world.mulePark, {speedMph: 0, pushVelocity: 0});
      world.mulePark = null;
    }
    if (request.at) {
      const near = duel.course.nearest(request.at.x, request.at.z);
      Object.assign(duel.state, {s: near.s, lateral: near.lateral, headingError: 0, onFoot: false, groundHeight: request.at.y});
    }
    world.muleRoofRide = null;
    return true;
  }
  if (request.type === 'muleRecover') {
    const s = duel.state;
    s.armor = s.maxArmor; s.combatWrecking = false; s.combatWreckTimer = 0;
    if (s.fighter) Object.assign(s.fighter, {health: s.fighter.maxHealth, knockedDown: false, knockdownRemaining: 0});
    return true;
  }
  return false;
}

export function syncHomeMuleRail(duel, world) {
  const job = homeMuleJob(world), step = job?.steps[job.stepIndex];
  if (!step) { world.muleRoofRide = null; return; }
  const state = duel.state, train = world.actors.find(a => a.train), rule = job.stepState;
  if (step.kind === 'drivetrain' && train && !state.onFoot) {
    const near = duel.course.nearest(train.position.x, train.position.z, state.s);
    Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral,
      headingError: Math.atan2(Math.sin(train.position.heading - duel.course.at(near.s).heading), Math.cos(train.position.heading - duel.course.at(near.s).heading)),
      speedMph: train.speed * 2.236936, groundHeight: train.position.y});
  }
  if (step.kind !== 'board' || !state.onFoot || !state.fighter) return;
  const fighter = state.fighter;
  if (rule.stage === 'roof') {
    const old = world.muleRoofRide;
    if (old && train) {
      const at = nearestIronLineDistance(step.path, {...fighter, y: fighter.y - 3.5}).metres;
      const from = sampleIronLine(step.path, at), to = sampleIronLine(step.path, at + (rule.trainMetres ?? 0) - old.metres);
      fighter.x += to.x - from.x; fighter.z += to.z - from.z;
    } else {
      const plate = train?.roofPlates?.[rule.index ?? 0];
      if (plate) Object.assign(fighter, plate.position);
    }
    const at = nearestIronLineDistance(step.path, fighter).metres;
    fighter.y = fighter.groundY = sampleIronLine(step.path, at).y + 3.5;
    Object.assign(fighter, {airHeight: 0, verticalSpeed: 0});
    world.muleRoofRide = {metres: rule.trainMetres ?? 0};
  } else if (world.muleRoofRide) {
    const near = duel.course.nearest(fighter.x, fighter.z, fighter.s);
    fighter.y = fighter.groundY = near.y; world.muleRoofRide = null;
  }
}
