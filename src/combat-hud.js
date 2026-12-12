import {promptControlOptions} from './controls-help.js';
import {NIGHT_2_SITES} from './world/jobs/night-2-sites.js';
import {night1Carry} from './world/night-1-presentation.js';
import {night1HearthReachable} from './world/jobs/night-1-rule.js';
import {stepReach} from './world/jobs/steps/reach.js';
import {footItemRaised, heldFootItem} from './onfoot-weapons.js';
import {HOME_CROPS} from './world/open/content/home-ground.js';
import {WEAPONS, ufoDestination} from './combat.js';
import {arenaMarker} from './screen-arena.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';
import {NOTORIETY_XP} from './notoriety.js';
import {WEAPON_IDS} from './weapon-upgrades.js';
import {CAR_SLOT_DIRECTIONS,CAR_SLOT_PAD} from './car-loadout.js';
import {wastelandRulesActive} from './wasteland-access.js';
import {readFightSubtitle} from './fight-voices.js';
import {arsenalEnabled} from './combat-weapons.js';
import {carEffect} from './arsenal/car-effects.js';
import {convoyValveArmor} from './arena/modes/convoy-raid.js';
import {convoyPrompt} from './convoy-prompt.js';
import {TIN_TOWN_GATE} from './world/tin-town-gate.js';
import {brandHudStep} from './world/world-hud.js';
import {BRAND_RULE} from './world/jobs/brand-rule.js';
import {FOOT_FIGHT_RULE} from './world/jobs/foot-fight-rule.js';
import {brandWaysFor, prepareBrandWays, townCarWay} from './world/jobs/brand-ways.js';
import {brandSites} from './world/jobs/brand-sites.js';
import {bowlHealth, bowlSegmentsMarkup, drawBowlSegments} from './bowl/bowl-hud.js';
import {createHoldoutHud} from './world/open/holdout-hud.js';

export function footBrandDirection(state) {
  const worldJob = state?.arena?.mode === 'world-job' && state.arena.worldJob;
  const job = worldJob?.job, step = job?.steps?.[job.stepIndex];
  if (state?.status !== 'racing' || !state.onFoot || !state.fighter || !step?.brand) return null;
  const fighter = state.fighter;
  const target = brandHudStep(step, job.stepState, fighter).target;
  if (!target) return null;
  const at = target.position ?? target;
  // The arrow leads by a way that can be walked (round the forge and the shacks), and the metres are that walk's; where
  // no way is known it points straight at the place, as it always did.
  const grid = worldJob.solidGrid?.movers ?? worldJob.solidGrid;
  const way = grid && target.id ? brandWaysFor(step, grid)?.aim(fighter, target.id) : null;
  const toward = way ?? at;
  const dx = toward.x - fighter.x, dz = toward.z - fighter.z;
  const bearing = Math.atan2(dx, dz) - (fighter.yaw || 0);
  const name = target.id === step.hearth?.id ? 'THE HEARTH'
    : ['pump', 'tower', 'mast'].includes(target.id) ? `${target.id.toUpperCase()} LAMP`
      : (target.name ?? 'Auntie Solder').toUpperCase();
  const flatGap = Math.hypot(at.x - fighter.x, at.z - fighter.z);
  // "AT THE LAMP" is said only where standing lights it: a dark lamp, with the brand burning. A lit lamp that relights the
  // brand has its own, shorter reach, and the row keeps its metres there (the review of 18 November 2026).
  const atLamp = step.places?.includes(target) && !job.stepState?.lamps?.[target.id] && (job.stepState?.brandSeconds ?? 0) > 0 &&
    flatGap <= BRAND_RULE.lampRadius;
  const metres = atLamp ? flatGap : way ? way.metres : flatGap;
  return {name, distance: metres < BRAND_RULE.lampDistanceDecimalsBelow ? metres.toFixed(1) : Math.round(metres),
    atLamp,
    angle: Math.round(Math.atan2(Math.sin(bearing), Math.cos(bearing)) * 180 / Math.PI)};
}

export function footStrikeReady(state) {
  const job = state.arena?.mode === 'world-job' && state.arena.worldJob?.job;
  const step = job?.stepState, fighter = state.fighter;
  return Boolean(state.onFoot && fighter && !fighter.knockedDown && !(fighter.bailTumbleSeconds > 0) &&
    step?.brandSeconds > 0 && step.brandAsh?.strikeCues?.ready && (!state.footWeapons?.belt ||
      heldFootItem(state)?.id === 'burning-brand' && footItemRaised(state.footWeapons, state.stageTimeSec)));
}

export function footLampProgress(state) {
  const job = state?.arena?.mode === 'world-job' && state.arena.worldJob?.job;
  const step = job?.steps?.[job.stepIndex], count = job?.stepState;
  if (!state.onFoot || !step?.brand || count?.townEnding) return null;
  if (step.kind === 'night-1-lamp' && step.attacked && count?.smothering)
    return {text: 'SMOTHERING THE GATE LAMP',
      fraction: clamp(1 - count.smotherSeconds / FOOT_FIGHT_RULE.lamp.smotherSeconds)};
  if (!(count?.brandSeconds > 0)) return null;
  const lamp = step.places?.find(place => place.id === count.lightingLamp);
  if (!lamp || !(count.lightingSeconds > 0)) return null;
  return {text: `LIGHTING THE ${(lamp.name ?? `${lamp.id} lamp`).toUpperCase()}`,
    fraction: Math.min(1, count.lightingSeconds / BRAND_RULE.lampSeconds)};
}

const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
export const combatSlotHidden = (slot, id, loanButton) =>
  slot === 3 ? loanButton !== (id === 'flamethrower') : loanButton;
// Rectangles include the pointer below the label. Stable actor order keeps
// stacked names predictable when several cars share one screen position.
export function stackOpponentLabels(labels, width, height, gap = 6) {
  const placed = [];
  for (const label of labels) {
    const w = Math.min(label.width, width), h = Math.min(label.height, height);
    const left = Math.max(0, Math.min(width - w, label.x - w / 2));
    const preferred = Math.max(0, Math.min(height - h, label.y - h));
    const intersectsX = other => left < other.left + other.width + gap &&
      left + w + gap > other.left;
    const nearby = placed.filter(intersectsX);
    const candidates = [preferred, 0, height - h,
      ...nearby.flatMap(other => [other.top - h - gap, other.top + other.height + gap])];
    candidates.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred) || a - b);
    const top = candidates.find(y => y >= 0 && y + h <= height &&
      nearby.every(other => y + h + gap <= other.top || y >= other.top + other.height + gap));
    // Normal play has at most 12 cars. If a very small viewport has no room,
    // hide the excess name instead of covering an already readable one.
    placed.push({...label, left, top: top ?? preferred, width: w, height: h, fits: top !== undefined});
  }
  return placed;
}

