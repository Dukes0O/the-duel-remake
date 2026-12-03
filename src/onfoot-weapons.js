import {arsenalEnabled} from './combat-weapons.js';
import {targetFor,targetIdentity} from './arsenal/targeting.js';
import {combatArmorEnabled} from './combat-armor.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';
import {HOME_TOWER, HOME_BRACING} from './world/open/content/home-ground.js';
import {crewPerks} from './crew.js';
import {brandSwingReady} from './world/jobs/brand-rule.js';
import {night1Carry} from './world/night-1-presentation.js';
import {wrenchLimit} from './world/open/service-rule.js';
import {isFound, stageOf, wordOf} from './world/open/open-record.js';
import {CAMP_SITES} from './world/open/content/sites.js';
import {sitePosition} from './world/open/site-rule.js';
import {SCABLANDS_PLACES} from './world/scablands.js';
import {signatureFor} from './crew-gear/gear.js';
import {AMBUSH_RULES, ambushRepairTarget} from './arena/modes/ambush-alley.js';
import {initializeCrewGear, crewGearEnabled, crewRpgTiming, selectSignatureGear,
  showSignatureGear, resetCrewGearUser, stepSignatureGear, restoreRpgTiming,
  noteRpgTiming} from './crew-gear/signature.js';

const T = COMBAT_TUNING.foot;
const EPSILON = 1e-8;
const GEAR = Object.freeze({1: 'rpg', 2: 'wrench'});
const length = (x, y, z) => Math.hypot(x, y, z);
export function homeRocketReach(duel) {
  const tower = duel.state.arena?.worldJob?.open?.parts.home?.tower;
  return tower?.progress === 1 ? tower.row?.level === 2 ? HOME_BRACING.rocketReach : HOME_TOWER.rocketReach : 1;
}

function showGear(duel) {
  const state = duel.state, weapons = state.footWeapons;
  if (crewGearEnabled(duel) && state.crewGear &&
      weapons.selected === state.crewGear.id && weapons.selected !== 'rpg') {
    showSignatureGear(duel); return;
  }
  state.footGear = weapons.selected === 'wrench'
    ? {name: 'WRENCH', ammo: null}
    : {name: 'LONGHORN RPG', ammo: weapons.ammo};
}

export function initializeFootWeapons(duel) {
  const state = duel.state;
  if (!combatArmorEnabled(duel)) {
    delete state.footWeapons;
    delete state.footGear;
    initializeCrewGear(duel);
    return;
  }
  state.footWeapons = {
    selected: 'rpg', ammo: T.rpgAmmo, nextFireAt: 0, serial: 0,
    lockTargetIndex: null, lockSeconds: 0, fireHeld: false,
    repairing: false, repairSeconds: 0, repairAmount: 0,
    repairBlockedUntilRelease: false,
    lastHealth: null, lastArmor: state.armor,
    lastX: null, lastZ: null,
  };
  initializeCrewGear(duel);
  showGear(duel);
}

export function resetFootWeaponUser(duel) {
  const state = duel.state, weapons = state.footWeapons;
  if (!weapons || !state.fighter) return;
  weapons.lockTargetIndex = null;
  if (arsenalEnabled(duel)) delete weapons.lockTargetId;
  weapons.lockSeconds = 0;
  weapons.fireHeld = false;
  weapons.repairing = false;
  weapons.repairSeconds = weapons.repairAmount = 0;
  weapons.repairBlockedUntilRelease = !!state.fighterInput.fire;
  weapons.lastHealth = state.fighter.health;
  weapons.lastArmor = state.armor;
  weapons.lastX = state.fighter.x;
  weapons.lastZ = state.fighter.z;
  resetCrewGearUser(duel);
  showGear(duel);
}

export function selectFootGear(duel, slot) {
  const state = duel.state, weapons = state.footWeapons;
  if (state.arena?.worldJob?.open?.parts.home?.tower && slot !== 1) return false;
  if (slot === 3) return selectSignatureGear(duel);
  const selected = GEAR[slot];
  if (!state.onFoot || !weapons || !selected ||
      state.status !== 'racing' || state.paused) return false;
  if (weapons.selected === selected) return true;
  const repairWasInterrupted = weapons.repairBlockedUntilRelease;
  if (weapons.selected !== 'rpg' && weapons.selected !== 'wrench') restoreRpgTiming(duel);
  if (state.fighter && crewGearEnabled(duel)) state.fighter.gearMagnification = 1;
  weapons.selected = selected;
  weapons.lockTargetIndex = null;
  if (arsenalEnabled(duel)) delete weapons.lockTargetId;
  weapons.lockSeconds = 0;
  weapons.repairing = false;
  weapons.repairSeconds = weapons.repairAmount = 0;
  weapons.repairBlockedUntilRelease = repairWasInterrupted &&
    !!state.fighterInput.fire;
  weapons.fireHeld = !!state.fighterInput.fire;
  showGear(duel);
  duel.emit({footGearChanged: selected});
  return true;
}

