import {waterEasy} from '../story/water-easy.js';
import {FUEL_RULES, stepFuelRun} from './modes/fuel-run.js';
import {BOUNTY_RULES, stepBountyHunt, noteBountyWreck, bountyRanking,
  bountyTopTied, bountyDamageWinner} from './modes/bounty-hunt.js';
import {stepFootTransition} from '../onfoot-transition.js';
import {strikeFighterFromVehicles} from '../onfoot-race.js';
import {stepCombat} from '../combat.js';
import {arenaActor, arenaParticipant} from '../combat-teams.js';
import {containInArena, floorLimit, liesInStands, worldPose} from './arena-floor.js';
import {pilotStep} from './arena-pilot.js';
import {stepShowWeaponMotion} from '../bowl/bowl-weapons.js';
import {climbGoal} from '../bowl/bowl-crowd-ramp.js';
import {stepKnock, stepWreckSlide} from '../vehicle-knock.js';
import {thinkBrain, STYLE_ORDER, ARENA_FEEL} from './arena-brains.js';
import {spawnSlots} from './venues.js';
import {warlordFight} from '../warlords/index.js';
import {WARLORD_RULES, noteWarlordWreck, stepWarlordClock, teamTotal} from './warlord-event.js';
import {CONVOY_RULES, initializeConvoyRaid, stepConvoyRig,
  stepConvoyRaid} from './modes/convoy-raid.js';
import {AMBUSH_RULES, stepAmbushAlley, ambushBuggySpawn, ambushFortTargets,
  damageAmbushFort} from './modes/ambush-alley.js';
import {keepSiteGroundForResults} from '../world/open/site-ground.js';
import {activeTalkStep, walkDuringTalk} from '../world/jobs/steps/talk.js';
import {isCarriedFootFighter} from '../world/jobs/foot-fight-rule.js';
import {createWorldJob, cleanupWorldJobLoan, initializeWorldJob, stepWorldJob, worldJobPilotGoal, prepareWorldJobControls} from './modes/world-job.js';
import {stepRaiders} from '../raiders.js';
import {sweepObstacle} from '../collision.js';
import {armorDamageFor} from '../combat-armor.js';
import {scablandsGround, scablandsLanded} from '../sim-scablands.js';

// Arena event rules (docs/SCRAPDOME.md sections 3 and 7). `state.arena` is the
// whole event; its presence replaces laps, finish, traffic, police and raiders.

export const ARENA_MODES = Object.freeze({
  'convoy-raid': Object.freeze({timeLimitSec: CONVOY_RULES.timeLimitSec,
    suddenDeathSec: Infinity, maxOpponents: 3}),
  'ambush-alley': Object.freeze({timeLimitSec: AMBUSH_RULES.timeLimitSec,
    suddenDeathSec: AMBUSH_RULES.suddenDeathSec, maxOpponents: AMBUSH_RULES.maxOpponents}),
  'bounty-hunt': Object.freeze({timeLimitSec: BOUNTY_RULES.timeLimitSec,
    suddenDeathSec: BOUNTY_RULES.suddenDeathSec, maxOpponents: 3}),
  'fuel-run': Object.freeze({timeLimitSec: FUEL_RULES.timeLimitSec, suddenDeathSec: Infinity, maxOpponents: 3}),
  'world-job': Object.freeze({timeLimitSec: Infinity, suddenDeathSec: Infinity, maxOpponents: 3}),
  warlord: Object.freeze({timeLimitSec: WARLORD_RULES.timeLimitSec,
    suddenDeathSec: WARLORD_RULES.suddenDeathSec, maxOpponents: 2}),
  'last-car-rolling': Object.freeze({waterEasyArmorScale: .8, timeLimitSec: 150, suddenDeathSec: 30, maxOpponents: 3}),
});

// Computer drivers are named, so callouts read "YOU WRECKED GASKET", and the
// default field is varied. The Titan stays reserved for a later event.
export const ARENA_DRIVER_NAMES = Object.freeze(['GASKET', 'RIVET', 'SPROCKET']);
export const ARENA_FIELD = Object.freeze(['dusthawk_rally', 'aurora_gt', 'stuttgart_959s', 'banshee_muscle', 'falcone_f42', 'viper_proto']);

