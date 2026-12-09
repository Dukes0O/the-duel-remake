import {COMBAT_TUNING} from './wasteland-tuning.js';
import {initializeCombatScoring, recordCombatHit, recordCombatWreck} from './combat-scoring.js';
import {armorKitBonus} from './armor-kits.js';
import {arenaActor, arenaDamageBlocked, hostile, noteArenaDamage} from './combat-teams.js';
import {warlordDefenseMultiplier} from './vehicle-contact-modifiers.js';
import {CARS} from './config.js';
import {startWreckSlide} from './vehicle-knock.js';
import {arsenalEnabled} from './combat-weapons.js';
import {noteSmokeHit, clearSmokeHistory} from './arsenal/smoke.js';
import {clearCarAlongPush} from './arsenal/car-effects.js';
import {burstDrone, noteDroneHit, clearDroneHistory} from './arsenal/decoy-drone.js';
import {actorForTarget} from './arsenal/targeting.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {damageConvoyValves} from './arena/convoy.js';
import {isConvoyRig, completeConvoyCharge, convoyEscortOutSeconds, CONVOY_RULES}
  from './arena/modes/convoy-raid.js';

const T = COMBAT_TUNING.armor;
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

export function maxArmorForMass(mass) {
  const safeMass = Number.isFinite(mass) && mass > 0 ? mass : T.referenceMass;
  return T.base * clamp(Math.sqrt(safeMass / T.referenceMass),
    T.minimumMassScale, T.maximumMassScale);
}

export function armorDamageFor(source, {
  level = 0, distanceFraction = 0, relativeKph = 0, dvMph = 0,
  spiked = false, damageMultiplier = 1, amount = 0,
} = {}) {
  const multiplier = Number.isFinite(damageMultiplier) && damageMultiplier > 0 ? damageMultiplier : 1;
  const upgrade = 1 + clamp(level, 0, T.maximumWeaponLevel) * T.upgradePerLevel;
  switch (source) {
    case 'crossbow': return T.crossbow * upgrade * multiplier;
    case 'harpoon': return 6 * upgrade * multiplier;
    case 'caltrops': return 4 * upgrade * multiplier;
    case 'bomb': return T.bomb * (1 - clamp(distanceFraction, 0, 1)) * upgrade * multiplier;
    case 'rocket': return T.rocket * upgrade * multiplier;
    case 'rpg-direct': return T.rpgDirect * upgrade * multiplier;
    case 'rpg-splash': return T.rpgSplash * upgrade * multiplier;
    case 'ram': return relativeKph > T.ramThresholdKph
      ? Math.min(T.maximumRamDamage, relativeKph * T.ramDamagePerKph *
        (spiked ? T.spikedRamMultiplier : 1) * multiplier) * upgrade
      : 0;
    // Crash physics: damage from the struck car's own change in velocity, so
    // a heavy car hitting a light one deals much more than it takes.
    case 'ram-dv': return dvMph > T.ramDvThresholdMph
      ? Math.min(T.maximumRamDamage, (dvMph - T.ramDvThresholdMph) *
        T.ramDamagePerDvMph * (spiked ? T.spikedRamMultiplier : 1) * multiplier) * upgrade
      : 0;
    case 'scenery': return T.scenery;
    // A warlord move with a settled armor loss (the Kingpin's landing).
    case 'fixed': return Number.isFinite(amount) ? Math.max(0, amount) * multiplier : 0;
    default: return 0;
  }
}

export function combatArmorEnabled(duel) {
  return duel.state.mode === 'wasteland' && !!duel.state.combat &&
    wastelandRulesActive(duel.state);
}

export function initializeCombatArmor(duel) {
  // A new stage starts new unordered car-pair contact incidents.
  duel._combatRamIncidents = combatArmorEnabled(duel) ? new Set() : null;
  if (!duel._combatRamIncidents) return;
  initializeCombatScoring(duel);
  for (const actor of [duel.state, ...duel.state.opponents]) {
    // Armor follows the car's own weight; a kit's plating adds its armor, more with the
    // player's Carbon plates.
    const car = actor === duel.state ? duel.state.car : actor.car || duel.state.car;
    actor.maxArmor = maxArmorForMass(CARS[car]?.mass || T.referenceMass) +
      armorKitBonus(actor.combatArmorKit, {carbonPlates: actor === duel.state && duel.state.combatCarbonPlates === true});
    actor.armor = actor.maxArmor;
    actor.combatWrecking = false;
    actor.combatWreckTimer = 0;
    actor.combatWreckSite = null;
  }
}

