import {arsenalEnabled} from './combat-weapons.js';
import {targetFor,targetIdentity} from './arsenal/targeting.js';
import {combatArmorEnabled} from './combat-armor.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';
import {HOME_TOWER, HOME_BRACING} from './world/open/content/home-ground.js';
import {crewPerks} from './crew.js';
import {brandSwingReady, defenceBrandSeconds} from './world/jobs/brand-rule.js';
import {night1Carry} from './world/night-1-presentation.js';
import {wrenchLimit} from './world/open/service-rule.js';
import {isFound, stageOf, wordOf} from './world/open/open-record.js';
import {CAMP_SITES} from './world/open/content/sites.js';
import {sitePosition} from './world/open/site-rule.js';
import {SCABLANDS_PLACES} from './world/scablands.js';
import {SIGNATURE_GEAR, signatureFor} from './crew-gear/gear.js';
import {AMBUSH_RULES, ambushRepairTarget} from './arena/modes/ambush-alley.js';
import {initializeCrewGear, crewGearEnabled, crewRpgTiming, selectSignatureGear,
  showSignatureGear, resetCrewGearUser, stepSignatureGear, restoreRpgTiming,
  noteRpgTiming} from './crew-gear/signature.js';

import {fireTaser, taserCharge} from './taser.js';
import {stepBopGun} from './bop-gun.js';

const T = COMBAT_TUNING.foot;
const EPSILON = 1e-8;
const FOOT_ITEMS = {
  rpg: {name: 'LONGHORN RPG', hold: 'rpg', use: 'rpg', weapon: true},
  wrench: {name: 'WRENCH', hold: 'wrench', use: 'repair'},
  taser: {name:'TASER', hold:'wrench', use:'stun', weapon:true},
  'bop-gun': {name: 'BOP GUN', hold: 'wrench', use: 'bop', weapon: true},
  hammer: {name: 'HAMMER', hold: 'wrench', use: 'build'},
  'ember-tongs': {name: 'TONGS AND EMBER', hold: 'wrench', use: 'carry'},
  'ember-pot': {name: 'EMBER POT', hold: 'wrench', use: 'carry'},
  'burning-brand': {name: 'BURNING BRAND', hold: 'wrench', use: 'swing'},
};
for (const gear of Object.values(SIGNATURE_GEAR)) {
  if (gear.id !== 'rpg')
    FOOT_ITEMS[gear.id] = {name: gear.name, hold: 'wrench', use: 'signature', weapon: true};
}
const DIRECT_SLOTS = Object.freeze({1: 'rpg', 2: 'wrench'});
const FOOT_ARENAS = ['fuel-run', 'convoy-raid', 'ambush-alley'];
const BELT_ROCKET_CAPACITY = 2;
const BELT_LOWER_SECONDS = .22;
const BELT_RAISE_SECONDS = .26;

function isFootArena(arena) {
  return FOOT_ARENAS.includes(arena?.mode) || arena?.format === 'convoy-raid';
}

// RADIO-HOLDOUT-HOME: each rocket crate taken in a hold-out carries one rocket more while it lasts.
export function footRocketCapacity(state) {
  const more = state.holdoutRockets > 0 ? state.holdoutRockets : 0;
  return (state.footWeapons?.belt && !isFootArena(state.arena) ? BELT_ROCKET_CAPACITY : T.rpgAmmo) + more;
}

function isWatchtower(state) {
  return !!state.arena?.worldJob?.open?.parts?.home?.tower;
}

function storyCarry(state) {
  const world = state.arena?.worldJob;
  const carry = night1Carry(world);
  if (carry) return carry;
  if (!world?.job || world.night1) return null;
  const {steps, stepIndex, stepState} = world.job;
  const loanSeconds = defenceBrandSeconds(world.threadDefence, state.stageTimeSec ?? 0);
  if (loanSeconds === null && !(steps[stepIndex]?.brand && stepState?.brandsUsed > 0)) return null;
  const heat = (loanSeconds ?? stepState.brandSeconds) > 0 ? 1 : 0;
  return {tool: 'burning-brand', name: heat ? FOOT_ITEMS['burning-brand'].name : 'SPENT BRAND', heat};
}

