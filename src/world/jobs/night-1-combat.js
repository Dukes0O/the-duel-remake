// The live Night 1 job owns these targets. The car's usual combat rules can
// query them without knowing about conversations, the pot or the road choice.
export function night1Combat(duel) {
  const arena = duel.state?.arena;
  const world = arena?.mode === 'world-job' && arena.worldJob;
  return world?.night1 && !world.settled && !arena.result &&
    duel.featureFlags?.enabled('story-choices') === true ? world : null;
}

export function night1BridgeBodies(duel) {
  const job = night1Combat(duel)?.job;
  return (job?.steps[job.stepIndex]?.barriers ?? []).map(bank => ({...bank.position,
    shape: 'box', heading: bank.heading, halfX: bank.halfWidth, halfZ: bank.halfDepth, height: bank.height}));
}

// A chase can begin on either side of a bank. Route through its open half
// before resuming the direct chase, including when the target doubles back.
export function night1BridgeLaneGoal(step, from, goal) {
  if (!step?.bridge) return goal;
  const {x, z, exitX: tx, exitZ: tz} = step.bridgeAsh;
  const along = p => (p.x - x) * tx + (p.z - z) * tz;
  const across = p => (p.x - x) * tz - (p.z - z) * tx;
  const start = along(from), span = along(goal) - start;
  if (Math.abs(span) < 1 || Math.abs(across(from)) > 12) return goal;
  const direction = Math.sign(span);
  const banks = direction > 0 ? step.barriers : step.barriers.toReversed();
  for (const bank of banks) {
    const station = along(bank.position), ahead = (station - start) * direction;
    if (ahead < -4 || ahead > Math.min(55, Math.abs(span))) continue;
    const side = -Math.sign(across(bank.position));
    const atBank = across(from) + (across(goal) - across(from)) * Math.max(0, ahead) / Math.abs(span);
    if (across(from) * side >= 2 && atBank * side >= 3) continue;
    const pass = station + (across(from) * side >= 2 ? 7 : -9) * direction;
    return {...goal, x: x + pass * tx + side * 4.5 * tz, z: z + pass * tz - side * 4.5 * tx};
  }
  return goal;
}

export function night1BoltTarget(duel, origin, heading, range) {
  const aim = {x: Math.sin(heading), z: Math.cos(heading)};
  const candidates = (duel.state.raids?.zones ?? []).flatMap(zone => zone.raiders).filter(raider => !raider.knockedDown);
  let closest = null, distance = range;
  for (const target of candidates) {
    const dx = target.x - origin.x, dz = target.z - origin.z, gap = Math.hypot(dx, dz);
    if (gap > 3 && gap < distance && (dx * aim.x + dz * aim.z) / gap >= Math.cos(Math.PI / 15)) {
      closest = {x: target.x, y: target.y + .9, z: target.z};
      distance = gap;
    }
  }
  return closest;
}
