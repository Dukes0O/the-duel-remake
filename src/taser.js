import {bopHand, firstFootContact} from './bop-gun.js';
import {interruptCpuCrewAttack} from './crew-gear/cpu-crews.js';
import {FOOT_FIGHT_RULE} from './world/jobs/foot-fight-rule.js';

const rule = FOOT_FIGHT_RULE.taser;

export function taserCharge(belt, now) {
  if (belt.taserFiredAt == null) return 1;
  return Math.max(0, Math.min(1, (now - belt.taserFiredAt) / rule.rechargeSeconds));
}

export function fireTaser(duel, direction) {
  const {state} = duel, belt = state.footWeapons.belt, now = state.stageTimeSec;
  if (taserCharge(belt, now) < 1) return false;
  belt.taserFiredAt = now;
  const from = bopHand(state.fighter);
  const end = {x:from.x+direction.x*rule.reach, y:from.y+direction.y*rule.reach, z:from.z+direction.z*rule.reach};
  const person = firstFootContact(duel, from, end, rule.reach)?.person;
  if (person) {
    const {actor,kind} = person, world = state.arena?.worldJob;
    const until = now + rule.stunSeconds;
    if (world) world.taserStun = {id:actor.id, until};
    // Walking-grid people belong to the course. Their stun stays in this outing.
    if (kind !== 'friend' && kind !== 'town-enemy') actor.taserUntil = until;
    if (kind === 'crew' || kind === 'hostile-crew') interruptCpuCrewAttack(duel, actor);
  }
  duel.emit({arenaTell:{id:'taser.spark', cue:'taser.spark', position:from}});
  return true;
}