function beltItems(state) {
  if (isWatchtower(state)) return ['rpg'];
  const signature = state.crewGear?.id;
  const carry = storyCarry(state);
  return ['rpg', 'wrench', ...(signature && signature !== 'rpg' ? [signature] : []),
    'hammer', ...(carry ? [carry.tool] : []), 'taser', 'bop-gun'];
}

// A read-only projection used by the action dispatcher, the HUD and the hand model.
export function heldFootItem(state) {
  const id = state.footWeapons?.selected;
  if (!state.onFoot || !state.fighter || !state.footWeapons?.belt || !id ||
      (isWatchtower(state) && id !== 'rpg')) return null;
  const item = FOOT_ITEMS[id];
  if (!item || (item.use === 'signature' && state.crewGear?.id !== id)) return null;
  const carry = item.use === 'carry' || item.use === 'swing' ? storyCarry(state) : null;
  if ((item.use === 'carry' || item.use === 'swing') && carry?.tool !== id) return null;
  return {id, ...item, carry, ...(id === 'taser' && {charge:taserCharge(state.footWeapons.belt,state.stageTimeSec)}), name: carry?.name ?? item.name,
    ammo: id === 'rpg' ? state.footWeapons.ammo : item.use === 'signature' ? state.crewGear.ammo : null};
}

export function footItemRaised(weapons, time) {
  const motion = weapons?.belt?.motion;
  return !motion || time + EPSILON >= motion.readyAt;
}

// Travel is zero in hand and one below the frame.
export function footBeltPose(weapons, item, time) {
  const motion = weapons.belt.motion;
  if (motion?.outgoing && time + EPSILON < motion.raiseAt) {
    const elapsed = Math.max(0, time - motion.startedAt);
    return {item: motion.outgoing, travel: motion.from + elapsed / BELT_LOWER_SECONDS};
  }
  if (!item) return {item: null, travel: 1};
  if (footItemRaised(weapons, time)) return {item, travel: 0};
  const from = motion.outgoing ? 1 : motion.from;
  const elapsed = Math.max(0, time - motion.raiseAt);
  return {item, travel: Math.max(0, from - elapsed / BELT_RAISE_SECONDS)};
}

export function latchFootBeltTrigger(state, time = state.stageTimeSec) {
  const weapons = state.footWeapons, belt = weapons?.belt;
  if (!belt) return;
  if (!state.fighterInput.fire) belt.waitForRelease = false;
  else if (!footItemRaised(weapons, time)) belt.waitForRelease = true;
}

export function usingHeldFootItem(state, use) {
  return heldFootItem(state)?.use === use && state.status === 'racing' && !state.paused &&
    !state.fighter?.knockedDown && !(state.fighter?.bailTumbleSeconds > 0) &&
    footItemRaised(state.footWeapons, state.stageTimeSec) &&
    !!state.fighterInput?.fire && !state.footWeapons.belt.waitForRelease;
}