const zones = ['front', 'right', 'rear', 'left'];

export function combatHudEnabled(duel, state) {
  return state.mode === 'wasteland' && !!state.combat &&
    wastelandRulesActive(state) && state.status !== 'menu';
}

export function combatHudVisible(duel, state) {
  return combatHudEnabled(duel, state) && !state.paused &&
    ['racing', 'countdown', 'exploring'].includes(state.status);
}

export function armorPresentation(actor) {
  const max = Math.max(0, Number(actor?.maxArmor) || 0);
  const armor = Math.max(0, Math.min(max, Number(actor?.armor) || 0));
  return {value: Math.round(armor), max: Math.round(max), fraction: max ? clamp(armor / max) : 0};
}

// The armored tanker's body cannot be wrecked, so its bar counts the armor
// left on its three fuel valves, which is the damage a player can deal.
export function opponentArmorPresentation(state, actor) {
  const convoy = state?.arena?.convoy;
  if (!convoy || actor?.arenaId !== convoy.rigId) return {...armorPresentation(actor), valves: false};
  const {left, max, fraction} = convoyValveArmor(convoy);
  return {value: Math.ceil(left), max: Math.round(max), fraction, valves: true};
}

export function damageZoneFromChange(previous, current) {
  let direction = null, change = 0;
  for (const zone of zones) {
    const increase = (Number(current?.[zone]) || 0) - (Number(previous?.[zone]) || 0);
    if (increase > change) {direction = zone; change = increase;}
  }
  return direction;
}

export function fallbackOpponentPosition(course, player, opponent, index) {
  const at = course?.worldAt?.(player.s, player.lateral || 0);
  const target = course?.worldAt?.(opponent.s, opponent.lateral || 0);
  const heading = Number.isFinite(player.yaw) ? player.yaw :
    (at?.heading || 0) + (player.headingError || 0);
  const x = (target?.x || 0) - (at?.x || 0);
  const z = (target?.z || 0) - (at?.z || 0);
  const right = x * Math.cos(heading) - z * Math.sin(heading);
  const forward = x * Math.sin(heading) + z * Math.cos(heading);
  if (opponent.roadRider && forward < 0) {
    // A directly trailing car sits beside the mirror, with left and right threats at their respective edges.
    const side = Math.abs(right) < .1 ? (index % 2 ? 1 : -1) : Math.sign(right);
    const bearing = Math.atan2(Math.abs(right), -forward);
    return {x: .5 + side * Math.min(.38, .18 + bearing / Math.PI), y: .24 + Math.min(.28, bearing / Math.PI), direction: 'BEHIND'};
  }
  return {
    x: right < -5 ? .12 : right > 5 ? .88 : .5,
    y: forward < 0 ? .68 + index * .065 : .29 + index * .065,
    direction: forward < 0 ? 'BEHIND' : right < -5 ? 'LEFT' : right > 5 ? 'RIGHT' : 'AHEAD',
  };
}

let keptTownEntries = null;
const townEntries = () => keptTownEntries ??= brandSites().ashEntries;
// NIGHT-5-SCREENS: the "YOUR CAR" pill is a number the player can act on only while the car is near. Past about 300 m (2,776 m
// at Night 5's hearth and tower) it is hidden, in every chapter; it comes back as they walk toward the car.
export const CAR_PILL_METRES = 300;
export const carPillShown = metres => !(metres > CAR_PILL_METRES);
export function footCarDirection(course, state) {
  const fighter = state?.fighter;
  if (!fighter) return {distance: 0, angle: 0};
  const car = course?.groundAt?.(state.s, state.lateral || 0);
  if (!car) return {distance: 0, angle: 0};
  // Run Him Down starts on foot among Tin Town's shacks: there the arrow leads by a way that can be walked, as the
  // lamps' arrow does (it pointed through a shack, and Claude stood against a wall 36 m from the car).
  const world = state.arena?.mode === 'world-job' ? state.arena.worldJob : null, step = world?.job?.steps?.[world.job.stepIndex];
  const grid = world?.solidGrid?.movers ?? world?.solidGrid;
  const way = step?.bellows && grid ? townCarWay(step, grid, car, townEntries())?.aim(fighter, 'car') : null;
  const homeMachine = world?.open?.parts.home?.on && ['flatbed', 'drill', 'excavator'].includes(world.definition?.vehicle);
  const gate = TIN_TOWN_GATE, centre = NIGHT_2_SITES.hearthFront.position;
  const inTown = fighter.z < gate.z && fighter.z >= centre.z - 100 && Math.abs(fighter.x - centre.x) < 100;
  const throughGate = homeMachine && inTown && car.z >= gate.z;
  const toward = throughGate ? gate : way ?? car;
  const dx = toward.x - fighter.x, dz = toward.z - fighter.z;
  const bearing = Math.atan2(dx, dz) - (fighter.yaw || 0);
  return {distance: Math.round(throughGate ? Math.hypot(dx, dz) + Math.hypot(car.x - gate.x, car.z - gate.z) : way ? way.metres : Math.hypot(dx, dz)),
    angle: Math.round(Math.atan2(Math.sin(bearing), Math.cos(bearing)) * 180 / Math.PI)};
}

export function bountyArrowPresentation(course, state, projected = []) {
  const arena = state.arena, bounty = arena?.mode === 'bounty-hunt' && arena.bountyHunt;
  if (!bounty || bounty.pendingVictimId) return null;
  if (bounty.markedId === 'player') return {x: .5, y: .62, angle: 180, text: 'YOU CARRY THE BOUNTY'};
  const index = state.opponents.findIndex(actor => actor.arenaId === bounty.markedId);
  const actor = state.opponents[index];
  if (!actor || actor.combatWrecking || actor.finished || actor.crushed) return null;
  const projectedCar = projected.find(item => item.index === index);
  const exact = projectedCar?.visible === true;
  const position = exact ? projectedCar : fallbackOpponentPosition(course, state, actor, 0);
  const name = arena.participants.find(p => p.id === bounty.markedId)?.name || 'MARKED CAR';
  return {x: Math.max(.11, Math.min(.89, position.x)), y: Math.max(.14, Math.min(.72, position.y - (exact ? .1 : 0))),
    angle: exact ? 180 : {AHEAD: 0, RIGHT: 90, BEHIND: 180, LEFT: -90}[position.direction],
    text: `BOUNTY · ${name}${exact ? '' : ' · ' + position.direction}`};
}