function aimDirection(fighter) {
  const yaw = fighter.yaw || 0, pitch = fighter.pitch || 0;
  return {x: Math.sin(yaw) * Math.cos(pitch),
    y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch)};
}

function viableTarget(actor) {
  return actor && !actor.finished && !actor.crushed && !actor.combatWrecking &&
    Number.isFinite(actor.s) && Number.isFinite(actor.lateral);
}

const tinTown = SCABLANDS_PLACES.find(place => place.id === 'tin-town');
const inRange = (from, to, range) => to && Math.hypot(from.x - to.x, from.z - to.z) <= range;

function openWeaponLowered(duel, fighter, weapons, input, world) {
  if (input.fire || weapons.selected === 'wrench') return false;
  const inTown = inRange(fighter, tinTown, tinTown.flatRadius);
  const byCamp = () => CAMP_SITES.some(({id, people}) => isFound(world, id) &&
    ['camp', 'outpost', 'town', 'rebuilt'].includes(stageOf(world, id)) && wordOf(world, people) !== 'Cold' &&
    inRange(fighter, sitePosition(id, world.open.landSeed), 60));
  if (!inTown && !byCamp()) return false;
  const signature = signatureFor(fighter.crewId);
  const range = weapons.selected === 'rpg'
    ? T.rpgLockRange * (crewPerks(fighter.crewId).lockRangeMultiplier || 1)
    : signature.range ?? signature.radius ?? T.rpgLockRange;
  const {state, course} = duel;
  const nearbyCar = state.opponents.some(actor => viableTarget(actor) &&
    inRange(fighter, course.groundAt(actor.s, actor.lateral), range));
  const nearbyRaider = state.raids?.zones?.some(zone => zone.raiders.some(raider =>
    !raider.knockedDown && inRange(fighter, raider, range)));
  return !nearbyCar && !nearbyRaider;
}

function aimedCar(duel, fighter, direction) {
  let chosen = null, best = Infinity;
  const eyeY = fighter.y + T.rpgEyeHeight;
  const lockRange=T.rpgLockRange * homeRocketReach(duel) *
    (crewPerks(fighter.crewId).lockRangeMultiplier || 1);
  duel.state.opponents.forEach((actor, index) => {
    if (!viableTarget(actor)) return;
    const point = duel.course.groundAt(actor.s, actor.lateral);
    const dx = point.x - fighter.x, dy = point.y + 1 - eyeY,
      dz = point.z - fighter.z;
    const distance = length(dx, dy, dz);
    if (!(distance > 0) || distance > lockRange) return;
    const alignment = (dx * direction.x + dy * direction.y +
      dz * direction.z) / distance;
    if (alignment < Math.cos(T.rpgLockConeRadians)) return;
    const score = (1 - alignment) * lockRange + distance * 0.001;
    if (score < best) {best = score; chosen = index;}
  });
  return chosen;
}

function advanceLock(duel, fighter, weapons, input, dt, direction) {
  let target = input.aim ? aimedCar(duel, fighter, direction) : null;
  if (arsenalEnabled(duel)) {
    const previousId=weapons.lockTargetId;
    if(input.aim && (previousId || target !== null)){
      const selected=targetFor(duel,duel.state,{
        range:T.rpgLockRange*homeRocketReach(duel)*(crewPerks(fighter.crewId).lockRangeMultiplier||1),
        origin:fighter,lockedTargetId:previousId ||
          targetIdentity(duel,duel.state.opponents[target])});
      target=selected ? duel.state.opponents.indexOf(selected) : null;
      weapons.lockTargetId=selected ? targetIdentity(duel,selected) : null;
      // A qualifying decoy redirects an existing lock without rebuilding its charge.
      if(selected?.decoy && previousId && weapons.lockSeconds>0)weapons.lockTargetIndex=target;
    }else weapons.lockTargetId=null;
  }
  const lockSeconds = crewRpgTiming(duel, fighter.crewId)?.lockSeconds ?? T.rpgLockSeconds;
  if (target === null) {
    weapons.lockTargetIndex = null;
    weapons.lockSeconds = 0;
  } else if (target === weapons.lockTargetIndex) {
    weapons.lockSeconds = Math.min(lockSeconds, weapons.lockSeconds + dt);
  } else {
    weapons.lockTargetIndex = target;
    weapons.lockSeconds = Math.min(lockSeconds, dt);
  }
}