function equipBeltItem(duel, id, {quiet = false, fromEmpty = false} = {}) {
  const {state} = duel, {footWeapons: weapons, stageTimeSec: now} = state;
  if (weapons.bop && weapons.selected !== id) {
    if (!quiet) return false;
    weapons.bop = null;
  }
  if (weapons.selected === id && !fromEmpty) return true;
  const previous = weapons.selected;
  const priorItem = heldFootItem(state) ?? weapons.belt.motion?.incoming ?? null;
  const pose = fromEmpty ? {item: null, travel: 1} : footBeltPose(weapons, priorItem, now);
  const outgoing = pose.item && pose.item.id !== id && pose.travel < 1 ? pose.item : null;
  const raiseFrom = outgoing || !pose.item ? 1 : pose.travel;
  const raiseAt = now + (outgoing ? (1 - pose.travel) * BELT_LOWER_SECONDS : 0);
  if (previous !== id && FOOT_ITEMS[previous]?.use === 'signature') restoreRpgTiming(duel);
  if (id) weapons.belt.choice = id;
  weapons.selected = id;
  weapons.belt.motion = {outgoing, incoming: heldFootItem(state), startedAt: now, raiseAt,
    from: outgoing ? pose.travel : raiseFrom, readyAt: raiseAt + (id ? raiseFrom * BELT_RAISE_SECONDS : 0)};
  weapons.belt.waitForRelease = !!state.fighterInput.fire;
  weapons.fireHeld = weapons.belt.waitForRelease;
  if (state.crewGear) state.crewGear.fireHeld = weapons.fireHeld;
  state.fighter.gearMagnification = 1;
  weapons.lockTargetIndex = null;
  if (arsenalEnabled(duel)) delete weapons.lockTargetId;
  weapons.lockSeconds = 0;
  if (weapons.repairing) duel.emit({footRepairInterrupted: true});
  weapons.repairing = false;
  weapons.repairSeconds = weapons.repairAmount = 0;
  weapons.repairBlockedUntilRelease = weapons.fireHeld;
  showGear(duel);
  if (!quiet) {
    duel.emit({footGearChanged: id, arenaTell: {
      id: id ? 'foot-gear-draw' : 'foot-gear-stow',
      cue: id ? 'repair.start' : 'repair.interrupted', position: state.fighter,
    }});
  }
  return true;
}

export function footBeltAction(duel, action) {
  const {state} = duel, belt = state.footWeapons?.belt;
  if (!belt || !state.onFoot || !state.fighter || state.status !== 'racing' ||
      state.paused || state.fighter.knockedDown || state.fighter.bailTumbleSeconds > 0) return false;
  const items = beltItems(state);
  const selected = state.footWeapons.selected;
  if (action === 'draw') {
    const id = selected ? null : items.includes(belt.choice) ? belt.choice : items[0];
    return equipBeltItem(duel, id);
  }
  if (action !== 'previous' && action !== 'next') return false;
  const direction = action === 'next' ? 1 : -1;
  const index = items.indexOf(selected || belt.choice);
  const next = index < 0 ? direction === 1 ? 0 : items.length - 1
    : (index + direction + items.length) % items.length;
  return equipBeltItem(duel, items[next]);
}

export function syncFootBelt(duel) {
  const {state} = duel, weapons = state.footWeapons, belt = weapons?.belt;
  if (!belt || !state.onFoot || !state.fighter) return;
  const carry = storyCarry(state)?.tool ?? null;
  const world = state.arena?.worldJob;
  const loan = world?.activeLoan === 'cinders-hand-flamer' ||
    world?.threadDefence?.weapons.includes('hand-flamer') ? 'hand-flamer' : null;
  const gift = carry || (state.crewGear?.id === loan ? loan : null);
  const tower = isWatchtower(state);
  const previousGift = belt.gift;
  belt.gift = gift;
  const climbed = tower && !belt.tower;
  belt.tower = tower;
  if (climbed) equipBeltItem(duel, 'rpg', {quiet: true});
  else if (!tower && gift && gift !== previousGift) equipBeltItem(duel, gift, {quiet: true});
  else if (weapons.selected && !heldFootItem(state)) equipBeltItem(duel, null, {quiet: true});
}

const length = (x, y, z) => Math.hypot(x, y, z);
export function homeRocketReach(duel) {
  const tower = duel.state.arena?.worldJob?.open?.parts.home?.tower;
  return tower?.progress === 1 ? tower.row?.level === 2 ? HOME_BRACING.rocketReach : HOME_TOWER.rocketReach : 1;
}

function showGear(duel) {
  const state = duel.state, weapons = state.footWeapons;
  if (weapons.belt) {
    const item = heldFootItem(state);
    if (item?.use === 'signature') showSignatureGear(duel);
    else state.footGear = item && {name: item.name, ammo: item.ammo};
    return;
  }
  if (crewGearEnabled(duel) && state.crewGear &&
      weapons.selected === state.crewGear.id && weapons.selected !== 'rpg') {
    showSignatureGear(duel); return;
  }
  state.footGear = weapons.selected === 'wrench'
    ? {name: 'WRENCH', ammo: null}
    : {name: 'LONGHORN RPG', ammo: weapons.ammo};
}