// While carrying fuel, a row of the way column points to the player's own depot with an
// arrow in the depot colour, turned to the way the car (or fighter) is facing (BOXES-ASIDE-ALL).
export function fuelArrowPresentation(course, state) {
  const arena = state.arena, fuel = arena?.mode === 'fuel-run' && arena.fuelRun;
  const me = fuel && arena.participants.find(p => p.id === 'player');
  const depot = fuel && fuel.depots.find(d => d.participantId === 'player');
  if (!me?.fuelCanisterId || !depot) return null;
  const target = course.worldAt(depot.s, depot.lateral);
  const foot = state.onFoot && state.fighter;
  const at = foot ? state.fighter : course.worldAt(state.s, state.lateral || 0);
  const heading = foot ? (state.fighter.yaw || 0) :
    Number.isFinite(state.yaw) ? state.yaw : (at.heading || 0) + (state.headingError || 0);
  const x = target.x - at.x, z = target.z - at.z;
  const right = x * Math.cos(heading) - z * Math.sin(heading);
  const forward = x * Math.sin(heading) + z * Math.cos(heading);
  const distance = Math.round(Math.hypot(x, z));
  return {angle: Math.round(Math.atan2(right, forward) * 180 / Math.PI), distance, color: depot.color,
    name: `${depot.colorName} DEPOT`, text: `${depot.colorName} DEPOT · ${distance} m`};
}

function rocketRestockWords(state) {
  const job = state.arena?.worldJob;
  const home = job?.open?.parts?.home;
  if (job?.night1?.carUnavailable || job?.night2?.washCarUnavailable)
    return 'Your car will have more rockets on your next outing.';
  if (job?.carHeldBy) return 'Get more rockets from your car once you recover it.';
  if (job?.vehicle?.id === 'flatbed' && home?.flatbedAway)
    return 'Get more rockets from the flatbed when it returns.';
  if (state.combatWrecking) return 'Get more rockets when your car recovers.';
  if (home?.tower) return 'Climb down and get more rockets from your car.';
  return 'Get back in your car for more rockets.';
}

export function footAmmoPresentation(state) {
  const belt = state?.footWeapons?.belt;
  const item = belt ? heldFootItem(state) : null;
  if (belt && !item) return {name: 'EMPTY HANDS', ammo: ''};
  if (item?.id === 'rpg') return {
    name: item.name,
    ammo: `ROCKETS ${item.ammo}`,
    ...(item.ammo <= 1 ? {restock: rocketRestockWords(state)} : {}),
  };
  if (item?.use === 'bop') return {name: item.name, ammo: state.footWeapons.bop?.phase === 'reel' ? 'REELING IN' : state.footWeapons.bop ? 'CORD OUT' : 'READY'};
  if (item?.use === 'build') return {name: item.name, ammo: ''};
  const carry = belt ? item?.carry : night1Carry(state?.arena?.worldJob);
  if (carry) return {name: carry.name, ammo: ''};
  if (!belt && state?.arena?.worldJob?.night1) return {name: 'EMPTY HANDS', ammo: ''};
  const gear = state?.footGear;
  if (!gear || typeof gear.name !== 'string')
    return {name: 'NO FOOT WEAPON', ammo: 'AMMO —'};
  if (gear.name === 'WRENCH') return {name: gear.name, ammo: 'REPAIR +40'};
  // The Hand Flamer holds seconds of fuel, not rounds: it burns while fire is held and fills again while it is not.
  // (It showed "AMMO 4" when full and "AMMO" with a dash at every other moment.)
  if (gear.name === 'HAND FLAMER' && Number.isFinite(gear.ammo))
    return {name: gear.name, ammo: `FUEL ${Math.max(0, gear.ammo).toFixed(1)} s`};
  const ammo = Number.isSafeInteger(gear.ammo) && gear.ammo >= 0
    ? String(gear.ammo) : '—';
  return {name: gear.name, ammo: `AMMO ${ammo}`};
}

export function combatXpCue(event, state, course) {
  return !state?.bowlNight && !course?.def?.bowl && event?.combatWreck && event.victim === 'rival' &&
    event.owner === 'player'
    ? `+${NOTORIETY_XP.wreck} NOTORIETY · FINISH TO KEEP` : null;
}

function beltToolPrompt(state, item) {
  const fighter = state.onFoot && state.fighter;
  if (!fighter || fighter.knockedDown || fighter.bailTumbleSeconds > 0) return '';
  const worldJob = state.arena?.worldJob;
  const job = worldJob?.job;
  const step = job?.steps[job.stepIndex];
  const walkingGrid = worldJob?.footFightWalking ?? worldJob?.solidGrid?.walking;
  if (item?.id !== 'ember-pot' && step?.kind === 'night-1-hearth' && step.lumps > 0 &&
      night1HearthReachable(step, fighter, walkingGrid)) return 'DRAW THE EMBER POT';
  if (item?.id !== 'ember-tongs' && step?.id === 'dot-oven' &&
      stepReach(step, job.stepState, {onFoot: true, player: {position: fighter}, walkingGrid}).complete)
    return 'DRAW THE TONGS';
  if (item?.id !== 'burning-brand' && step?.brand && !job.stepState.townEnding && job.stepState.brandWorkInReach)
    return 'DRAW THE BRAND';
  const home = worldJob?.open?.parts?.home;
  if (step?.kind === 'roam' && home?.canHammerBuild && !home.tower && !home.naming)
    return item?.use === 'build' ? 'HOLD FIRE TO BUILD' : 'DRAW THE HAMMER TO BUILD';
  return '';
}

// A wrecked rider hunts nobody, and once its fight is over the wreck carries no tag at all (ASH-WAGON-FIXES: two
// wrecked escorts were still "HUNTING YOU" 750 m off through the rest of the evening).
export function opponentTag(state, opponent) {
  const tag = arenaMarker(state, opponent);
  return tag && opponent?.roadRider?.phase === 'wrecked' ? {...tag, hunting: false} : tag;
}
export function wreckTagGone(opponent, worldJob) {
  return opponent?.roadRider?.phase === 'wrecked' && (!worldJob?.riderFight || !!worldJob.riderFight.outcome);
}