function launchRpg(duel, weapons, fighter, dt, direction) {
  const state = duel.state;
  if (weapons.ammo <= 0 || state.stageTimeSec + EPSILON < weapons.nextFireAt ||
      state.combat.projectiles.length >= COMBAT_TUNING.projectileLimit) return false;
  const movingX = weapons.lastX == null ? 0 : (fighter.x - weapons.lastX) / dt;
  const movingZ = weapons.lastZ == null ? 0 : (fighter.z - weapons.lastZ) / dt;
  const serial = ++weapons.serial;
  const timing = crewRpgTiming(duel, fighter.crewId);
  const targetIndex = weapons.lockSeconds + EPSILON >= (timing?.lockSeconds ?? T.rpgLockSeconds)
    ? weapons.lockTargetIndex : null;
  const lockRangeMultiplier = Math.min(1.25, Math.max(1,
    crewPerks(fighter.crewId).lockRangeMultiplier || 1));
  state.combat.projectiles.push({
    kind: 'rpg', owner: 'player', id: `rpg-${state.stageIndex}-${serial}`,
    ...(state.arena ? {ownerId: 'player'} : {}),
    x: fighter.x + direction.x * T.rpgMuzzleOffset,
    y: fighter.y + T.rpgEyeHeight + direction.y * T.rpgMuzzleOffset,
    z: fighter.z + direction.z * T.rpgMuzzleOffset,
    launchX: fighter.x, launchZ: fighter.z,
    vx: direction.x * T.rpgSpeed + movingX,
    vy: direction.y * T.rpgSpeed,
    vz: direction.z * T.rpgSpeed + movingZ,
    age: 0,
    splashRadius: T.rpgSplashRadius *
      (crewPerks(fighter.crewId).blastRadiusMultiplier || 1),
    targetIndex,
    ...(homeRocketReach(duel) > 1 ? {homeTower: true} : {}),
    ...(arsenalEnabled(duel) && targetIndex !== null ? {targetId:weapons.lockTargetId,
      attackerId:'player',lockRangeMultiplier} : {}),
    lifetimeSeconds: T.rpgLifetimeSeconds * homeRocketReach(duel) * (targetIndex === null ? 1 : lockRangeMultiplier),
  });
  weapons.ammo--;
  weapons.lastFireAt = state.stageTimeSec;
  weapons.nextFireAt = state.stageTimeSec + (timing?.reloadSeconds ?? T.rpgReloadSeconds);
  noteRpgTiming(duel);
  showGear(duel);
  duel.emit({weaponFired: 'rpg', footWeaponFired: 'rpg'});
  return true;
}

function carDistance(duel, fighter) {
  const car = duel.course.groundAt(duel.state.s, duel.state.lateral);
  return length(fighter.x - car.x, fighter.y - car.y, fighter.z - car.z);
}