export function combatShielded(duel, actor) {
  const state = duel.state;
  if (actor === state) return state.combat.shield > 0 || state.invulnerableSec > 0;
  if (actor === state.rival) return state.combat.rivalShield > 0;
  return (actor.combatShield || 0) > 0;
}

function startCombatWreck(duel, actor, source, owner) {
  const state = duel.state;
  const player = actor === state;
  const opponentIndex = player ? -1 : state.opponents.indexOf(actor);
  const point = duel.course.groundAt(actor.s, actor.lateral);
  actor.armor = 0;
  actor.combatWrecking = true;
  const slide = !state.arena && !(player && state.onFoot);
  if (slide && !player) startWreckSlide(duel, actor);
  else actor.knock = null;
  recordCombatWreck(duel, actor, owner);
  actor.combatWreckTimer = player && state.onFoot ?
    COMBAT_TUNING.foot.parkedWreckSeconds :
    convoyEscortOutSeconds(duel, actor) ?? T.wreckDuration;
  actor.impactTimer = actor.combatWreckTimer;
  actor.combatWreckSite = {
    s: actor.s, lateral: actor.lateral, headingError: actor.headingError || 0,
  };
  // A sliding wreck keeps its speed; the player's skid plays out in the
  // crash step exactly as a Rival Duel crash does.
  if (!slide) actor.speedMph = 0;
  actor.pushVelocity = 0;
  clearCarAlongPush(actor);
  actor.boosting = false;
  if (player) {
    state.impactTimer = state.impactDuration = actor.combatWreckTimer;
    state.impactStrength = 1;
    state.impactSide = Math.sign(state.lateral) || 1;
    state.crashFlash = T.wreckFlashSeconds;
    state.invulnerableSec = Math.max(state.invulnerableSec,
      actor.combatWreckTimer + T.recoveryGraceSeconds);
    duel._callout('WRECKED / RECOVERING', actor.combatWreckTimer);
  }
  const hitPosition = {x: point.x, y: point.y, z: point.z};
  duel.emit({combatWreck: true, victim: player ? 'player' : 'rival', owner,
    ...(player ? {} : {opponentIndex}), source, hitPosition});
  if (source !== 'bomb') duel.emit({combatExplosion: true, hitPosition});
}

// The last valve is gone: the Tollkeeper's escorts still driving are knocked
// out at once, and every escort stays out for the whole 60 s boarding window.
function standDownConvoyEscorts(duel) {
  const arena = duel.state.arena;
  if (arena.mode !== 'warlord') return;
  for (const participant of arena.participants) {
    if (participant.brain !== 'guard' || participant.wreckScorable !== false) continue;
    const actor = arenaActor(duel, participant.id);
    if (!actor) continue;
    if (!actor.combatWrecking) {
      actor.armor = 0;
      startCombatWreck(duel, actor, 'fixed', undefined);
    }
    actor.combatWreckTimer = Math.max(actor.combatWreckTimer, CONVOY_RULES.boardingSeconds);
    actor.impactTimer = actor.combatWreckTimer;
  }
}