export function footActionPresentation(state) {
  const belt = state?.footWeapons?.belt;
  const item = belt ? heldFootItem(state) : null;
  if (belt) {
    const text = beltToolPrompt(state, item);
    if (text || !item || item.use === 'build') return {text, locked: false};
    if (!footItemRaised(state.footWeapons, state.stageTimeSec)) return {text: '', locked: false};
  }
  const carry = belt ? item?.carry : night1Carry(state?.arena?.worldJob);
  if (carry) return {text: '', locked: false};
  if (!belt && state?.arena?.worldJob?.night1) return {text: '', locked: false};
  if (state?.footWeapons?.lowered) return {text: '', locked: false};
  const gear = state?.footGear, weapons = state?.footWeapons;
  const job = state?.arena?.worldJob;
  if (!gear || !weapons) return {text: '', locked: false};
  const inside = job?.serviceSheds && job.open?.parts?.buildings?.inside;
  if (inside && (gear.name === 'LONGHORN RPG' || (gear.name === 'WRENCH' && !weapons.repairing)))
    return {text: '', locked: false};
  if (gear.name === 'WRENCH') {
    if (weapons.repairing)
      return {text: `REPAIRING ${Math.round(weapons.repairAmount || 0)} / 40`, locked: false};
    return {text: weapons.repairBlockedUntilRelease
      ? 'RELEASE FIRE TO REPAIR AGAIN' : 'HOLD FIRE NEAR YOUR CAR', locked: false};
  }
  if (gear.name !== 'LONGHORN RPG') {
    if (gear.name === 'HAND FLAMER') return {text: state.fighter?.flaming ? 'FLAMING'
      : gear.ammo === 0 ? 'OUT OF FUEL / LET GO TO REFILL' : 'HOLD FIRE TO BURN', locked: false};
    if (gear.ammo === 0) return {text: 'OUT OF GEAR', locked: false};
    const reload = Math.max(0, (weapons.nextFireAt || 0) - (state.stageTimeSec || 0));
    return {text: reload > 0 ? `READY IN ${reload.toFixed(1)}s` : 'FIRE TO USE', locked: false};
  }
  if (gear.ammo === 0) return {text: 'OUT OF ROCKETS', locked: false};
  const reload = Math.max(0, (weapons.nextFireAt || 0) - (state.stageTimeSec || 0));
  if (reload > 0) return {text: `RELOADING ${reload.toFixed(1)}s`, locked: false};
  if (weapons.lockTargetIndex === null || weapons.lockTargetIndex === undefined)
    // HOME-GROUND-2: there is no car to aim at on his own ground.
    return {text: job?.definition?.id === 'open-roam' || job?.open?.parts?.home?.onGround === true ? '' : 'HOLD AIM ON A CAR', locked: false};
  if ((weapons.lockSeconds || 0) < COMBAT_TUNING.foot.rpgLockSeconds)
    return {text: 'LOCKING TARGET', locked: false};
  return {text: 'TARGET LOCKED', locked: true};
}

function setText(node, value) {
  const next = String(value);
  if (node.textContent !== next) node.textContent = next;
}