function stepWrench(duel, weapons, fighter, input, dt, hit) {
  const state = duel.state;
  const fort = ambushRepairTarget(duel, fighter);
  const target = fort || state, healthKey = fort ? 'health' : 'armor';
  const maximum = fort ? fort.maxHealth : wrenchLimit(state.arena?.worldJob, state.maxArmor);
  const repairAmount = fort ? AMBUSH_RULES.repairAmount : T.wrenchRepairAmount;
  const repairSeconds = fort ? AMBUSH_RULES.repairSeconds : T.wrenchRepairSeconds /
    (crewPerks(fighter.crewId).repairRateMultiplier || 1);
  if (!!weapons.repairFort !== !!fort) {
    weapons.repairing = false;
    weapons.repairSeconds = weapons.repairAmount = 0;
    if (fort) weapons.repairFort = true;
    else delete weapons.repairFort;
  }
  if (!input.fire) {
    if (weapons.repairing) duel.emit({footRepairInterrupted: true});
    weapons.repairing = false;
    weapons.repairSeconds = weapons.repairAmount = 0;
    weapons.repairBlockedUntilRelease = false;
    return;
  }
  if (hit || fighter.knockedDown || !fort && (state.combatWrecking ||
      carDistance(duel, fighter) > T.repairRangeMeters)) {
    if (weapons.repairing) duel.emit({footRepairInterrupted: true});
    weapons.repairing = false;
    weapons.repairBlockedUntilRelease = true;
    return;
  }
  if (weapons.repairBlockedUntilRelease ||
      !(target[healthKey] < maximum)) return;
  if (!weapons.repairing) {
    weapons.repairing = true;
    weapons.repairSeconds = weapons.repairAmount = 0;
    duel.emit({footRepairStarted: true});
  }
  const restored = Math.min(repairAmount - weapons.repairAmount,
    repairAmount / repairSeconds * dt,
    maximum - target[healthKey]);
  if (restored > 0) {
    target[healthKey] += restored;
    if (!fort && maximum < state.maxArmor) {
      state.arena.worldJob.fieldPatched = true;
      if (maximum - state.armor < EPSILON) state.armor = maximum;
    }
    weapons.repairAmount += restored;
  }
  weapons.repairSeconds += dt;
  if (weapons.repairSeconds + EPSILON >= repairSeconds ||
      weapons.repairAmount + EPSILON >= repairAmount ||
      target[healthKey] + EPSILON >= maximum) {
    weapons.repairing = false;
    weapons.repairBlockedUntilRelease = true;
    duel.emit({footRepairCompleted: true, armorRestored: weapons.repairAmount});
  }
}

export function stepFootWeapons(duel, dt) {
  const {state} = duel, job = state.arena?.worldJob;
  // Carry in Night 1 is also the source for the hand model and HUD.
  const heldItem = job?.night1 ? night1Carry(job)?.tool
    : brandSwingReady(state) ? 'burning-brand' : state.footWeapons?.selected;
  stepHeldFootItem(duel, dt, heldItem);
}

export function stepHeldFootItem(duel, dt, heldItem) {
  const state = duel.state, fighter = state.fighter, weapons = state.footWeapons;
  if (!state.onFoot || !fighter || !weapons || !combatArmorEnabled(duel) ||
      state.status !== 'racing' || state.paused || !(dt > 0)) return;
  const job = state.arena?.worldJob;
  // Hidden gear still needs upkeep such as stopping a flame or ending a repair.
  const input = heldItem === weapons.selected ? state.fighterInput
    : {...state.fighterInput, fire: false, aim: !job?.night1 && state.fighterInput.aim};
  if (job?.open && job.job.steps[job.job.stepIndex]?.kind === 'roam' && duel.featureFlags?.enabled('story-choices'))
    weapons.lowered = openWeaponLowered(duel, fighter, weapons, input, job.open.world);
  else if (weapons.lowered !== undefined) delete weapons.lowered;
  // HOME-GROUND-2: on his own ground the launcher is lowered (a hammer is in his hands while he builds) until the fire
  // key takes it back, as in town (src/world/open/parts/home.js).
  const home = job?.open?.parts?.home;
  if (home?.on === true && home.onGround === true && home.armed !== true && !input.fire) weapons.lowered = true;
  if (home?.tower) {
    weapons.lowered = false;
    if (home.tower.progress !== 1) { weapons.fireHeld = !!input.fire; return; }
  }
  if (state.arena?.worldJob?.night2?.holstered) {
    weapons.fireHeld = !!input.fire;
    fighter.flaming = false;
    return;
  }
  const hit = fighter.knockedDown ||
    weapons.lastHealth !== null && fighter.health < weapons.lastHealth - EPSILON ||
    state.armor < weapons.lastArmor - EPSILON;
  const direction = aimDirection(fighter);
  const signatureSelected = stepSignatureGear(duel, dt, input);
  if (!signatureSelected && weapons.selected === 'rpg' && !fighter.knockedDown &&
      !(fighter.bailTumbleSeconds > 0)) {
    advanceLock(duel, fighter, weapons, input, dt, direction);
    if (input.fire && !weapons.fireHeld)
      launchRpg(duel, weapons, fighter, dt, direction);
  } else {
    weapons.lockTargetIndex = null;
    weapons.lockSeconds = 0;
    if (weapons.selected === 'wrench') stepWrench(duel, weapons, fighter,
      input, dt, hit || fighter.bailTumbleSeconds > 0);
  }
  weapons.fireHeld = !!input.fire;
  weapons.lastHealth = fighter.health;
  weapons.lastArmor = state.armor;
  weapons.lastX = fighter.x;
  weapons.lastZ = fighter.z;
}
