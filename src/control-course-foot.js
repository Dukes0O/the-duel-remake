import {COMBAT_TUNING} from './wasteland-tuning.js';
import {crewRpgTiming} from './crew-gear/signature.js';
import {createFighter} from './onfoot.js';
import {stepFootTransition} from './onfoot-transition.js';
import {footItemRaised, footRocketCapacity, heldFootItem} from './onfoot-weapons.js';
import {stepProjectiles, tickImpactCooldowns} from './combat-projectiles.js';

export function startFootPractice(course) {
  const state = course.state;
  course.footTargetTemplate = structuredClone(state.rival);
  state.opponents = [];
  state.onFoot = true;
  state.fighter = createFighter(course.course, state);
  state.footWeapons.ammo = 1;
  course.footProgress = 0;
}

function placeAhead(course, distance) {
  const fighter = course.state.fighter;
  return course.course.nearest(fighter.x + Math.sin(fighter.yaw) * distance,
    fighter.z + Math.cos(fighter.yaw) * distance, fighter.s);
}

export function prepareFootPracticeStep(course) {
  const {state, stepId} = course;
  course.footProgress = 0;
  if (!state.fighter) return;
  if (stepId === 'use-crate' || stepId === 'foot-aim' || stepId === 'foot-enter')
    state.fighter = createFighter(course.course, state);
  if (stepId === 'use-crate') {
    const {s, lateral} = placeAhead(course, 2.4);
    state.combat.pickups = [{id: 'practice-supplies', s, lateral, age: 0, kind: 'armor'}];
  } else {
    state.combat.pickups = [];
  }
  if (stepId === 'foot-aim' || stepId === 'foot-fire') {
    const {s, lateral} = placeAhead(course, 17);
    const target = structuredClone(course.footTargetTemplate);
    Object.assign(target, {s, lateral, prevS: s, prevLateral: lateral, speedMph: 0});
    state.opponents = [target];
  }
  if (stepId === 'foot-fire') {
    // An aim-step shot can neither damage the new target nor count as the shot for this step.
    state.combat.projectiles = [];
    state.footWeapons.ammo = footRocketCapacity(state);
    state.footWeapons.nextFireAt = state.stageTimeSec;
  }
  if (stepId === 'foot-enter') state.opponents = [];
}

export function stepFootPractice(course, dt) {
  const {state, stepId} = course;
  const fighter = state.fighter;
  const {x, z, yaw, pitch, airHeight} = fighter;
  const use = state.input.interact;
  const previousHits = state.combat.hits;
  stepFootTransition(course, dt);
  tickImpactCooldowns(course, dt);
  state.combat.bursts = state.combat.bursts.filter(burst => (burst.age += dt) < COMBAT_TUNING.effects.lifetime);
  stepProjectiles(course, dt);
  const distance = Math.hypot(fighter.x - x, fighter.z - z);
  const angle = Math.atan2(Math.sin(fighter.yaw - yaw), Math.cos(fighter.yaw - yaw));
  switch (stepId) {
    case 'foot-walk': if (fighter.locomotion === 'walk') course.footProgress += distance; break;
    case 'foot-sprint': if (fighter.locomotion === 'sprint') course.footProgress += distance; break;
    case 'foot-turn': course.footProgress += Math.max(0, -angle); break;
    case 'look-up': course.footProgress += Math.max(0, fighter.pitch - pitch); break;
    case 'look-down': course.footProgress += Math.max(0, pitch - fighter.pitch); break;
    case 'sidestep': {
      const across = -(fighter.x - x) * Math.cos(yaw) + (fighter.z - z) * Math.sin(yaw);
      if (state.fighterInput.right > 0) course.footProgress += Math.max(0, across);
      break;
    }
    case 'foot-jump': if (airHeight < .15 && fighter.airHeight >= .15) course.advanceStep(stepId); return;
    case 'use-crate': {
      const crate = state.combat.pickups[0];
      const at = course.course.groundAt(crate.s, crate.lateral);
      if (use && Math.hypot(fighter.x - at.x, fighter.y - at.y, fighter.z - at.z) <= 2) {
        state.footWeapons.ammo = footRocketCapacity(state);
        course.emit({powerupCollected: 'armor', pickupId: crate.id, collector: 'player'});
        course.advanceStep(stepId);
      }
      return;
    }
    case 'belt-draw':
      if (heldFootItem(state)?.id === 'rpg' && footItemRaised(state.footWeapons, state.stageTimeSec))
        course.advanceStep(stepId);
      return;
    case 'foot-aim': {
      const seconds = crewRpgTiming(course, fighter.crewId)?.lockSeconds ?? COMBAT_TUNING.foot.rpgLockSeconds;
      if (heldFootItem(state)?.id === 'rpg' && footItemRaised(state.footWeapons, state.stageTimeSec) &&
          state.footWeapons.lockSeconds >= seconds) course.advanceStep(stepId);
      return;
    }
    case 'foot-fire':
      if (state.combat.hits > previousHits) course.advanceStep(stepId);
      else if (state.footWeapons.ammo === 0 && !state.combat.projectiles.length)
        state.footWeapons.ammo = footRocketCapacity(state);
      return;
    case 'belt-stow':
      if (!heldFootItem(state) && footItemRaised(state.footWeapons, state.stageTimeSec))
        course.advanceStep(stepId);
      return;
    case 'foot-enter': if (!state.onFoot) course.advanceStep(stepId); return;
  }
  if (course.footProgress >= (['foot-turn', 'look-up', 'look-down'].includes(stepId) ? .11 : 1.2))
    course.advanceStep(stepId);
}