// The gear line names what is in the player's hands again after something else changed the crew or the selection (a
// defence that lends the hand flamer and gives the crew's own gear back, ASH-WAGON-FIXES).
export function showFootGear(duel) {
  if (duel.state.footWeapons) showGear(duel);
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
  if (duel.featureFlags?.enabled('belt') === true) {
    state.footWeapons.selected = null;
    state.footWeapons.belt = {choice: 'rpg', lastWeapon: 'rpg', waitForRelease: false,
      gift: null, tower: false, buildHeld: false};
    state.footWeapons.ammo = footRocketCapacity(state);
  }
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
  if (weapons.belt) {
    weapons.bop = null;
    const fight = isFootArena(state.arena);
    const lastWeapon = weapons.belt.lastWeapon;
    const arenaWeapon = beltItems(state).includes(lastWeapon) ? lastWeapon : 'rpg';
    equipBeltItem(duel, fight ? arenaWeapon : null, {quiet: true, fromEmpty: true});
    weapons.belt.gift = null;
    syncFootBelt(duel);
  }
  showGear(duel);
}

export function selectFootGear(duel, slot) {
  const state = duel.state, weapons = state.footWeapons;
  if (isWatchtower(state) && slot !== 1) return false;
  if (weapons?.belt) {
    const id = slot === 3 ? state.crewGear?.id : DIRECT_SLOTS[slot];
    if (!state.onFoot || !state.fighter || state.status !== 'racing' || state.paused ||
        state.fighter.knockedDown || state.fighter.bailTumbleSeconds > 0 || !id) return false;
    return equipBeltItem(duel, id);
  }
  if (slot === 3) return selectSignatureGear(duel);
  const selected = DIRECT_SLOTS[slot];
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

function reportBeltShot(belt, weapon) {
  belt.shot = {serial: (belt.shot?.serial ?? 0) + 1, weapon};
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
  if (weapons.belt) reportBeltShot(weapons.belt, 'rpg');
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
  const belt = state.footWeapons?.belt;
  if (belt && state.fighter && state.status === 'racing' && !state.paused) {
    syncFootBelt(duel);
    const input = state.fighterInput;
    if (input.homeBuild && !belt.buildHeld && job?.open?.parts?.home?.on &&
        !isWatchtower(state) && !state.fighter.knockedDown) equipBeltItem(duel, 'hammer');
    belt.buildHeld = !!input.homeBuild;
  }
  const heldItem = belt ? heldFootItem(state)?.id : job?.night1 ? night1Carry(job)?.tool
    : brandSwingReady(state) ? 'burning-brand' : state.footWeapons?.selected;
  stepHeldFootItem(duel, dt, heldItem);
}

export function stepHeldFootItem(duel, dt, heldItem) {
  const state = duel.state, fighter = state.fighter, weapons = state.footWeapons;
  if (!state.onFoot || !fighter || !weapons || !combatArmorEnabled(duel) ||
      state.status !== 'racing' || state.paused || !(dt > 0)) return;
  const job = state.arena?.worldJob;
  const belt = weapons.belt;
  const item = belt ? heldFootItem(state) : null;
  if (belt) latchFootBeltTrigger(state);
  const enabled = belt ? item?.id === heldItem && !!item &&
    footItemRaised(weapons, state.stageTimeSec) && !belt.waitForRelease : heldItem === weapons.selected;
  const input = enabled ? state.fighterInput
    : {...state.fighterInput, fire: false, aim: !belt && !job?.night1 && state.fighterInput.aim};
  if (!belt && !legacyWeaponReady(duel, fighter, weapons, input, job)) return;
  if (belt && isWatchtower(state) && job.open.parts.home.tower.progress !== 1) {
    recordFootWeaponFrame(weapons, fighter, state.armor, input.fire);
    return;
  }
  const hit = fighter.knockedDown ||
    weapons.lastHealth !== null && fighter.health < weapons.lastHealth - EPSILON ||
    state.armor < weapons.lastArmor - EPSILON;
  const direction = aimDirection(fighter);
  // Signature gear still needs upkeep, even when stowed.
  const signature = item?.use === 'signature' ? state.crewGear : null;
  const crewUsedAt = signature?.lastFireAt, turretUsedAt = signature?.lastTurretFireAt;
  const wasFlaming = fighter.flaming;
  const signatureSelected = stepSignatureGear(duel, dt, input);
  if (signatureSelected && signature) {
    const fired = (fighter.flaming && !wasFlaming) || signature.lastFireAt !== crewUsedAt ||
      signature.lastTurretFireAt !== turretUsedAt;
    if (fired) reportBeltShot(belt, item.id);
    if (fired || fighter.flaming) belt.lastWeapon = item.id;
  }
  const use = belt ? item?.use : FOOT_ITEMS[weapons.selected]?.use;
  if (use === 'stun' && input.fire && !weapons.fireHeld && !fighter.knockedDown && !(fighter.bailTumbleSeconds > 0) && fireTaser(duel,direction)) {
    reportBeltShot(belt, item.id);
    belt.lastWeapon = item.id;
  }
  if (belt && (weapons.bop || use === 'bop')) {
    const pressed = use === 'bop' && input.fire && !weapons.fireHeld && !fighter.knockedDown && !(fighter.bailTumbleSeconds > 0);
    if (stepBopGun(duel, dt, pressed, direction)) { reportBeltShot(belt, item.id); belt.lastWeapon = item.id; }
  }
  if (!signatureSelected && use === 'rpg' && !fighter.knockedDown &&
      !(fighter.bailTumbleSeconds > 0)) {
    advanceLock(duel, fighter, weapons, input, dt, direction);
    if (input.fire && !weapons.fireHeld &&
        launchRpg(duel, weapons, fighter, dt, direction) && belt) belt.lastWeapon = 'rpg';
  } else {
    weapons.lockTargetIndex = null;
    weapons.lockSeconds = 0;
    if (use === 'repair') stepWrench(duel, weapons, fighter, input, dt, hit || fighter.bailTumbleSeconds > 0);
  }
  const townBrand = job?.job?.steps[job.job.stepIndex]?.townEnding;
  if (use === 'swing' && !job?.night1 && !townBrand && input.fire && !weapons.fireHeld && usingHeldFootItem(state, 'swing'))
    duel.emit({arenaTell: {id: 'brand-swing', cue: 'world.brand.swing', position: fighter}});
  recordFootWeaponFrame(weapons, fighter, state.armor, input.fire);
}

function recordFootWeaponFrame(weapons, fighter, armor, fire) {
  weapons.fireHeld = !!fire;
  weapons.lastHealth = fighter.health;
  weapons.lastArmor = armor;
  weapons.lastX = fighter.x;
  weapons.lastZ = fighter.z;
}

// Compatibility for the switch-off game. Remove this with its flag-off views at release.
function legacyWeaponReady(duel, fighter, weapons, input, job) {
  if (job?.open && job.job.steps[job.job.stepIndex]?.kind === 'roam' && duel.featureFlags?.enabled('story-choices'))
    weapons.lowered = openWeaponLowered(duel, fighter, weapons, input, job.open.world);
  else if (weapons.lowered !== undefined) delete weapons.lowered;
  // HOME-GROUND-2: on his own ground the launcher is lowered (a hammer is in his hands while he builds) until the fire
  // key takes it back, as in town (src/world/open/parts/home.js).
  const home = job?.open?.parts?.home;
  if (home?.on === true && home.onGround === true && home.armed !== true && !input.fire) weapons.lowered = true;
  if (home?.tower) {
    weapons.lowered = false;
    if (home.tower.progress !== 1) { weapons.fireHeld = !!input.fire; return false; }
  }
  if (job?.night2?.holstered) {
    weapons.fireHeld = !!input.fire;
    fighter.flaming = false;
    return false;
  }
  return true;
}