export const ARENA_RULES = Object.freeze({
  creditWindowSec: 5, protectedSec: 2, respawnSpeedMph: 12, spawnClearMetres: 12,
  // Ordinary cars keep the 10–14 wreck pace with measured scenery clearances.
  armorScale: 1.21,
});

export function createArenaEvent({mode, venueId, opponentBrains, course, job}) {
  const rules = ARENA_MODES[mode];
  const participants = [{id: 'player', team: 'player', kind: 'player', brain: null, name: 'YOU'}];
  opponentBrains.forEach((brain, index) => participants.push({id: `cpu-${index + 1}`,
    team: `cpu-${index + 1}`, kind: 'cpu', brain: brain || STYLE_ORDER[index % STYLE_ORDER.length],
    name: ARENA_DRIVER_NAMES[index % ARENA_DRIVER_NAMES.length]}));
  return {
    version: 1, venueId, mode, phase: 'countdown',
    clockSec: 0, timeLimitSec: rules.timeLimitSec, suddenDeathSec: 0, suddenDeathLimitSec: rules.suddenDeathSec,
    participants: participants.map(p => ({...p, wrecks: 0, wrecked: 0, damageDealt: 0,
      lastHitBy: null, lastHitAt: -Infinity, protectedSec: 0, targetId: null, targetHeldSec: 0,
      reactionSec: 0, goal: null, wreckCounted: false, spawnSlot: null})),
    spawnSlots: spawnSlots(course),
    result: null,
    ...(mode === 'world-job' ? {worldJob: createWorldJob(job)} : {}),
  };
}

// Evenly spread starting slots: the player first, then around the ring.
export function startingSlots(slotCount, carCount) {
  return Array.from({length: carCount}, (_, index) => Math.round(index * slotCount / carCount) % slotCount);
}

// Kyle kept the released warlord fights. Their base armor stays at half of
// race armor, before the existing boss multiplier; ordinary modes are tuned.
export function applyArenaArmor(duel) {
  const scale = duel.state.arena?.mode === 'warlord' ? .5 : ARENA_RULES.armorScale;
  for (const actor of [duel.state, ...duel.state.opponents]) {
    if (!Number.isFinite(actor.maxArmor)) continue;
    const easyScale = duel.state.arena.mode === 'bounty-hunt' ? BOUNTY_RULES.waterEasyArmorScale :
      ARENA_MODES[duel.state.arena.mode].waterEasyArmorScale;
    actor.maxArmor *= waterEasy(duel) && actor !== duel.state && easyScale ? easyScale : scale;
    actor.armor = actor.maxArmor;
  }
  initializeConvoyRaid(duel);
}

// Put a car at a pose with the kinematic state of a fresh start.
export function placeActor(duel, actor, pose, speedMph = 0) {
  actor.s = actor.prevS = pose.s; actor.lateral = actor.prevLateral = pose.lateral;
  actor.headingError = pose.headingError || 0;
  actor.speedMph = speedMph; actor.yawVelocity = 0; actor.pushVelocity = 0; actor.slipAngle = 0; if(Object.hasOwn(actor,'tyreSlip'))actor.tyreSlip = 0;
  actor.steerVisual = 0; actor.drifting = false; actor.boosting = false;
  actor.airborne = false; actor.airHeight = 0; actor.prevAirHeight = 0; actor._jumpY = null;
  actor._verticalSpeed = 0; actor._jumpOrigin = null; actor._ramVerticalSpeed = 0;
  // A caller placing a car on a lower floor supplies its height. Without one,
  // support chooses the upper floor on the next step as before.
  actor.groundHeight = Number.isFinite(pose.height) ? pose.height : null;
  actor.prevGroundHeight = actor.groundHeight; actor.terrainPitch = null;
  actor.terrainRoll = null; actor.tumble = null; actor.impactTimer = 0;
  actor._arenaWatch = null; actor._arenaReverseSec = 0; actor._arenaGraceSec = 0; actor._arenaUTurn = 0;
  actor.knock = null;
  if (actor === duel.state) {
    actor.gear = 0; actor.autoShiftCooldown = 0; actor.revs = 0; actor.overrevSec = 0; actor.reverseHoldSec = 0;
    actor.crashSpin = 0; actor.impactDuration = 0; actor.offRoad = false;
  }
}

