// The live Night 1 job owns these targets. The car's usual combat rules can
// query them without knowing about conversations, the pot or the road choice.
export function night1Combat(duel) {
  const arena = duel.state?.arena;
  const world = arena?.mode === 'world-job' && arena.worldJob;
  return world?.night1 && !world.settled && !arena.result &&
    duel.featureFlags?.enabled('story-choices') === true ? world : null;
}

export function night1Barricades(duel) {
  const world = night1Combat(duel);
  const job = world?.job;
  return (job?.steps[job.stepIndex]?.barriers ?? []).filter(barrier =>
    barrier.breakable && !job.stepState.burntBarricades?.includes(barrier.id));
}

export function night1BarrierBody(barrier) {
  return {...barrier.position, shape: 'box', heading: barrier.heading,
    halfX: barrier.halfWidth, halfZ: barrier.halfDepth, height: barrier.height};
}

// A blast reaches the closest point of the box, including its vertical span.
export function night1BarrierDistance(at, barrier) {
  const {x, y, z} = barrier.position;
  const dx = at.x - x, dz = at.z - z;
  const sin = Math.sin(barrier.heading), cos = Math.cos(barrier.heading);
  return Math.hypot(Math.max(0, Math.abs(dx * cos - dz * sin) - barrier.halfWidth),
    Math.max(0, y - at.y, at.y - y - barrier.height),
    Math.max(0, Math.abs(dx * sin + dz * cos) - barrier.halfDepth));
}

export function night1BoltTarget(duel, origin, heading, range, {includeRaiders = true} = {}) {
  const aim = {x: Math.sin(heading), z: Math.cos(heading)};
  const candidates = [
    ...night1Barricades(duel).map(barrier => ({...barrier.position, y: barrier.position.y + barrier.height / 2})),
    ...(includeRaiders ? duel.state.raids?.zones ?? [] : []).flatMap(zone => zone.raiders).filter(raider => !raider.knockedDown)
      .map(raider => ({x: raider.x, y: raider.y + .9, z: raider.z})),
  ];
  let closest = null, distance = range;
  for (const target of candidates) {
    const dx = target.x - origin.x, dz = target.z - origin.z, gap = Math.hypot(dx, dz);
    if (gap > 3 && gap < distance && (dx * aim.x + dz * aim.z) / gap >= Math.cos(Math.PI / 15)) {
      closest = target;
      distance = gap;
    }
  }
  return closest;
}