export function applyArmorDamage(duel, actor, source, options = {}) {
  const state = duel.state;
  if (!combatArmorEnabled(duel) ||
      actor !== state && !state.opponents.includes(actor) ||
      actor.finished || actor.crushed || actor.combatWrecking ||
      combatShielded(duel, actor) || arenaDamageBlocked(duel, actor, options.owner)) return 0;
  // Contact owners already use participant ids. Protection alone did not
  // reject a distinct allied participant; keep own bomb damage unchanged.
  const attacker = state.arena ? arenaActor(duel, options.owner) : null;
  if (attacker && attacker !== actor && !hostile(duel, attacker, actor)) return 0;
  if (isConvoyRig(duel, actor) && options.convoyCharge) {
    if (!completeConvoyCharge(duel, actor)) return 0;
    const removed = actor.armor;
    startCombatWreck(duel, actor, source, options.owner);
    return removed;
  }
  if (arsenalEnabled(duel) && actor.drone) {
    const owner = state.arena ? attacker : options.owner === 'player' ? state :
      options.owner === 'cpu' ? state.rival : actorForTarget(duel, options.owner);
    return hostile(duel, owner, actor) && burstDrone(duel, actor) ? 1 : 0;
  }
  const multiplier = Number.isFinite(options.damageMultiplier) && options.damageMultiplier > 0
    ? options.damageMultiplier : 1;
  const base = armorDamageFor(source, {...options, damageMultiplier: multiplier *
    warlordDefenseMultiplier(duel, actor, options.contactFace)});
  const factor = options.self ? T.maximumSelfDamageFraction : 1;
  // RADIO-HOLDOUT-HOME: armour plates taken in a hold-out take a quarter off each knock the player's car takes.
  const plated = actor === state && state.holdoutCarTakes > 0 ? state.holdoutCarTakes : 1;
  const damage = Math.min(T.maximumHitDamage, Math.max(0, base * factor * plated));
  if (!(damage > 0)) return 0;
  if (isConvoyRig(duel, actor)) {
    const removed = damageConvoyValves(duel, actor, damage,
      source === 'ram-dv' ? 'ram' : source, options);
    if (duel.state.arena.convoy.standDownEscorts) {
      delete duel.state.arena.convoy.standDownEscorts;
      standDownConvoyEscorts(duel);
    }
    noteArenaDamage(duel, actor, removed, options.owner);
    recordCombatHit(duel, actor, removed, options.owner, options.styleHit !== false);
    return removed;
  }
  const removed = Math.min(Math.max(0, actor.armor), damage);
  actor.armor = Math.max(0, actor.armor - damage);
  noteArenaDamage(duel, actor, removed, options.owner);
  if (arsenalEnabled(duel)) {
    noteSmokeHit(duel, actor, removed, options.owner);
    noteDroneHit(duel, actor, removed, options.owner);
  }
  if (actor.armor === 0) startCombatWreck(duel, actor, source, options.owner);
  recordCombatHit(duel, actor, removed, options.owner, options.styleHit !== false);
  return removed;
}

export function applyRamArmorDamage(duel, actor, relativeMph, options = {}) {
  if (Number.isFinite(options.dvMph)) return applyArmorDamage(duel, actor, 'ram-dv', options);
  return applyArmorDamage(duel, actor, 'ram',
    {...options, relativeKph: Math.max(0, relativeMph) * T.kphPerMph});
}

export function applySceneryArmorDamage(duel, actor) {
  return applyArmorDamage(duel, actor, 'scenery');
}

export function completeCombatRecovery(duel, actor, {alreadyReset = false} = {}) {
  if (!actor.combatWrecking) return false;
  clearSmokeHistory(duel, actor);
  clearDroneHistory(duel, actor);
  if (!alreadyReset) duel._safeReset(actor, actor.combatWreckSite);
  actor.armor = actor.maxArmor * T.recoveryArmorFraction;
  actor.combatWrecking = false;
  actor.knock = null;
  actor.combatWreckTimer = 0;
  actor.impactTimer = 0;
  actor.combatWreckSite = null;
  actor.combatTerrainIncident = null;
  actor.speedMph = T.recoverySpeedMph;
  actor.damageCooldown = Math.max(actor.damageCooldown || 0, T.recoveryGraceSeconds);
  actor.contactCooldown = Math.max(actor.contactCooldown || 0, T.recoveryGraceSeconds);
  const player = actor === duel.state;
  const opponentIndex = player ? -1 : duel.state.opponents.indexOf(actor);
  duel.emit({combatRecovered: true, victim: player ? 'player' : 'rival',
    ...(player ? {} : {opponentIndex})});
  return true;
}