function enemiesOf(duel, participant) {
  return duel.state.arena.participants.filter(other => other !== participant && other.team !== participant.team)
    .map(other => arenaActor(duel, other.id)).filter(actor => actor && !actor.combatWrecking);
}

// The free slot farthest from enemies (docs/SCRAPDOME.md 3, Respawn).
export function chooseRespawnSlot(duel, participant) {
  const state = duel.state, arena = state.arena, self = arenaActor(duel, participant.id);
  const others = [state, ...state.opponents].filter(actor => actor !== self && !actor.combatWrecking);
  const enemies = enemiesOf(duel, participant);
  let best = null, bestScore = -Infinity;
  for (const slot of arena.spawnSlots) {
    const at = duel.course.worldAt(slot.s, slot.lateral);
    const clear = others.every(actor => {
      const pose = worldPose(duel, actor);
      return Math.hypot(pose.x - at.x, pose.z - at.z) >= ARENA_RULES.spawnClearMetres;
    });
    if (!clear) continue;
    const score = enemies.length ? Math.min(...enemies.map(actor => {
      const pose = worldPose(duel, actor);
      return Math.hypot(pose.x - at.x, pose.z - at.z);
    })) : 0;
    if (score > bestScore) { best = slot; bestScore = score; }
  }
  return best || arena.spawnSlots[0];
}

export {ARENA_FEEL} from './arena-brains.js';

function respawn(duel, participant, actor) {
  const slot = chooseRespawnSlot(duel, participant);
  placeActor(duel, actor, slot, ARENA_RULES.respawnSpeedMph);
  participant.spawnSlot = slot.index;
  actor.armor = actor.maxArmor;
  actor.combatWrecking = false; actor.combatWreckTimer = 0; actor.combatWreckSite = null;
  actor.combatTerrainIncident = null;
  participant.protectedSec = ARENA_RULES.protectedSec;
  participant.wreckCounted = false;
  participant.goal = null; participant.reactionSec = 0;
  participant.tellLeft = 0; participant.chargeReady = false; actor.arenaTellSec = 0;
  actor.arenaShimmerSec = ARENA_FEEL.shimmerSec;
  warlordFight(duel, actor)?.reset?.(duel, actor);
  if (actor === duel.state) {
    duel.state.invulnerableSec = Math.max(duel.state.invulnerableSec, ARENA_RULES.protectedSec);
    duel.state.impactTimer = 0; duel.state.crashFlash = 0;
  }
  duel.emit({arenaRespawn: {id: participant.id, slot: slot.index}});
}

// Wrecks become points exactly once, credited to the last recent attacker.
function creditWrecks(duel) {
  const state = duel.state, arena = state.arena;
  for (const participant of arena.participants) {
    const actor = arenaActor(duel, participant.id);
    if (participant.decoy || !actor?.combatWrecking || participant.wreckCounted) continue;
    participant.wreckCounted = true;
    participant.wrecked++;
    const recent = participant.lastHitBy &&
      state.stageTimeSec - participant.lastHitAt <= ARENA_RULES.creditWindowSec;
    const credited = recent && participant.wreckScorable !== false
      ? arena.participants.find(p => p.id === participant.lastHitBy) : null;
    if (credited) credited.wrecks++;
    const bountyDecision = noteBountyWreck(duel, participant, credited);
    participant.lastHitBy = null; participant.lastHitAt = -Infinity;
    duel.emit({arenaWreck: {victimId: participant.id, creditedId: credited?.id || null}});
    if (credited?.id === 'player') duel._callout(`YOU WRECKED ${participant.name}`, 2);
    else if (participant.id === 'player' && credited) duel._callout(`WRECKED BY ${credited.name}`, 2);
    const decision = bountyDecision || noteWarlordWreck(duel, participant, credited);
    if (decision) { finish(duel, decision.reason, decision.winnerId); return; }
  }
}

