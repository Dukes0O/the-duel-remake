const hits = {
  footEnemyHit: ['brand', 3, 1, .72],
  footEnemyDown: ['down', 8, 2, 1.25],
  footPlayerHit: ['hurt', 2, 1, .60],
  carEnemyHit: ['car', 4, 1, 1.25],
  enemyWreck: ['wreck', 4, 0, 1.12],
};

export function fightImpact(event) {
  // A continuous flame leaves movement and attack clocks running until the finishing impact.
  if (event?.type === 'footEnemyHit' && event.cause === 'hand-flamer' && event.health > 0) return null;
  const hit = hits[event?.type];
  if (!hit) return null;
  const [kind, frames, pictureFrames, gain] = hit;
  return {kind, frames, pictureFrames, gain, id: event.id, position: event.position, ...(event.cause && {cause: event.cause})};
}

export function carFightEnabled(duel) {
  return duel.featureFlags?.enabled('fight-hit-feel') ||
    !!duel.state.arena?.worldJob && duel.featureFlags?.enabled('story-choices');
}

// Presentation time belongs to the app. A replay of the underlying rule sees exactly the same fixed steps.
export class FightStop {
  active(state) { return state === this.owner && this.remaining > 0; }
  request(state, impact) {
    if (this.owner !== state) { this.owner = state; this.remaining = 0; this.cooldown = 0; this.afterSounds = []; this.holdingWreck = false; }
    const seconds = Math.min(10, impact.frames) / 60;
    if (impact.kind === 'wreck' && seconds > 0) this.holdingWreck = true;
    if (!(seconds > this.remaining)) return;
    const simultaneous = this.remaining > 0;
    this.show = !!impact.pictureFrames && (simultaneous ? this.show : this.cooldown <= 0);
    if (this.show) this.cooldown = 1;
    this.hit = impact;
    this.remaining = seconds;
    this.elapsed = 0;
  }
  picture(state, reducedMotion) {
    return !reducedMotion && this.active(state) && this.show && this.elapsed < this.hit.pictureFrames / 60
      ? this.hit : null;
  }
  consume(state, dt, release) {
    if (state !== this.owner) return dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.active(state)) return dt;
    const held = Math.min(this.remaining, dt);
    this.remaining -= held;
    this.elapsed += held;
    if (this.remaining < 1e-9) { this.remaining = 0; this.holdingWreck = false; release(this.hit); }
    return dt - held;
  }
}