function setAttribute(node, name, value) {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

function setFraction(node, fraction) {
  const next = `scaleX(${(Math.round(clamp(fraction) * 100) / 100).toFixed(2)})`;
  if (node.style.transform !== next) node.style.transform = next;
}

function createOpponentMarker(index) {
  const marker = document.createElement('div');
  marker.className = 'combat-opponent-marker';
  marker.dataset.opponentIndex = String(index);
  marker.innerHTML = `<span class="combat-marker-pointer" aria-hidden="true">⌄</span><span class="combat-marker-heading"></span><span class="combat-marker-value"></span><span class="combat-marker-track"><i></i></span>`;

  return marker;
}

// NIGHT-2-TRY-FIXES item 2: the on-foot direction pills ("The gate 49 m", "YOUR CAR 73 m") point with a drawn arrow, a shaft
// and a head, so the way it points is plain. While the story switch is off they keep the old triangle.
const FOOT_ARROW = '<svg class="foot-arrow-shape" viewBox="0 0 16 22" focusable="false"><path d="M8 1 15 10H10.4V21H5.6V10H1Z"/></svg>' +
  '<i class="foot-arrow-glyph">▲</i>';

export function createCombatHud({root, app, projectOpponents = () => [], projectFootAim = () => null}) {
  const overlay = root.querySelector('#overlay');
  const host = document.createElement('section');
  host.className = 'combat-upgraded-hud';
  host.hidden = true;
  host.setAttribute('aria-label', 'Combat information');
  host.innerHTML = `<div class="combat-opponent-layer" aria-label="Opponent armor and positions"></div>
    <div class="bounty-screen-arrow" role="status" hidden><span aria-hidden="true">▲</span><b></b></div>
    <div class="convoy-prompt" role="status" hidden><span aria-hidden="true">▲</span><b></b><em></em><i><u></u></i></div>
    <div class="combat-hit-marker" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="combat-damage-direction" aria-hidden="true"><span>▲</span></div>
    <div class="combat-edge-cue" data-side="left" aria-hidden="true"></div>
    <div class="combat-edge-cue" data-side="right" aria-hidden="true"></div>
    <div class="combat-xp-toast" role="status" aria-live="polite"></div>
    <div class="combat-fight-subtitle" role="status" aria-live="polite" hidden></div>
    <div class="combat-foot-reticle" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="combat-foot-ways" aria-label="The way to go">
      <div class="combat-foot-car" role="status" aria-label="Direction and distance to your car"><span class="combat-foot-car-arrow" aria-hidden="true">${FOOT_ARROW}</span><b>YOUR CAR</b><strong></strong></div>
      <div class="combat-foot-car combat-foot-town" role="status" hidden><span class="combat-foot-car-arrow" aria-hidden="true">${FOOT_ARROW}</span><b></b><strong></strong></div>
      <div class="combat-foot-car combat-foot-town night-2-alternative-route" role="status" hidden><span class="combat-foot-car-arrow" aria-hidden="true">${FOOT_ARROW}</span><b></b><strong></strong></div>
      <div class="combat-foot-car combat-foot-fuel" role="status" hidden><span class="combat-foot-car-arrow" aria-hidden="true">${FOOT_ARROW}</span><b></b><strong></strong></div>
      <div class="combat-lamp-progress" role="status" hidden><b></b><div class="combat-armor-track"><i></i></div></div>
    </div>
    <div class="combat-foot-kit">
      <div class="combat-foot-action"></div>
      <div class="combat-foot-gear" aria-label="On-foot equipment and controls"><b></b><strong></strong><small class="combat-foot-restock" hidden></small><small class="combat-foot-mouse"></small></div>
    </div>
    <div class="combat-slot-bar" role="group" aria-label="Combat weapons">
      ${WEAPON_IDS.map((id,slot) => `<button type="button" data-combat-weapon="${id}" data-combat-slot="${slot}" title="${WEAPONS[id].name} · Key ${slot+1} · Gamepad D-pad ${CAR_SLOT_PAD[slot]}"><span class="combat-slot-ring" aria-hidden="true"></span><span class="combat-slot-key">${slot+1} ${CAR_SLOT_DIRECTIONS[slot]}</span><span class="combat-slot-name">${WEAPONS[id].name}</span><span class="combat-slot-state"></span></button>`).join('')}
    </div>`;
  overlay.append(host);
  const playerArmor = document.createElement('div');
  playerArmor.className = 'combat-player-armor';
  playerArmor.hidden = true;
  playerArmor.innerHTML = `<span><b>PLAYER ARMOR</b><strong></strong></span><div class="combat-armor-track"><i></i></div>`;
  root.querySelector('.race-health').append(playerArmor);
  const footHealth = document.createElement('div');
  footHealth.className = 'combat-foot-health';
  footHealth.hidden = true;
  const homePowerIds = Object.keys(HOME_CROPS).filter(id => HOME_CROPS[id].power);
  footHealth.innerHTML = `<span><b>FIGHTER HEALTH</b><strong></strong></span><div class="combat-armor-track"><i></i></div>
    <div class="combat-home-powers" hidden>${homePowerIds.map(id =>
      `<span class="combat-home-leaf" data-home-power="${id}" hidden><i></i></span>`).join('')}</div>`;
  root.querySelector('.race-health').append(footHealth);
  const powerLeaves = footHealth.querySelector('.combat-home-powers');
  const leaves = homePowerIds.map(id => {
    const leaf = powerLeaves.querySelector(`[data-home-power="${id}"]`);
    return {id, leaf, fill: leaf.querySelector('i')};
  });

  const layer = host.querySelector('.combat-opponent-layer');
  const bountyArrow = host.querySelector('.bounty-screen-arrow');
  const fuelArrow = host.querySelector('.combat-foot-fuel');
  const convoyBanner = host.querySelector('.convoy-prompt');
  const markers = [];
  const buttons = [...host.querySelectorAll('[data-combat-weapon]')];
  const slotBar = host.querySelector('.combat-slot-bar');
  const loanSlot = document.createElement('button');
  loanSlot.type = 'button'; loanSlot.dataset.combatWeapon = 'flamethrower'; loanSlot.dataset.combatSlot = '3';
  loanSlot.title = `${WEAPONS.flamethrower.name} · Key 4`;
  loanSlot.innerHTML = `<span class="combat-slot-ring" aria-hidden="true"></span><span class="combat-slot-key">4 ↓</span><span class="combat-slot-name">${WEAPONS.flamethrower.name}</span><span class="combat-slot-state"></span>`;
  // The loaned flamethrower joins the bar only while it is on loan, so the bar always holds the car's real slots.
  loanSlot.hidden = true; buttons.push(loanSlot);
  // RADIO-HOLDOUT-HOME: made after the car's own parts, so they keep the order the screen and its tests know.
  const holdoutHud = createHoldoutHud(host, root.querySelector('.race-health'));
  const hitMarker = host.querySelector('.combat-hit-marker');
  const damageArrow = host.querySelector('.combat-damage-direction');
  const xpToast = host.querySelector('.combat-xp-toast');
  const fightSubtitle = host.querySelector('.combat-fight-subtitle');
  const edgeCues = [...host.querySelectorAll('.combat-edge-cue')];
  const armorValue = playerArmor.querySelector('strong');
  const armorFill = playerArmor.querySelector('i');
  const footHealthValue = footHealth.querySelector('strong');
  const footHealthFill = footHealth.querySelector('i');
  const carPointer = host.querySelector('.combat-foot-car');
  const carDistance = carPointer.querySelector('strong');
  const carArrow = carPointer.querySelector('.combat-foot-car-arrow');
  const townPointer = host.querySelector('.combat-foot-town');
  const townName = townPointer.querySelector('b');
  const townDistance = townPointer.querySelector('strong');
  const townArrow = townPointer.querySelector('span');
  const alternativePointer = host.querySelector('.night-2-alternative-route');
  const alternativeName = alternativePointer.querySelector('b');
  const alternativeDistance = alternativePointer.querySelector('strong');
  const alternativeArrow = alternativePointer.querySelector('span');
  const footGearBox = host.querySelector('.combat-foot-gear');
  const footGearName = host.querySelector('.combat-foot-gear b');
  const footGearAmmo = host.querySelector('.combat-foot-gear strong');
  const footRestock = host.querySelector('.combat-foot-restock');
  const footMouse = host.querySelector('.combat-foot-mouse');
  const footAction = host.querySelector('.combat-foot-action');
  const footReticle = host.querySelector('.combat-foot-reticle');
  // The lamp bar heads the way column (FOOT-BOXES-ASIDE); the armor track supplies the same fill as the health rows.
  const lampProgress = host.querySelector('.combat-lamp-progress');
  const drawLampProgress = state => {
    const progress = footLampProgress(state);
    lampProgress.hidden = !progress;
    if (progress) {
      setText(lampProgress.querySelector('b'), progress.text);
      setFraction(lampProgress.querySelector('i'), progress.fraction);
    }
  };
  let hitUntil = -1, damageUntil = -1, xpUntil = -1, damageDirection = 'front';
  let previousZones = null;

  host.addEventListener('click', event => {
    const button = event.target.closest('[data-combat-weapon]');
    if (button && !button.disabled) app.duel.fireWeapon(button.dataset.combatWeapon);
  });

  const off = app.duel.onChange((state, event) => {
    if (event.stageLoaded != null || event.menu) {
      hitUntil = damageUntil = xpUntil = -1;
      previousZones = {...state.damageZones};
      return;
    }
    if (!combatHudEnabled(app.duel, state)) return;
    const xpCue = combatXpCue(event, state, app.duel.course);
    if (xpCue) {
      setText(xpToast, xpCue);
      xpUntil = state.stageTimeSec + 2.2;
    }
    if (event.combatHit && event.victim === 'rival' && !event.enemy ||
        event.combatRamHit && event.attacker === 'player' && event.victim === 'rival') {
      hitUntil = state.stageTimeSec + .32;
    }
    if (event.combatHit && event.victim === 'player' ||
        event.combatRamHit && event.victim === 'player') {
      damageDirection = damageZoneFromChange(previousZones, state.damageZones) ||
        (state.impactSide < 0 ? 'left' : 'right');
      damageUntil = state.stageTimeSec + .75;
      previousZones = {...state.damageZones};
    }
  });

  function update(state) {
    // Light the Town's walking ways are worked out while the countdown runs, not at the walker's first step.
    if (state.status === 'countdown' && state.arena?.mode === 'world-job') {
      const world = state.arena.worldJob, step = world?.job?.steps?.[world.job.stepIndex];
      if (step?.brand && world.solidGrid) prepareBrandWays(step, world.solidGrid.movers ?? world.solidGrid);
    }
    const active = combatHudVisible(app.duel, state);
    const subtitle = active ? readFightSubtitle(state) : null;
    if (fightSubtitle.hidden !== !subtitle) fightSubtitle.hidden = !subtitle;
    setText(fightSubtitle, subtitle || '');
    const onFoot = active && state.onFoot && !!state.fighter;
    // Light the Town's ending is watched from over the town: the walker's gauges, arrows and aiming mark go for those seconds.
    const watching = state.arena?.mode === 'world-job' && state.arena.worldJob?.job?.stepState?.townEnding === true;
    const night = state.arena?.mode === 'world-job' ? state.arena.worldJob : null;
    const job = night?.job;
    const stationaryWork = job?.steps?.[job.stepIndex]?.stationary === true;
    const showCombat = active && !stationaryWork;
    host.hidden = !showCombat || watching;
    playerArmor.hidden = !showCombat || onFoot;
    const lampFight = night?.night2?.footFight ||
      night?.night1 && night.job?.steps?.[night.job.stepIndex]?.kind === 'night-1-lamp';
    const showHealth = showCombat && onFoot && !watching && (!lampFight || state.fighter.health < state.fighter.maxHealth);
    footHealth.hidden = !showHealth;
    holdoutHud.update(state, showCombat && !watching);
    const hurtAge = night?.clockSec - night?.lampHurtAt;
    host.classList.toggle('lamp-hurt', !!lampFight && onFoot && hurtAge >= 0 && hurtAge < .46);
    const stage = root.querySelector('#stage');
    stage.classList.toggle('combat-upgraded', active);
    stage.classList.toggle('is-stationary-work', stationaryWork);
    stage.classList.toggle('on-foot', onFoot);
    host.classList.toggle('on-foot', onFoot);
    host.classList.toggle('night-2-routes', !!state.arena?.worldJob?.night2);
    host.classList.toggle('story-arrows', (app._switches?.() ?? app.duel?.featureFlags)?.enabled?.('story-choices') === true);
    drawLampProgress(state);
    // DAY-4-PILE-AND-PROMPTS: the whole hud is hidden while a stationary step runs (the forge crane, the kiln count), but its on-foot
    // prompts kept the last words and shown state they had when the player last walked. Put them away too, so nothing in the layout reads
    // as an empty prompt; the on-foot block below sets each again, from the state, on the first frame the player is on foot.
    if (!showCombat) {
      for (const prompt of [footAction, footReticle, carPointer, townPointer, alternativePointer]) prompt.hidden = true;
      return;
    }

    const worldJob = state.arena?.worldJob, chapter = worldJob?.night2;
    // One "Your car" pill: a story that names its own route to the car (Night 2) shows that one, not this straight-line pointer too.
    const storyNamesCar = chapter?.routes?.some(route => route.name === 'Your car') === true;
    carPointer.hidden = !onFoot || chapter?.washCarUnavailable === true || storyNamesCar;
    const carWay = carPointer.hidden ? null : footCarDirection(app.duel.course, state);
    if (carWay && !carPillShown(carWay.distance)) carPointer.hidden = true;
    if (onFoot) {
      const maxHealth=Math.max(1,Number(state.fighter.maxHealth)||100);
      const health = Math.max(0, Math.min(maxHealth, Number(state.fighter.health) || 0));
      setText(footHealthValue, `${Math.round(health)} / ${Math.round(maxHealth)}`);
      setFraction(footHealthFill, health / maxHealth);
      const home = worldJob?.open?.parts.home;
      const powers = home?.on ? home.powers : null;
      powerLeaves.hidden = !leaves.some(({id}) => powers?.[id] > 0);
      for (const {id, leaf, fill} of leaves) {
        const left = powers?.[id] ?? 0; leaf.hidden = left <= 0;
        leaf.title = `${HOME_CROPS[id].name}: ${Math.ceil(left)} seconds left.`;
        leaf.setAttribute('aria-label', leaf.title);
        const protein = home?.meals?.[id]?.protein;
        fill.style.height = `${Math.max(0, Math.min(1, left / (HOME_CROPS[id].lasts * (protein ? 1.5 : 1)))) * 100}%`;
        leaf.classList.toggle('is-ending', left > 0 && left <= 20);
      }
      footHealth.classList.toggle('is-critical', health <= maxHealth*.25);
      footHealth.classList.toggle('is-knocked-down', !!state.fighter.knockedDown);
      if (!carPointer.hidden) {
        const direction = carWay;
        setText(carDistance, `${direction.distance} m`);
        const rotation = `rotate(${direction.angle}deg)`;
        if (carArrow.style.transform !== rotation) carArrow.style.transform = rotation;
      }
      const walkingRoutes = chapter?.routes ?? [];
      const [firstWalk, secondWalk] = walkingRoutes;
      const walkPointer = route => {
        const bearing = Math.atan2(route.point.x - state.fighter.x, route.point.z - state.fighter.z) - state.fighter.yaw;
        return {name: route.name, distance: Math.round(route.metres), angle: bearing * 180 / Math.PI};
      };
      const town = firstWalk ? walkPointer(firstWalk) : footBrandDirection(state);
      alternativePointer.hidden = !secondWalk;
      if (secondWalk) {
        const alternate = walkPointer(secondWalk);
        setText(alternativeName, alternate.name);
        setText(alternativeDistance, `${alternate.distance} m`);
        alternativeArrow.style.transform = `rotate(${alternate.angle}deg)`;
      }

      townPointer.hidden = !town;
      if (town) {
        setText(townName, town.name);
        setText(townDistance, town.atLamp ? 'AT THE LAMP' : `${town.distance} m`);
        townArrow.style.transform = `rotate(${town.angle}deg)`;
        townPointer.setAttribute('aria-label', `${town.name}, ${town.distance} metres away`);
      }
      const belt = state.footWeapons?.belt;
      const holstered = !belt && chapter?.holstered === true;
      const handsReady = !belt || (!!heldFootItem(state) && footItemRaised(state.footWeapons, state.stageTimeSec));
      const controlHint = app.footEntryHint || app.footMouseHint;
      footGearBox.hidden = holstered && !controlHint;
      footGearName.hidden = holstered;
      footGearAmmo.hidden = holstered;
      footAction.hidden = holstered || state.footWeapons?.lowered === true;
      const gear = footAmmoPresentation(state);
      setText(footGearName, gear.name);
      setText(footGearAmmo, gear.ammo);
      footRestock.hidden = !gear.restock;
      setText(footRestock, gear.restock ?? '');
      setText(footMouse, controlHint || '');
      const action = footActionPresentation(state);
      setText(footAction, action.text);
      footReticle.classList.toggle('is-locked', action.locked);
      footReticle.classList.toggle('can-strike', footStrikeReady(state));
      const aim=projectFootAim();
      footReticle.hidden=holstered || !handsReady || state.footWeapons?.lowered === true || aim?.visible===false;
      const left=`${((aim?.x??.5)*100).toFixed(3)}%`,top=`${((aim?.y??.5)*100).toFixed(3)}%`;
      if(footReticle.style.left!==left)footReticle.style.left=left;
      if(footReticle.style.top!==top)footReticle.style.top=top;
    }

    const combat = state.combat;
    const armor = armorPresentation(state);
    setText(armorValue, `${armor.value} / ${armor.max}`);
    setFraction(armorFill, armor.fraction);
    playerArmor.classList.toggle('is-critical', armor.fraction <= .25);
    playerArmor.classList.toggle('is-wrecked', !!state.combatWrecking);

    const ufo = combat.cooldowns.ufo <= 0 && state.status === 'racing' ? ufoDestination(app.duel) : null;
    const arsenal = arsenalEnabled(app.duel);
    const lockout = arsenal ? carEffect(state, 'disabled') : null;
    // Show Night's Last Truck Rolling is an arena fight with no weapons (BOWL-RIVALS): no weapon bar.
    slotBar.hidden = !!state.bowlNight;
    for (const button of buttons) {
      const slot=Number(button.dataset.combatSlot);
      const id=state.weaponLoadout?.[slot]||WEAPON_IDS[slot];
      button.hidden = combatSlotHidden(slot, id, button === loanSlot);
      if (button === loanSlot) {
        if (button.hidden) button.remove();
        else if (!button.isConnected) slotBar.append(button);
      }
      if (button.hidden) continue;
      const weapon=WEAPONS[id];
      if(button.dataset.combatWeapon!==id)button.dataset.combatWeapon=id;
      setText(button.querySelector('.combat-slot-name'),weapon.name);
      setAttribute(button,'title',`${weapon.name} · Key ${slot+1} · Gamepad D-pad ${CAR_SLOT_PAD[slot]}`);
      const left = Math.max(0, combat.cooldowns[id] || 0);
      const blocked = id === 'ufo' && ufo?.kind === 'blocked';
      const disabled = onFoot || state.status !== 'racing' || state.paused || left > 0 || blocked || !!lockout;
      const level = combat.levels[id] || 0;
      const full = arsenal ? weapon.cooldown / 1.15 ** level
        : weapon.cooldown * (1 - level * COMBAT_TUNING.cooldownUpgradeDiscount);
      const angle = `${Math.round(360 * (1 - clamp(left / Math.max(.01, full))))}deg`;
      if (button.style.getPropertyValue('--ready-angle') !== angle) button.style.setProperty('--ready-angle', angle);
      if (button.disabled !== disabled) button.disabled = disabled;
      const label = lockout ? `DISABLED ${Math.ceil(lockout.remainingSec)}s` : left > 0 ? `${Math.ceil(left)}s` : blocked ? ufo.reason === 'lap-used' ? 'LAP USED' : ufo.reason === 'landing' ? 'NO ROOM' : 'CHARGING' : 'READY';
      setText(button.querySelector('.combat-slot-state'), label);
      setAttribute(button, 'aria-label', `${weapon.name}, level ${combat.levels[id] || 0}, keyboard ${slot+1}, gamepad D-pad ${CAR_SLOT_PAD[slot]}, ${label.toLowerCase()}`);
    }

    const opponents = state.opponents || [];
    const projected = projectOpponents();
    const fuelPointer = fuelArrowPresentation(app.duel.course, state);
    fuelArrow.hidden = !fuelPointer || fuelPointer.distance < 6;
    if (!fuelArrow.hidden) {
      fuelArrow.style.setProperty('--way-colour', fuelPointer.color);
      fuelArrow.querySelector('span').style.transform = `rotate(${fuelPointer.angle}deg)`;
      setText(fuelArrow.querySelector('b'), fuelPointer.name);
      setText(fuelArrow.querySelector('strong'), `${fuelPointer.distance} m`);
      setAttribute(fuelArrow, 'aria-label', fuelPointer.text);
    }
    const prompt = convoyPrompt(app.duel, app.duel.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {});
    convoyBanner.hidden = !prompt;
    if (prompt) {
      const arrow = convoyBanner.querySelector('span');
      arrow.hidden = prompt.angle === null;
      arrow.style.transform = `rotate(${prompt.angle ?? 0}deg)`;
      setText(convoyBanner.querySelector('b'), prompt.title);
      setText(convoyBanner.querySelector('em'), prompt.sub);
      const track = convoyBanner.querySelector('i');
      track.hidden = prompt.progress === null;
      convoyBanner.querySelector('u').style.transform = `scaleX(${clamp(prompt.progress)})`;
    }
    const bounty = bountyArrowPresentation(app.duel.course, state, projected);
    bountyArrow.hidden = !bounty;
    if (bounty) {
      bountyArrow.style.left = `${(bounty.x * 100).toFixed(1)}%`;
      bountyArrow.style.top = `${(bounty.y * 100).toFixed(1)}%`;
      bountyArrow.querySelector('span').style.transform = `rotate(${bounty.angle}deg)`;
      setText(bountyArrow.querySelector('b'), bounty.text);
    }
    while (markers.length < opponents.length) {
      const marker = createOpponentMarker(markers.length);
      markers.push(marker);
      layer.append(marker);
    }
    const washEnded = chapter && worldJob.riderFight?.outcome;
    const bowlFight = state.bowlNight?.event?.type === 'lastTruckRolling';
    for (let index = 0; index < markers.length; index++) {
      const marker = markers[index], opponent = opponents[index];
      if (!opponent || opponent.drone || washEnded && opponent.roadRider || wreckTagGone(opponent, worldJob)) {marker.hidden = true; continue;}
      const projection = projected.find(item => item.index === index);
      const exact = projection?.visible === true;
      const position = exact ? projection : fallbackOpponentPosition(app.duel.course,
        onFoot ? state.fighter : state, opponent, index);
      if (bowlFight && !exact) { marker.hidden = true; continue; }
      marker.hidden = !!opponent.finished || !!opponent.crushed;
      marker.dataset.placement = exact ? 'over-car' : 'direction';
      // Keep the whole label on screen when the car reaches the camera edge.
      marker.style.left = `${(Math.max(.11, Math.min(.89, clamp(position.x))) * 100).toFixed(1)}%`;
      marker.style.top = `${(clamp(position.y) * 100).toFixed(1)}%`;
      // A decoy copy shows its original's name and armor, so the HUD never gives it away.
      const opponentArmor = opponentArmorPresentation(state, opponent.decoy ?
        opponents.find(car => car.arenaId === opponent.ownerId) ?? opponent : opponent);
      const barName = opponentArmor.valves ? 'valve armor' : 'armor', barPrefix = opponentArmor.valves ? 'VALVES ' : '';
      // In the Scrapdome, cars carry names and a red tag when hunting you, and
      // distance is measured across the floor, not along the ring.
      const arena = opponentTag(state, opponent);
      let gapMetres = Math.round(Math.abs(opponent.s - state.s));
      if (arena) {
        const a = app.duel.course.worldAt(opponent.s, opponent.lateral || 0);
        const b = app.duel.course.worldAt(state.s, state.lateral || 0);
        gapMetres = Math.round(Math.hypot(a.x - b.x, a.z - b.z));
      }
      setText(marker.querySelector('.combat-marker-heading'), arena ? `${arena.heading}${arena.hunting ? ' · HUNTING YOU' : ''}` : index ? `OPPONENT ${index + 1}` : 'RIVAL');
      marker.classList.toggle('is-hunting', !!arena?.hunting);
      marker.classList.toggle('is-marked', !!arena?.marked);
      marker.classList.toggle('is-protected', !!arena?.protected);
      const valueLabel = marker.querySelector('.combat-marker-value');
      const continuousBar = marker.querySelector('.combat-marker-track');
      valueLabel.hidden = continuousBar.hidden = bowlFight;
      if (bowlFight && !marker.bowlBar) {
        marker.insertAdjacentHTML('beforeend', bowlSegmentsMarkup);
        marker.bowlBar = marker.lastElementChild;
      }
      if (marker.bowlBar) marker.bowlBar.hidden = !bowlFight;
      if (bowlFight) {
        const health = bowlHealth(opponent);
        drawBowlSegments(marker.bowlBar, health);
        setAttribute(marker, 'aria-label', `${arena?.heading ?? 'Rival'} health ${Math.round(health.value)} of ${Math.round(health.max)}`);
      } else {
        setText(valueLabel, exact ? `${barPrefix}${opponentArmor.value} / ${opponentArmor.max}` : `${position.direction} · ${gapMetres} m · ${barPrefix}${opponentArmor.value} / ${opponentArmor.max}`);
        setFraction(marker.querySelector('.combat-marker-track i'), opponentArmor.fraction);
        setAttribute(marker, 'aria-label', `${arena ? `${arena.heading}${arena.hunting ? ', hunting you' : ''}` : index ? `Opponent ${index + 1}` : 'Rival'} ${barName} ${opponentArmor.value} of ${opponentArmor.max}${exact ? '' : `, ${position.direction.toLowerCase()}, ${gapMetres} metres away`}`);
      }
      marker.classList.toggle('is-critical', opponentArmor.fraction <= .25);
      marker.classList.toggle('is-wrecked', !!opponent.combatWrecking);
    }
    const layerRect = layer.getBoundingClientRect();
    const visibleLabels = markers.filter(marker => !marker.hidden).map(marker => {
      const rect = marker.getBoundingClientRect();
      return {marker, x: parseFloat(marker.style.left) * layerRect.width / 100,
        y: parseFloat(marker.style.top) * layerRect.height / 100 + 15,
        width: rect.width, height: rect.height + 15};
    });
    for (const label of stackOpponentLabels(visibleLabels, layerRect.width, layerRect.height)) {
      label.marker.hidden = !label.fits;
      label.marker.style.left = `${label.left + label.width / 2}px`;
      label.marker.style.top = `${label.top + label.height - 15}px`;
    }
    hitMarker.classList.toggle('is-visible', hitUntil > state.stageTimeSec && !state.paused);
    damageArrow.classList.toggle('is-visible', damageUntil > state.stageTimeSec && !state.paused);
    xpToast.classList.toggle('is-visible', !state.bowlNight && !app.duel.course?.def?.bowl && xpUntil > state.stageTimeSec && !state.paused);
    // A warlord move may light a screen edge for the side something comes from.
    for (const cue of edgeCues) cue.classList.toggle('is-visible', !state.paused &&
      !!state.arena?.edgeCues?.some(item => item.side === cue.dataset.side && item.untilSec > state.stageTimeSec));
    if (damageArrow.dataset.direction !== damageDirection) damageArrow.dataset.direction = damageDirection;
    previousZones = {...state.damageZones};
  }

  return {update, dispose() {off(); host.remove(); playerArmor.remove(); footHealth.remove(); holdoutHud.dispose();}};
}