export function arenaRanking(arena) {
  if (arena.mode === 'bounty-hunt') return bountyRanking(arena);
  // Decoy cars (a warlord's copies) never score or place.
  const cars = arena.participants.filter(participant => !participant.decoy);
  if (arena.mode === 'fuel-run') return [...cars].sort((a, b) => b.fuelDelivered - a.fuelDelivered);
  // A warlord's side scores together: either car of a pair counts.
  const score = participant => arena.mode === 'warlord' ? teamTotal(arena, participant, 'wrecks') :
    participant.wrecks - participant.wrecked;
  return cars.map((participant, order) => ({participant, order})).sort((a, b) =>
    score(b.participant) - score(a.participant) ||
    b.participant.wrecks - a.participant.wrecks ||
    b.participant.damageDealt - a.participant.damageDealt || a.order - b.order).map(entry => entry.participant);
}

// The ranking with each side once, for lines that show places and a field
// size: a warlord's two cars are one side.
export function arenaTeams(arena) {
  const seen = new Set();
  return arenaRanking(arena).filter(participant => {
    const side = participant.team ?? participant.id;
    return !seen.has(side) && seen.add(side);
  });
}

function topTied(arena) {
  if (arena.mode === 'bounty-hunt') return bountyTopTied(arena);
  const [first, second] = arenaRanking(arena);
  if (arena.mode === 'fuel-run') return !!second && first.fuelDelivered === second.fuelDelivered;
  return !!second && first.wrecks - first.wrecked === second.wrecks - second.wrecked &&
    first.wrecks === second.wrecks;
}

function finish(duel, reason, winnerId = null) {
  const state = duel.state, arena = state.arena;
  if (arena.result) return;
  const ranked = arenaRanking(arena).map(participant => participant.id);
  const placings = arena.mode === 'ambush-alley' ?
    winnerId === 'player' ? ['player', 'cpu-1'] : ['raiders', 'player', 'cpu-1'] :
    winnerId ? [winnerId, ...ranked.filter(id => id !== winnerId)] : ranked;
  arena.phase = 'over';
  keepSiteGroundForResults(duel);
  cleanupWorldJobLoan(duel);
  arena.result = {placings, winnerId: placings[0], reason};
  state.status = 'arena_result';
  state.results = {arena: arena.result};
  const winner = arena.participants.find(p => p.id === placings[0]);
  if (reason !== 'people-harm-failed') duel._callout(arena.mode === 'world-job' && reason === 'rider-fight-lost' ? 'THE RIDERS WON' : arena.mode === 'world-job' ? 'JOB COMPLETE / YOU WIN' : arena.mode === 'ambush-alley' ?
    winnerId === 'player' ? 'AMBUSH ALLEY / YOU WIN' : 'THE FORT FELL' : winner.id === 'player' ?
    arena.mode === 'warlord' ? 'WARLORD DUEL / YOU WIN' : arena.mode === 'fuel-run' ? 'FUEL RUN / YOU WIN' :
      arena.mode === 'bounty-hunt' ? 'BOUNTY HUNT / YOU WIN' :
      arena.mode === 'convoy-raid' ? 'CONVOY RAID / YOU WIN' : 'LAST CAR ROLLING / YOU WIN' :
    `${winner.name} WINS`, 3);
  duel.emit({arenaPhase: {phase: 'over'}, arenaResult: {result: arena.result}});
}

export {finish as finishArenaEvent};

function stepClock(duel, dt) {
  const arena = duel.state.arena;
  if (arena.mode === 'convoy-raid' || arena.format === 'convoy-raid') {
    const decision = stepConvoyRaid(duel, dt);
    if (decision) finish(duel, decision.reason, decision.winnerId);
    return;
  }
  if (arena.mode === 'ambush-alley') {
    arena.phase = 'fight';
    arena.clockSec += dt;
    return;
  }
  if (arena.mode === 'warlord') {
    const decision = stepWarlordClock(duel, dt);
    if (decision) finish(duel, decision.reason, decision.winnerId);
    return;
  }
  if (arena.phase === 'countdown') {
    arena.phase = 'fight';
    duel.emit({arenaPhase: {phase: 'fight'}});
  }
  if (arena.phase === 'fight') {
    arena.clockSec = Math.min(arena.timeLimitSec, arena.clockSec + dt);
    if (arena.clockSec < arena.timeLimitSec) return;
    if (!topTied(arena)) return finish(duel, 'time');
    arena.phase = 'sudden-death';
    duel._callout(arena.mode === 'fuel-run' ? 'SUDDEN DEATH / NEXT DELIVERY WINS' : 'SUDDEN DEATH / NEXT WRECK WINS', 3);
    duel.emit({arenaPhase: {phase: 'sudden-death'}});
    return;
  }
  if (arena.phase === 'sudden-death') {
    if (arena.mode === 'fuel-run') { arena.suddenDeathSec += dt; return; }
    arena.suddenDeathSec = Math.min(arena.suddenDeathLimitSec, arena.suddenDeathSec + dt);
    if (arena.mode !== 'bounty-hunt' && !topTied(arena)) return finish(duel, 'sudden-death');
    if (arena.suddenDeathSec >= arena.suddenDeathLimitSec)
      finish(duel, 'damage', arena.mode === 'bounty-hunt' ? bountyDamageWinner(arena) : null);
  }
}

