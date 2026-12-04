import {eastRiderMayWarn, finishNight1RiderAttack} from './world/jobs/night-1-combat.js';
import {throwRiderAsh} from './arena/modes/road-riders.js';
import {CPU_COMBAT, WEAPONS, COMBAT_TUNING} from './wasteland-tuning.js';
import {point, aimPoint, velocity, fireWeapon, arsenalEnabled} from './combat-weapons.js';
import {cpuPickupCharges} from './combat-pickups.js';
import {targetFor} from './arsenal/targeting.js';
import {shouldUseOil} from './arsenal/oil.js';
import {shouldUseSmoke} from './arsenal/smoke.js';
import {shouldUseHarpoon} from './arsenal/harpoon.js';
import {shouldUseCaltrops} from './arsenal/caltrops.js';
import {shouldUseRocketPods} from './arsenal/rockets.js';
import {shouldUseFlamethrower} from './arsenal/flamethrower.js';
import {shouldUseScrapMagnet} from './arsenal/magnet.js';
import {shouldUseMortar} from './arsenal/mortar.js';
import {shouldUseTesla} from './arsenal/tesla.js';
import {shouldUseDecoyDrone} from './arsenal/decoy-drone.js';
import {shouldUseNitroRam} from './arsenal/nitro-ram.js';
import {arenaTargetOf} from './combat-teams.js';
import {warlordFight} from './warlords/index.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {cpuCrewStopped} from './crew-gear/cpu-crews.js';

const T = COMBAT_TUNING;

function incomingBolt(duel, cpu, opponent) {
  const state = duel.state;
  const combat = state.combat;
  if (!opponent || opponent.finished || opponent.crushed || opponent.combatWrecking ||
      (opponent === state.rival ? combat.rivalShield : opponent.combatShield) > 0) return false;

  const target = point(duel, opponent);
  const motion = velocity(opponent, target);
  const radius = duel._vehicleSpec(opponent).halfWidth + T.projectileRadiusPadding;
  const facing = target.heading + (opponent.headingError || 0);
  const forwardX = Math.sin(facing);
  const forwardZ = Math.cos(facing);

  for (const projectile of combat.projectiles) {
    if ((state.arena ? projectile.ownerId === opponent.arenaId : projectile.enemy) ||
        projectile.kind !== 'crossbow') continue;
    const dx = target.x - projectile.x;
    const dz = target.z - projectile.z;
    const rvx = projectile.vx - motion.x;
    const rvz = projectile.vz - motion.z;
    const distance = Math.hypot(dx, dz);
    // The driver needs time to recognize a bolt inside the forward cone.
    if (projectile.age < cpu.shieldReaction ||
        (-dx * forwardX - dz * forwardZ) < distance * cpu.visionCos) continue;
    const relativeSpeed = rvx * rvx + rvz * rvz;
    const soon = relativeSpeed
      ? Math.max(0, Math.min(T.cpu.boltLookahead, (dx * rvx + dz * rvz) / relativeSpeed))
      : 0;
    if (soon <= 0 || Math.hypot(dx - rvx * soon, dz - rvz * soon) >= radius) continue;
    if (Math.abs(projectile.y + projectile.vy * soon - target.y) < T.projectileHitHeight) return true;
  }
  return false;
}

function useCpuPickupShield(duel) {
  const state = duel.state;
  const combat = state.combat;
  for (const opponent of state.opponents) {
    if (opponent.decoy || cpuCrewStopped(opponent) || opponent.finished || opponent.crushed || opponent.combatWrecking ||
        opponent.impactTimer > 0) continue;
    const charges = cpuPickupCharges(state, combat, opponent);
    if (charges.star && fireWeapon(duel, 'star', true, opponent)) {
      charges.star--;
      duel.emit({cpuPickupUsed: 'star'});
    }
  }
}

