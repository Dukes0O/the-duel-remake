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