function stepWreckedActor(duel, actor, dt) {
  actor.combatWreckTimer = Math.max(0, (actor.combatWreckTimer || 0) - dt);
  actor.impactTimer = actor.combatWreckTimer;
  if (actor.knock) {
    // Physical wreck motion shares the existing recovery clock; a shove
    // cannot postpone respawn or create another wreck/damage event.
    stepWreckSlide(duel, actor, dt);
    containInArena(duel, actor, dt);
  } else actor.speedMph *= Math.exp(-3.2 * dt);
  if (actor === duel.state) duel.state.impactTimer = actor.combatWreckTimer;
  return actor.combatWreckTimer === 0;
}

// One fixed step of an arena event while status is 'racing'.
export function bowlFightPilotGoal(duel, actor, participant, goal, dt) {
  const drive = actor.bowlFightDrive;
  const opening = drive.opening;
  if (opening && duel.state.stageTimeSec < opening.joinsAt) {
    const waypoint = duel.course.worldAt(actor.s + opening.lookAhead, opening.lane);
    // A circling truck must not take up an arena pursuit slot or show a charge tell.
    return {x: waypoint.x, z: waypoint.z, speedMph: opening.speedMph, boost: false};
  }
  goal ??= thinkBrain(duel, participant, actor, dt);
  const target = arenaActor(duel, participant.targetId);
  let aim = goal;
  if (target) {
    const from = worldPose(duel, actor), at = worldPose(duel, target);
    const dot = (goal.x - from.x) * (at.x - from.x) + (goal.z - from.z) * (at.z - from.z);
    drive.retreatSec = dot < 0 ? (drive.retreatSec ?? 0) + dt : 0;
    if (drive.retreatSec >= 2 - 1e-8) aim = at;
  } else {
    drive.retreatSec = 0;
  }
  return {...goal, x: aim.x, z: aim.z, speedMph: Math.max(drive.minimum, Math.min(drive.maximum, goal.speedMph))};
}

