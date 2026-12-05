import assert from 'node:assert/strict';
import {fireTaser} from '../src/taser.js';
import {bopHand} from '../src/bop-gun.js';

// Put the hand beside an existing actor for a single contact. Restore the
// player before advancing the job so its own car, escort and crew rules run.
export function stunActor(duel, actor, at = actor) {
  const state = duel.state, fighter = state.fighter;
  assert(state.footWeapons.belt);
  state.fighter = {...fighter, x:at.x + 1.1, y:at.y, z:at.z, yaw:-Math.PI / 2};
  const hand = bopHand(state.fighter);
  const length = Math.hypot(at.x - hand.x, at.z - hand.z);
  try {
    assert(fireTaser(duel, {x:(at.x-hand.x)/length, y:0, z:(at.z-hand.z)/length}));
  } finally {
    state.fighter = fighter;
  }
  const until = actor.taserUntil ?? state.arena?.worldJob?.taserStun?.until;
  assert.equal(until, state.stageTimeSec + 3, actor.id + ' receives the full stun');
  if (state.arena?.worldJob) assert.equal(state.arena.worldJob.taserStun.id, actor.id);
  return until;
}