function useCpuPickupUfo(duel, cpu) {
  const {state} = duel;
  for (const opponent of state.opponents) {
    if (!opponent.decoy && !cpuCrewStopped(opponent) && cpuPickupCharges(state, state.combat, opponent).ufo > 0 &&
        incomingBolt(duel, cpu, opponent)) {
      // Hold the charge until the existing defensive reaction sees a threat.
      // UFO use has its own per-lap limit. It never spends or resets the
      // shared scheduled-attack timer, shot seed or alternating CPU turn.
      fireWeapon(duel, 'ufo', true, opponent);
    }
  }
}

export function stepCombatAI(duel, dt) {
  const state = duel.state;
  const combat = state.combat;
  const cpu = CPU_COMBAT[state.cpuDifficulty] ?? CPU_COMBAT.medium;
  const modernField = wastelandRulesActive(duel.state);
  for (const opponent of state.opponents) {
    const attack = opponent.roadRider?.attack;
    if (!attack || attack.kind === 'ram' || attack.releaseAt > state.stageTimeSec) continue;
    const sack = attack.kind === 'ash-sack';
    if (attack.released) {
      const inFlight = sack
        ? state.arena?.worldJob?.riderFight?.ash?.some(ash => ash.ownerId === opponent.arenaId)
        : combat.projectiles.some(projectile => projectile.id === attack.projectileId);
      if (!inFlight) finishNight1RiderAttack(duel, opponent);
      continue;
    }
    const fired = sack ? throwRiderAsh(duel, opponent, attack) : fireWeapon(duel, attack.kind, true, opponent, attack);
    if (!fired) {
      finishNight1RiderAttack(duel, opponent);
      continue;
    }
    attack.released = true;
    if (!sack) attack.projectileId = combat.projectiles.at(-1)?.id;
    opponent.arenaTellSec = 0;
  }
  for (let index = 1; index < state.opponents.length; index++) {
    const opponent = state.opponents[index];
    opponent.aiShieldCooldown = Math.max(0, (opponent.aiShieldCooldown || 0) - dt);
  }

  if (state.cpuDifficulty !== 'easy') {
    useCpuPickupShield(duel);
    useCpuPickupUfo(duel, cpu);
  }
  // A multi-car field keeps the same total attack rate, but distributes
  // decisions across the cars instead of firing a synchronized volley.
  let liveOpponents = 0;
  if (modernField) for (const opponent of state.opponents) {
    if (!opponent.decoy && !cpuCrewStopped(opponent) && warlordFight(duel, opponent)?.mayFire?.(duel, opponent) !== false &&
        !opponent.finished && !opponent.crushed && !opponent.combatWrecking)
      liveOpponents++;
  }
  const decisionInterval = state.cpuDifficulty === 'medium' && arsenalEnabled(duel)
    ? T.cpu.mediumArsenalDecisionInterval : cpu.interval;
  const attackInterval = modernField
    ? decisionInterval / Math.max(1, liveOpponents) : decisionInterval;
  if (combat.aiTimer == null) combat.aiTimer = attackInterval;
  combat.aiTimer -= dt;

  for (const opponent of state.opponents) {
    if (opponent.decoy || cpuCrewStopped(opponent)) continue;
    const ready = opponent === state.rival
      ? combat.aiShieldCooldown <= 0
      : opponent.aiShieldCooldown <= 0;
    if (ready && incomingBolt(duel, cpu, opponent) && fireWeapon(duel, 'star', true, opponent)) {
      if (opponent === state.rival) combat.aiShieldCooldown = WEAPONS.star.cooldown;
      else opponent.aiShieldCooldown = WEAPONS.star.cooldown;
    }
  }

  if (!(combat.aiTimer <= 0)) return;
  combat.aiTimer = attackInterval;
  const opponents = state.opponents;
  const first = modernField ? (combat.aiTurn || 0) % Math.max(1, opponents.length) : 0;
  for (let offset = 0; offset < opponents.length; offset++) {
    const index = modernField ? (first + offset) % opponents.length : offset;
    const opponent = opponents[index];
    // Decoy cars never fire (docs/SCRAPDOME.md section 5), and a warlord's
    // fight may hold a car's fire for a while.
    if (opponent.decoy || cpuCrewStopped(opponent) || warlordFight(duel, opponent)?.mayFire?.(duel, opponent) === false ||
        opponent.finished || opponent.crushed || opponent.combatWrecking ||
        opponent.impactTimer > 0) continue;
    if (opponent.roadRider) {
      if (opponent.roadRider.phase !== 'fighting') continue;
      if (opponent.roadRider.weapon === 'ash-sack') {
        if (!throwRiderAsh(duel,opponent)) continue;
        combat.aiTurn = (index + 1) % opponents.length;
        break;
      }
    }
    if (opponent.roadRider?.eastPursuit && !eastRiderMayWarn(duel, opponent)) continue;
    const attacker = point(duel, opponent);
    if (arsenalEnabled(duel)) {
      let usedArsenal = false;
      for (const id of opponent.weaponLoadout || []) {
        const eligible = id === 'oil' && shouldUseOil(duel, opponent) ||
          id === 'smoke' && shouldUseSmoke(duel, opponent) ||
          id === 'caltrops' && shouldUseCaltrops(duel, opponent) ||
          id === 'harpoon' && shouldUseHarpoon(duel, opponent) ||
          id === 'rockets' && shouldUseRocketPods(duel, opponent) ||
          id === 'flamethrower' && shouldUseFlamethrower(duel, opponent) ||
          id === 'magnet' && shouldUseScrapMagnet(duel, opponent) ||
          id === 'mortar' && shouldUseMortar(duel, opponent) ||
          id === 'tesla' && shouldUseTesla(duel, opponent) ||
          id === 'decoy' && shouldUseDecoyDrone(duel, opponent) ||
          id === 'nitro' && shouldUseNitroRam(duel, opponent);
        if (eligible && fireWeapon(duel, id, true, opponent)) {
          usedArsenal = true;
          break;
        }
      }
      if (usedArsenal) {
        if (modernField) {combat.aiTurn = (index + 1) % opponents.length; break;}
        continue;
      }
    }
    const quarry = arsenalEnabled(duel)
      ? targetFor(duel, opponent, {range:T.cpu.attackRange, origin:attacker})
      : state.arena ? arenaTargetOf(duel, opponent) : state;
    if (!quarry) continue;
    const player = aimPoint(duel, quarry);
    const gap = Math.hypot(attacker.x - player.x, attacker.z - player.z);
    if (!(gap < T.cpu.attackRange)) continue;

    const eastRider = opponent.roadRider?.eastPursuit;
    let weapon = eastRider ? opponent.roadRider.weapon : gap < T.cpu.bombRange ? 'bomb' : 'crossbow';
    // A collected weapon selects a scheduled attack. It does not add a shot
    // or shorten the difficulty's attack interval.
    if (!eastRider && state.cpuDifficulty !== 'easy' && gap >= T.cpu.bombRange &&
        gap < T.cpu.pickupBombRange && cpuPickupCharges(state, combat, opponent).bomb) {
      weapon = 'bomb';
    }
    if (arsenalEnabled(duel) && !opponent.weaponLoadout?.includes(weapon)) {
      weapon = opponent.weaponLoadout?.find(id => id === 'bomb' || id === 'crossbow');
      if (!weapon) continue;
    }
    combat.aiShot++;
    const charges = cpuPickupCharges(state, combat, opponent);
    if (fireWeapon(duel, weapon, true, opponent) && charges[weapon]) {
      charges[weapon]--;
      duel.emit({cpuPickupUsed: weapon});
    }
    if (modernField) {
      combat.aiTurn = (index + 1) % opponents.length;
      break;
    }
  }
}