export function stepArenaEvent(duel, dt) {
  const state = duel.state, arena = state.arena;
  const ambush = arena.mode === 'ambush-alley';
  const scablands = !!duel.course.def.scablands;
  const talk = activeTalkStep(state);
  if (talk) {
    // Dialogue freezes the combat clock. Let only the flamer's closing puff finish in this shot.
    const bursts = state.combat?.bursts;
    for (let i = (bursts?.length ?? 0) - 1; i >= 0; i--) {
      const puff = bursts[i];
      if (puff.fromHandFlamer && (puff.age += dt) >= 1.5) bursts.splice(i, 1);
    }
    if (walkDuringTalk(state)) {
      const input = state.fighterInput, interact = state.input.interact;
      state.fighterInput = {...input, fire: false, aim: false, interact: false};
      state.input.interact = false;
      stepFootTransition(duel, dt);
      input.lookX = state.fighterInput.lookX;
      input.lookY = state.fighterInput.lookY;
      state.fighterInput = input;
      state.input.interact = interact;
    }
    const decision = stepWorldJob(duel, talk.scene.autoAdvance ? dt : 0);
    if (decision) finish(duel, decision.reason, decision.winnerId);
    return;
  }
  state.stageTimeSec += dt; state.totalTimeSec += dt;
  const job = arena.worldJob?.job;
  if (arena.mode === 'world-job' && (arena.worldJob?.arrivalHold || job?.stepState.townEnding ||
      job?.steps[job.stepIndex]?.stationary || isCarriedFootFighter(job?.steps[job.stepIndex]))) {
    if (job?.steps[job.stepIndex]?.craneControls) prepareWorldJobControls(duel);
    state.speedMph = 0; state.pushVelocity = 0;
    if (arena.worldJob.job.stepState.townEnding && state.fighter) {
      state.fighter.speed = 0;
      state.fighter.flaming = false;
    }
    const decision = stepWorldJob(duel, dt);
    if (decision) finish(duel, decision.reason, decision.winnerId);
    return;
  }
  if (state.crashFlash > 0) state.crashFlash = Math.max(0, state.crashFlash - dt);
  state.invulnerableSec = Math.max(0, state.invulnerableSec - dt);
  state.damageCooldown = Math.max(0, state.damageCooldown - dt);
  state.calloutTimer = Math.max(0, state.calloutTimer - dt);
  for (const participant of arena.participants)
    participant.protectedSec = Math.max(0, participant.protectedSec - dt);
  for (const actor of [state, ...state.opponents])
    if (actor.arenaShimmerSec > 0) actor.arenaShimmerSec = Math.max(0, actor.arenaShimmerSec - dt);
  for (const actor of state.opponents)
    if (actor.damageCooldown > 0) actor.damageCooldown = Math.max(0, actor.damageCooldown - dt);

  stepCombat(duel, dt);

  const onFoot = (['fuel-run', 'convoy-raid', 'world-job'].includes(arena.mode) ||
    arena.format === 'convoy-raid' || ambush) && stepFootTransition(duel, dt);
  if(arena.mode==='world-job') prepareWorldJobControls(duel);
  if (ambush) {
    const spawn = ambushBuggySpawn(duel);
    if (spawn) {
      const actor = state.opponents.find(candidate => candidate.arenaRole === 'ambush-buggy');
      placeActor(duel, actor, spawn.pose);
      Object.assign(actor, {ambushWave: spawn.wave, finished: false, armor: actor.maxArmor,
        combatWrecking: false, combatWreckTimer: 0, combatWreckSite: null});
      const participant = arenaParticipant(duel, actor);
      participant.wreckCounted = false;
      participant.protectedSec = 0;
    }
  }
  const respawns = [];
  if (state.combatWrecking) { if (stepWreckedActor(duel, state, dt)) respawns.push(state); }
  else {
    if (onFoot) {
      state.reverseHoldSec = 0;
      state.input.throttle = state.speedMph < -.1 ? 1 : 0;
      state.input.brake = state.speedMph > .1 ? 1 : 0;
      state.input.steer = 0; state.input.boost = false;
      if (Math.abs(state.speedMph) <= .1) { state.speedMph = 0; state.gear = 0; state.autoShiftCooldown = 0; }
    }
    if (!onFoot || state.airborne || state.knock || state.tumble ||
        Math.abs(state.speedMph) > .1 || Math.abs(state.pushVelocity || 0) > .001) {
      if (!state.bowlWeapon || !stepShowWeaponMotion(duel, state, dt)) {
        duel._drive(dt);
        if (scablands) scablandsGround(duel, state, dt);
        duel._jump(state, dt);
        if (scablands) scablandsLanded(duel, state);
      }
    } else { state.prevS = state.s; state.prevLateral = state.lateral; }
    containInArena(duel, state, dt);
  }
  // A warlord's think may add or burst decoy cars: step a snapshot and skip any that left.
  for (const actor of [...state.opponents]) {
    if (!state.opponents.includes(actor) || ambush && actor.finished || actor.roadRider?.phase === 'home') continue;
    if (actor.roadRider?.phase === 'wrecked') { stepWreckedActor(duel, actor, dt); continue; }
    if (actor.combatWrecking) { if (stepWreckedActor(duel, actor, dt)) respawns.push(actor); continue; }
    const participant = arenaParticipant(duel, actor);
    if (actor.knock) {
      stepKnock(duel, actor, dt);
      containInArena(duel, actor, dt);
      continue;
    }
    if (arena.format === 'convoy-raid' &&
        warlordFight(duel, actor)?.motion?.(duel, actor, dt) === true) {
      containInArena(duel, actor, dt);
      continue;
    }
    if (stepConvoyRig(duel, actor, dt)) {
      containInArena(duel, actor, dt);
      continue;
    }
    const goal = arena.mode === 'world-job' ? worldJobPilotGoal(duel, actor, dt) : null;
    const bowlDrive = actor.bowlFightDrive && duel.course.def.bowl &&
      duel.featureFlags?.enabled('titan-bowl') === true;
    const chosen = bowlDrive ? bowlFightPilotGoal(duel, actor, participant, goal, dt)
      : goal || thinkBrain(duel, participant, actor, dt);
    // BOWL-TOW (insane mode): a rival that is following the driver steers for the crowd ramp.
    const pilotGoal = bowlDrive ? climbGoal(duel, actor, chosen) : chosen;
    if (warlordFight(duel, actor)?.motion?.(duel, actor, dt) === true) {
      containInArena(duel, actor, dt);
      continue;
    }
    if (!actor.bowlWeapon || !stepShowWeaponMotion(duel, actor, dt, pilotGoal)) {
      pilotStep(duel, actor, pilotGoal, dt);
      if (scablands) scablandsGround(duel, actor, dt);
      if (!duel._ramFlight(actor, dt)) duel._jump(actor, dt);
      if (scablands) scablandsLanded(duel, actor);
    }
    containInArena(duel, actor, dt);
  }
  duel._collisions();
  // A collision can nudge a sliding wreck too; keep it on the floor without
  // wall damage or events, since it is already out of the fight.
  const limit = floorLimit(duel);
  for (const actor of [state, ...state.opponents]) {
    if (!actor.combatWrecking) containInArena(duel, actor, 0);
    else if (Math.abs(actor.lateral) > limit && !liesInStands(duel, actor)) actor.lateral = Math.sign(actor.lateral) * limit;
  }
  duel._crushProps(state);
  for (const actor of state.opponents) duel._crushProps(actor);
  if (ambush) {
    for (const actor of state.opponents) {
      if (actor.arenaRole !== 'ambush-buggy' || actor.finished || actor.combatWrecking ||
          arena.ambushAlley.gapLeftSec > 0) continue;
      actor.ambushRamCooldown = Math.max(0, (actor.ambushRamCooldown || 0) - dt);
      const start = duel.course.groundAt(actor.prevS, actor.prevLateral);
      const end = duel.course.groundAt(actor.s, actor.lateral);
      const hit = ambushFortTargets(duel).find(target => sweepObstacle(start, end,
        target, end.heading + actor.headingError, duel._vehicleSpec(actor)));
      if (hit && actor.ambushRamCooldown === 0 && Math.abs(actor.speedMph) > 5) {
        damageAmbushFort(duel, armorDamageFor('ram', {relativeKph: Math.abs(actor.speedMph) * 1.609344}),
          {source: 'ram', owner: actor.arenaId, hitPosition: {x: hit.x, y: hit.y, z: hit.z}});
        actor.ambushRamCooldown = 1;
      }
    }
    stepRaiders(duel, dt);
  }

  if (onFoot) strikeFighterFromVehicles(duel);
  const fuelDecision = arena.mode === 'fuel-run' ? stepFuelRun(duel, dt) : null;
  const ambushDecision = ambush ? stepAmbushAlley(duel, dt) : null;
  const worldJobDecision = arena.mode === 'world-job' ? stepWorldJob(duel, dt) : null;
  if (arena.mode === 'world-job') stepRaiders(duel, dt);
  creditWrecks(duel);
  if (arena.result) return;
  if (arena.mode === 'bounty-hunt') stepBountyHunt(duel, dt);
  if (fuelDecision) { finish(duel, fuelDecision.reason, fuelDecision.winnerId); return; }
  if (ambushDecision) { finish(duel, ambushDecision.reason, ambushDecision.winnerId); return; }
  if (worldJobDecision) { finish(duel, worldJobDecision.reason, worldJobDecision.winnerId); return; }
  if (!ambush) for (const actor of respawns) {
    const fight = arena.worldJob?.riderFight;
    const lostTarget = fight?.outcome === 'lost' && fight.index === arena.worldJob.job.stepIndex &&
      (actor === state || actor.arenaId === fight.targetId);
    if (actor.roadRider || lostTarget || actor === state && (arena.worldJob?.night2?.washCarUnavailable || arena.worldJob?.night1?.carUnavailable)) continue;
    respawn(duel, arenaParticipant(duel, actor), actor);
  }
  stepClock(duel, dt);
}
