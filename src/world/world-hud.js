import {formatControlText} from '../control-text.js';
import {registerMenuScope} from '../menu-navigation.js';
import {LONG_COLD_LINE} from './jobs/night-5-rule.js';
import {townRaidDawnClock} from './jobs/town-raid-rule.js';
import {night1BrazierCircle, night1CarPot} from './night-1-presentation.js';
import {day4CraneLine, day4HaulLine, GIRDER_KG} from './jobs/day-4-outing.js';
import {night1GatePrompt, NIGHT_1_HEARTH_PROMPT} from '../story/night-1-guidance.js';
import {missionBoardList} from '../story/mission-board.js';
import {pocketMarkup} from '../story/mission-board-look.js';
import {NIGHT_1_WAYS} from './jobs/night-1.js';
import {belowNight1Bridge, onNight1Bridge, nearNight1Sand, NIGHT_1_ROAD_RISK} from './jobs/night-1-rule.js';
import {activeNight1RiderWarning, NIGHT_1_RIDER_ARRIVAL_LINE, night1RiderWarningLine} from './jobs/night-1-combat.js';
import {worldJobMapData} from '../route-map.js';
import {SCABLANDS_PLACES} from './scablands.js';
import {getLandPicture, createPictureCanvas, createKnowledge, learn, jobFacts, drawSmallMap, drawBigMap, wayColour, wayLines, groundWords, wayKm, SMALL_MAP} from './scablands-map.js';
import {atSawpit,drawSawpitMap} from './open/sawpit-map.js';
import {atFarSide, drawFarSideBigMap, drawFarSideMap, farSideWayHome} from './far-side/far-side-map.js';
import {HOT_DELIVERY_WAYS, WATCH, routeFor, roadWay, describeWay, sees, nearestOnLine} from './scablands-ways.js';
import {LAND} from './scablands-names.js';
import {scablandsSurfaceHeightAt} from './scablands-ground.js';
import {scablandsDriveAt} from './scablands-regions.js';
import {EMBER_SCOOP} from './jobs/ember-rule.js';
import {groupKg, haulLine} from './jobs/steps/haul.js';
import {homeDiggerControlRows, homeOverheadControlWords} from './open/home-controls-view.js';
import {cacheControlWords, helpBindingName, promptControlOptions, renderControlText, unassignedControlText} from '../controls-help.js';
import {douseLine, groupLitres} from './jobs/steps/douse.js';
import {towLine} from './jobs/steps/tow.js';
import {repairLine} from './jobs/steps/repair.js';
import {fenceLine} from './jobs/steps/fence.js';
import {clearLine} from './jobs/steps/clear.js';
import {holdLine} from './jobs/steps/hold.js';
import {townRaidHud} from './jobs/town-raid.js';
import {BRAND_RULE, BRAND_LINES} from './jobs/brand-rule.js';
import {FOOT_FIGHT_RULE} from './jobs/foot-fight-rule.js';
import {BELLOWS_RULE, bellowsSentence} from './jobs/bellows-rule.js';
import {GAS_LOAD_RULE} from './jobs/gas-load-rule.js';
import {passengerLine} from '../story/scenes/routine-offer.js';
import {NIGHT_2_SITES} from './jobs/night-2-sites.js';
import {FURNACE_PATIENCE_SECONDS, pathShare} from './jobs/furnace-sightings.js';
import {HOME_NAME_LONGEST, HOME_WORDS, HOME_CONTROL_WORDS} from './open/content/home-ground.js';
import {timberFade} from './open/home-timber-rule.js';
import {amendsProgress, returningAfterAmends} from './open/tin-town-exile.js';
import {EXILE_CAMP} from './tin-town-exile-places.js';

const pointOf = value => value?.position ?? value;
const finitePoint = value => Number.isFinite(pointOf(value)?.x) && Number.isFinite(pointOf(value)?.z);
const labelOf = (value, places) => {
  const point = pointOf(value);
  const known = value?.id && places.find(place => place.id === value.id);
  return value?.name ?? known?.name ?? (value?.id ? value.id.replaceAll('-', ' ') :
    finitePoint(point) ? 'the marked place' : 'the next place');
};
const markerOf = (value, places) => {
  if (!finitePoint(value)) return null;
  const point = pointOf(value);
  return {id: value?.id ?? null, name: labelOf(value, places), x: point.x, z: point.z};
};

function nextFind(step, found) {
  return (step?.finds ?? []).find(item => !found.includes(item.id)) ?? null;
}

// Presentation reads the same lamp state as the rules. Choosing an arrow here
// never lights a lamp, moves a fighter or changes the brand's remaining time.
export function brandHudStep(step, state = {}, player = null) {
  if (step.meeting && !state.brandBriefed) return {target: step.meeting, line: 'Stop beside Auntie Solder at the forge.'};
  if (state.townEnding) return {target: null, line: state.theftStarted ? BRAND_LINES.thief : BRAND_LINES.awake};
  const burning = state.brandSeconds > 0;
  const lamps = step.places ?? [];
  const gate = step.kind === 'night-1-lamp';
  const attacked = gate && step.attacked;
  if (attacked && state.smothering)
    return {target: null, line: 'An Ash Man is smothering the gate lamp. Knock him down before it goes out.'};
  if (gate && lamps.every(lamp => state.lamps?.[lamp.id]))
    return {target: null, line: attacked ? 'Keep the gate lamp alight until dawn.' : 'The gate lamp is alight.'};
  const candidates = burning ? lamps.filter(lamp => !state.lamps?.[lamp.id])
    : [step.hearth, ...lamps.filter(lamp => state.lamps?.[lamp.id])];
  const here = pointOf(player);
  const gap = place => finitePoint(here) && finitePoint(place)
    ? Math.hypot(pointOf(place).x - here.x, pointOf(place).z - here.z) : Infinity;
  const target = candidates.filter(Boolean).reduce((best, place) => !best || gap(place) < gap(best) ? place : best, null);
  const atDarkLamp = !burning && lamps.some(lamp => !state.lamps?.[lamp.id] && gap(lamp) <= BRAND_RULE.lampRadius);
  const line = attacked && state.lastLamp
    ? 'The gate lamp is out. Light it again before dawn.'
    : state.lightingLamp ? 'Stay by the lamp.'
    : atDarkLamp ? 'The brand is out. Relight it at the hearth or a lit lamp.'
    : burning ? 'Carry the brand to a dark lamp.'
      : state.brandsUsed > 0 ? 'Relight the brand at the hearth or a lit lamp.' : 'Take a brand from the hearth.';
  return {target, line};
}

// DAY-3-SCREENS: Mabel's cut names the keys for the lever and the slope from the player's own machine bindings (W and S,
// the up and down arrows, or a pad's sticks), as the controls help names them.
export function mesaCutWords({leverUp, leverDown, slopeUp, slopeDown}) {
  return `Raise the thrust lever with ${leverUp} to cut, lower it with ${leverDown} to clear a stall, and follow the survey with ${slopeUp} and ${slopeDown}.`;
}

const readBorerKeyNames = cacheControlWords(options => {
  const name = action => {
    const words = helpBindingName('machine', [action], {...options, form: 'prose'});
    // "Left stick up" sits inside a sentence; a single key such as W keeps its capital.
    return /^[A-Z][a-z]/.test(words) ? words.charAt(0).toLowerCase() + words.slice(1) : words;
  };
  const keys = {leverUp: name('driveForward'), leverDown: name('driveBack'), slopeUp: name('slopeUp'), slopeDown: name('slopeDown')};
  return Object.values(keys).every(Boolean) ? keys : null;
});

// DAY-4-SCREENS: the crane's lines name the car's interact, steer-right and throttle from the player's own bindings.
const readCraneKeyNames = cacheControlWords(options => {
  const name = action => helpBindingName('car', [action], {...options, form: 'prose'});
  const keys = {hook: name('interact'), swing: name('steerRight'), lift: name('throttle')};
  return Object.values(keys).every(Boolean) ? keys : null;
});

export function worldHudStep(step, {actors = [], inventory = [], found = [], stepState = {}, marker = null, spray, render = formatControlText, borerKeys = null, craneKeys = null} = {}, places = SCABLANDS_PLACES) {
  if (!step) return {kind: null, line: 'Drive the Scablands', target: null};
  const actor = id => actors.find(item => item.id === id);
  let target = null, line;
  switch (step.kind) {
    case 'mesa-bore': {
      const {borer, survey} = stepState;
      const distance = (borer?.distanceM ?? 0).toFixed(1);
      const lever = Math.round((borer?.lever ?? 0) * 100);
      const grade = survey ? ` Rise ${survey.riseM.toFixed(2)} m over ${survey.distanceM} m.` : '';
      line = `Mabel: ${distance} / 40 m. Thrust ${lever}%.${grade} ${borer?.message ?? (borerKeys ? mesaCutWords(borerKeys) : step.what)}`;
      break;
    }
    case 'roam':
      line = '';
      break;
    case 'reach':
      target = step.place ?? step.destination;
      line = step.what ?? `Drive to ${labelOf(target, places)}`;
      break;
    case 'day-4-girders':
      target = marker ?? step.pile;
      line = day4HaulLine(step, stepState);
      break;
    case 'day-3-kiln':
      line = step.embers > 0 ? `Embers baked: ${stepState.baked ?? 0} of ${step.embers}` : '';
      break;
    case 'day-4-crane':
      line = day4CraneLine(stepState, craneKeys);
      break;
    case 'haul':
      // TOWN-HAUL-JOB: to the pile until the truck sets off loaded, then to the drop.
      target = ['carry', 'unloading'].includes(stepState.phase) ? step.drop : step.pile;
      line = haulLine(step, stepState);
      break;
    case 'douse': {
      // TOWN-FIRE-JOB: to the fire, or to the nearest water while the tank is empty.
      target = [...(step.water ?? []), ...(step.buildings ?? [])].find(place => place.id === stepState.markId) ??
        (step.buildings ?? []).find(building => building.id === step.mainId) ?? null;
      line = douseLine(step, stepState, spray);
      break;
    }
    // TOWN-JOBS-2: the town's jobs that are not fights. Each step says its own line for the part it is in.
    case 'tow':
      target = ['towing', 'unhooking'].includes(stepState.phase) ? step.destination ?? step.path?.at(-1) : stepState.towed ?? step.origin;
      line = towLine(step, stepState);
      break;
    case 'repair':
      target = stepState.phase === 'drive' || stepState.phase === undefined && step.carPlace ? step.carPlace : step.joints?.[stepState.index ?? 0] ?? step.carPlace;
      line = repairLine(step, stepState, render);
      break;
    case 'fence':
      target = step.stops?.[stepState.index ?? 0] ?? step.stops?.at(-1);
      line = fenceLine(step, stepState);
      break;
    case 'clear': {
      const left = (stepState.wrecks ?? []).find(wreck => !wreck.cleared);
      target = left ? {x:left.x, z:left.z} : step.place;
      line = clearLine(step, stepState);
      break;
    }
    case 'hold':
      target = step.place;
      line = holdLine(step, stepState);
      break;
    case 'carry':
      target = step.pickup && !stepState.loaded ? step.pickup.place : step.destination ?? step.origin;
      line = step.pickup && !stepState.loaded ? 'Drive to Cinder and stop.' : step.what ?? `Carry ${labelOf({id: step.load}, places)} to ${labelOf(target, places)}`;
      break;
    case 'chase': {
      const targetActor = actor(step.targetId);
      target = targetActor ?? step.path?.at(-1);
      line = step.what ?? `Catch ${labelOf(step.actor ?? targetActor ?? {id: step.targetId}, places)}`;
      break;
    }
    case 'escort': {
      const convoy = actor(step.actorId);
      target = step.destination ?? step.path?.at(-1) ?? convoy?.position;
      line = step.what ?? `Keep ${labelOf(step.actor ?? {id: step.actorId}, places)} safe to ${labelOf(target, places)}`;
      break;
    }
    case 'onfoot': {
      target = step.places?.[stepState.index ?? 0] ?? step.returnToCar;
      line = (stepState.index ?? 0) >= (step.places?.length ?? 0)
        ? 'Return to your car' : step.what ?? `Walk to ${labelOf(target, places)}`;
      break;
    }
    case 'heist': {
      const phase = stepState.phase ?? 'infiltrate';
      target = phase === 'return' ? step.carPlace : phase === 'escape' ? step.escapePlace : step.zone;
      line = step.what ?? (phase === 'return' ? `Carry ${labelOf({id: step.takeId}, places)} to your car`
        : phase === 'escape' ? `Drive to ${labelOf(step.escapePlace, places)}` : `Take ${labelOf({id: step.takeId}, places)}`);
      break;
    }
    case 'rescue': {
      const count = stepState.rescued ?? 0;
      const needed = Math.min(step.people?.length ?? 0, step.seats ?? 2);
      const person = count < needed ? step.people?.[count] : null;
      target = person ?? step.home;
      line = step.what ?? (person ? `Rescue ${labelOf(person, places)}` : `Bring everyone to ${labelOf(step.home, places)}`);
      break;
    }
    case 'defend':
      target = step.place;
      line = step.what ?? `Defend ${labelOf(target, places)}`;
      break;
    case 'explore': {
      const find = step.finds?.[stepState.index ?? 0] ?? nextFind(step, found);
      target = find;
      line = step.what ?? (find ? `Find ${labelOf(find, places)}` : 'Explore the Scablands');
      break;
    }
    default:
      target = step.place ?? step.destination ?? null;
      line = step.what ?? 'Keep going';
  }
  return {kind: step.kind, line: render(line), target: markerOf(target, places)};
}

export const TOWN_GATE_ARROW = Object.freeze({pastMetres: 2});
// HOME-GROUND-1: the sentence under the ground's outline, the burst bar (only while it is in use or filling) and the
// name box. Read from the ground's part (src/world/open/parts/home.js); nothing is changed.
// HOME-GROUND-2: the board at the gate's sentences while it is shown, and the box asks for a hen's name as well.
function homeHudOf(worldJob) {
  const home = worldJob.open.parts.home, record = worldJob.open.world.open.home;
  const hen = Number.isSafeInteger(home.namingHen) ? record?.hens?.[home.namingHen] : null;
  return {prompt: home.prompt || '', controlPrompt: home.controlPrompt, abovePrompt: home.above ? home.abovePrompt : null, buildProgress: home.hammer ? home.outline?.progress ?? null : null,
    diggerKeys: home.digger && home.drivingDigger ? home.digger.mode : null, travelFade: timberFade(home.timberRun), burst: home.burst?.shown ? {share: home.burst.charge, spent: home.burst.spent} : null,
    naming: home.naming === true, namingKey: home.naming === true ? home.namingKey || 'ground' : '',
    ask: hen ? HOME_WORDS.henAsk : HOME_WORDS.nameAsk, name: hen ? hen.name : record?.name ?? '',
    nameHint: hen ? HOME_WORDS.henNameHint : HOME_WORDS.nameHint,
    controlNameHint: hen ? HOME_CONTROL_WORDS.henNameHint : HOME_CONTROL_WORDS.nameHint, building: home.tool === 'hammer' || home.tool === 'wrench',
    board: home.board?.lines?.length ? home.board.controlLines ?? home.board.lines : null};
}

export function worldHudModel({worldJob, player = null, speedKmh = null, found = [], onFoot = false, spray, controlNames, night1RiderTell = false, stageTimeSec, controlOptions = {}, places = SCABLANDS_PLACES} = {}) {
  const job = worldJob?.job, step = job?.steps?.[job.stepIndex] ?? null;
  const render = line => renderControlText(line, controlOptions, onFoot);
  const borerKeys = step?.kind === 'mesa-bore' ? readBorerKeyNames(controlOptions) : null;
  const craneKeys = step?.kind === 'day-4-crane' ? readCraneKeyNames(controlOptions) : null;
  const next = worldHudStep(step, {actors: worldJob?.actors, inventory: worldJob?.inventory,
    found, stepState: job?.stepState, marker: worldJob?.marker, spray, render, borerKeys, craneKeys}, places);
  if (worldJob?.open && step?.openPerson && worldJob.definition?.steps[0]?.kind === 'roam') next.line = '';
  if (worldJob?.mesaRadioAnswer === 'go-now' && !worldJob.mesaReached &&
      ['escort', 'day-3-road', 'day-4-ships', 'day-4-girders'].includes(step?.kind))
    next.line = step.kind === 'escort' || step.kind === 'day-3-road' ? 'Go to the mesa. Moss will take Bess home.' : 'Go to the mesa.';
  const openMission = worldJob?.open?.parts.missions?.active;
  if (openMission?.mission.kind === 'escort') next.line = 'There are ' + openMission.state.tyres + ' ' +
    (openMission.mission.rule.load.what ?? 'items') + ' on the cart.';
  const raid = step?.kind === 'town-raid' ? townRaidHud(step, job.stepState, player) : null;
  if (raid) {
    next.line = raid.line;
    next.target = markerOf(raid.target, places);
  } else if (step?.brand) {
    const brand = brandHudStep(step, job.stepState, player);
    next.line = brand.line;
    next.target = markerOf(brand.target, places);
  }
  const deadline = FOOT_FIGHT_RULE.lamp.deadline;
  const dawn = raid && job.stepState.phase === 'fight'
    ? townRaidDawnClock(step, job.stepState)
    : step?.kind === 'night-1-lamp' && step.attacked
      ? {value: Math.max(0, deadline - (job.stepState?.elapsed ?? 0)), max: deadline} : null;
  // Run Him Down starts inside Tin Town's fence with the thief beyond it: until the car is through the gate the arrow
  // leads to the gate (it pointed at the thief through the fence, and Claude's car met a gate post; 17 November 2026).
  if (step?.bellows && step.townGate && !onFoot && finitePoint(player) && !job.stepState?.thiefStopped) {
    const gate = pointOf(step.townGate), at = pointOf(player), through = step.townGate.through ?? {x: 0, z: -1};
    const inside = (at.x - gate.x) * through.x + (at.z - gate.z) * through.z, box = step.townGate.box;
    // Inside the town's own extent and on the town's side of the gate (ground west of the fence is not the town).
    if (inside > TOWN_GATE_ARROW.pastMetres && box && at.x >= box.minX && at.x <= box.maxX && at.z >= box.minZ && at.z <= box.maxZ) {
      next.target = {id: 'town-gate', name: 'the town gate', x: gate.x, z: gate.z};
      next.line = 'Out by the town gate, then after him.';
    }
  }
  if (worldJob?.night1 && step?.kind === 'night-1-hearth') {
    const count = job.stepState.placed ?? 0;
    next.line = count ? 'You have put ' + count + (count === 1 ? ' ember' : ' embers') + ' into the hearth.' : 'Tip the red lumps gently into the hearth.';
  }
  let night1Bank = '';
  if (worldJob?.night1 && step?.kind === 'night-1-drive') {
    next.target = markerOf(step.path[job.stepState.index ?? 0] ?? step.path.at(-1), places);
    next.line = step.what;
    if (step.escape) next.line = 'Drive off the four riders and get across the bridge within ' +
      Math.max(0, Math.ceil(75 - (job.stepState.elapsed ?? 0))) + ' seconds.';
    if (job.stepState.coolingFast) next.line = 'Slow down. The pot is losing heat at this speed.';
    if (job.stepState.rough && !step.reserveTrip) next.line = 'Rough ground cools the pot faster, so drive gently here.';
    const pot = job.stepState.pot ?? worldJob.night1.pot;
    const dust = pot.lumps > 0 && pot.ember < 70 && night1BrazierCircle(step, pointOf(player));
    if (dust && !step.reserveTrip) next.line = job.stepState.scoopTime > 0
      ? 'Hold still while you feed the pot with kiln dust.' : 'Stop beside the brazier for three seconds to feed the pot with kiln dust.';
    const crossing = worldJob.definition.steps.find(step => step.id === 'cross-bridge'), here = pointOf(player);
    if (!onFoot && !dust && !job.stepState.passedSand && nearNight1Sand(step, here)) next.line =
      'There is soft sand ahead. Keep your speed under ' + NIGHT_1_ROAD_RISK.wash.bogAbove + ' km/h.';
    if (!onFoot && job.stepState.bogSeconds > 0)
      next.line = 'The wheels have dug into soft sand. Ease off and let the car crawl out.';
    const fell = (step.bridge || step.reserveTrip) && belowNight1Bridge(crossing, here);
    const bank = step.bridge && finitePoint(here) && step.barriers.find(({position}) => {
      const dx = position.x - here.x, dz = position.z - here.z;
      return Math.hypot(dx, dz) <= 80 && dx * step.bridgeAsh.exitX + dz * step.bridgeAsh.exitZ >= -2;
    });
    if (bank) night1Bank = `An ash bank blocks the ${bank.openSide === 'left' ? 'right' : 'left'} side. Pass it on the ${bank.openSide}.`;
    if (onNight1Bridge(step, here) && !step.escape)
      next.line = 'Ash falls on the dark patches. Cross each one just after its ash has come down.';
    else if (night1Bank) {
      next.line = night1Bank;
      night1Bank = '';
    }
    if (step.dinerStop && here && Math.hypot(here.x - step.dinerStop.x, here.z - step.dinerStop.z) <= 150)
      next.line = "Stop beside Dot's diner.";
    const {wreckSheet, scavengerHolding, lumpLoss, brakeFeedback, roadClock, eastRiderAnnouncementUntil} = worldJob.night1;
    if (step.scavengers && wreckSheet && !wreckSheet.hit && here &&
        (here.x - step.scavengers.x) * step.scavengers.tx + (here.z - step.scavengers.z) * step.scavengers.tz < 4)
      next.line = 'Scavengers are dragging a door across the gap, so go round it on the right.';
    if (scavengerHolding) next.line = 'A scavenger is hanging on to the car. Swerve hard to shake him off.';
    if (!onFoot && worldJob.checkpointRoad?.id === 'night-1-east-pursuit' && roadClock < eastRiderAnnouncementUntil)
      next.line = NIGHT_1_RIDER_ARRIVAL_LINE;
    if (!onFoot && worldJob.checkpointRoad?.id === 'night-1-east-pursuit' &&
        (stageTimeSec ?? roadClock) < brakeFeedback?.until)
      next.line = brakeFeedback.text;
    // A horn sounded during the brake's reply is the thing to act on, so the warning is written last of the two.
    if (!onFoot && night1RiderTell) next.line = night1RiderWarningLine(night1RiderTell);
    if (lumpLoss && roadClock < lumpLoss.until) next.line = lumpLoss.text;
    const recover = controlNames?.recover ?? 'R';
    if (fell || job.stepState.stuckSeconds >= 6) {
      const place = fell ? 'bridge' : 'road';
      const how = recover ? `Press ${recover} to put` : 'Put';
      next.line = `${how} the car back on the ${place}. The pot keeps its lumps.`;
    }
  }
  const chapter = worldJob?.night2;
  const exit = controlNames?.exit ?? 'F';
  const entry = controlNames?.entry ?? 'F';
  const use = controlNames?.use ?? 'F';
  const fire = controlNames?.fire ?? 'the left mouse button';
  if (chapter && onFoot && (step?.kind === 'reach' || step?.brand || ['board', 'chase'].includes(step?.action))) {
    const route = chapter.routes[0];
    next.target = route ? markerOf({name: route.name, position: route.point}, places) : null;
    if (step.inCar) next.line = entry ? `Find your car and hold ${entry} to get in.` : 'Find your car.';
    if (step.brand && job.stepState.brandSeconds > 0) next.line = job.stepState.lightingLamp
      ? 'Stay by the pump lamp.' : 'Carry the brand to the pump lamp.';
  }
  // STORY-NIGHT-2-FLOW item 4: say when the Ash scout is within the hand flamer's reach.
  if (chapter && step?.id === 'scout' && chapter.scoutReach) next.line = {
    burn: fire ? `The scout is in reach. Hold ${fire} to burn him.` : 'The scout is in reach.',
    aim: fire ? `The scout is in reach. Aim at his chest and hold ${fire}.` : 'The scout is in reach. Aim at his chest.',
    turn: fire ? `The scout is in reach. Turn to face him and hold ${fire}.` : 'The scout is in reach. Turn to face him.',
  }[chapter.scoutReach];
  if (step?.pickup?.atCar && !job.stepState.loaded) {
    next.target = markerOf({name: 'Your car', position: worldJob.marker}, places);
    next.line = onFoot ? (entry ? `Find your car and hold ${entry} to get in with the ember.` : 'Bring the ember to your car.') : 'Stop the car to load the ember.';
  }
  const night1Handoff = worldJob?.night1 && step?.id === 'walk-hearth';
  if (night1Handoff) {
    next.target = markerOf(step.place, places);
    next.line = 'You are at Tin Town.';
  }
  const potOnCar = onFoot && night1CarPot(worldJob, onFoot);
  if (potOnCar && step.kind === 'night-1-drive') next.line = 'The pot is on your car.';
  const position = markerOf(player, places);
  if (worldJob?.tinTownExile?.gateClosed && step?.kind === 'roam' && worldJob.tinTownAmends?.line) {
    next.line = worldJob.tinTownAmends.line;
    next.target = markerOf(worldJob.tinTownAmends.marker, places);
  } else if (step?.kind === 'roam' &&
      returningAfterAmends(worldJob?.savedOpenAtStart?.open, worldJob?.open?.world?.open, worldJob?.chapterFlags)) {
    next.line = 'The gate is open. Save at the hearth.';
    next.target = markerOf({id: 'hearth', name: "Tin Town's hearth", position: NIGHT_2_SITES.hearthFront.position}, places);
  }
  const target = next.target;
  const nearbyFence = step?.ember && job?.stepState?.loaded && finitePoint(player) &&
    (step.barriers ?? []).some(barrier => (!worldJob.night1 || barrier.burnable !== false) &&
      !(job.stepState.burntBarricades ?? []).includes(barrier.id) &&
      Math.hypot(pointOf(player).x - pointOf(barrier).x, pointOf(player).z - pointOf(barrier).z) <= 40);
  const flame = controlNames?.flame ?? '4';
  if (nearbyFence && !job.stepState.out) next.line = flame
    ? `Burn the fence: get close and press ${flame}.` : 'Get close to burn the fence.';
  // Slow Ride's blocks burn the same way, and the flame reaches 9 m: say so while one stands near (Claude flamed one
  // from 11 m for five seconds and nothing told him it was out of reach). Not before the meeting with Moss: until then
  // flame on a block counts for nothing.
  const nearbyBlock = step?.gasLoad && job.stepState?.gasLoaded && finitePoint(player) && !onFoot &&
    (step.barriers ?? []).some(barrier => !(job.stepState?.burntBarricades ?? []).includes(barrier.id) &&
      Math.hypot(pointOf(player).x - pointOf(barrier).x, pointOf(player).z - pointOf(barrier).z) <= 40);
  if (nearbyBlock) next.line = flame
    ? `Burn the block: get within 9 m and hold ${flame}.` : 'Get within 9 m to burn the block.';
  // DAY-3-BRIDGE-FIGHT: a rider the player hit charges the car until its run is over, and R puts a lost car back on the road.
  if (step?.kind === 'day-3-road' && !onFoot && job.stepState?.gasLoaded) {
    const charging = (step.gasRaiders ?? []).some(def => def.turnsOnCar && worldJob.actors?.some(actor =>
      actor.id === def.id && actor.turnedOnCar && !actor.leaving && actor.health > 0));
    if (charging) next.line = flame ? `An Ash rider is coming for your car. Burn him with ${flame} to send him off.`
      : 'An Ash rider is coming for your car. Burn him to send him off.';
    const recover = controlNames?.recover ?? 'R';
    if (worldJob.day3Lost) next.line = recover ? `Press ${recover} to put the car back on the road behind Bess.`
      : 'Put the car back on the road behind Bess.';
  }
  // NIGHT-5-BRIDGE-WEDGE: a car that has not moved on Night 5's road is offered R, which puts it back at the last marker.
  if (worldJob.night5Lost && !onFoot) {
    const recover = controlNames?.recover ?? 'R';
    next.line = recover ? `Press ${recover} to put the car back on the road at the last marker.` : 'Put the car back on the road at the last marker.';
  }
  if (step?.ember && step.pickup && !step.pickup.atCar && finitePoint(player) && !onFoot) {
    const loaded = job.stepState.loaded;
    const ring = loaded ? step.destination : step.pickup.place;
    const radius = loaded ? step.radius : step.pickup.radius;
    const distance = Math.hypot(pointOf(player).x - pointOf(ring).x, pointOf(player).z - pointOf(ring).z);
    const gate = step.riderSafeWall, at = pointOf(player);
    const throughGate = gate && worldJob.tinTownGateRequested &&
      (at.x - gate.x) * gate.through.x + (at.z - gate.z) * gate.through.z >= 0;
    if (loaded && !job.stepState.out && throughGate) next.line = 'Stop in the ring at the forge.';
    // Not while Cinder is already handing the pot over: the stop was made, and she finishes wherever the car then stands.
    if (!job.stepState.out && !job.stepState.pickingUp && speedKmh !== null && Math.abs(speedKmh) < 1 && distance > radius && distance <= radius + 6)
      next.line = 'A little closer: stop inside the ring.';
  }
  if (step?.scout && job.stepState.scoutWarned && !job.stepState.scoutStopped && !job.stepState.scoutHome && !job.stepState.out)
    next.line = 'Catch the scout before the camp.';
  if (step?.ember && job.stepState.out && finitePoint(player) && !step.reserveTrip) {
    const nearFire = step.braziers?.some(brazier =>
      Math.hypot(pointOf(player).x - pointOf(brazier).x, pointOf(player).z - pointOf(brazier).z) <= 60);
    if (nearFire && worldJob?.night1) {
      next.line = 'The fire in the pot has gone out. Go back to Cinder at the yard. She has kept one lump back.';
    } else if (nearFire) {
      const seconds = EMBER_SCOOP.seconds === 3 ? 'three' : String(EMBER_SCOOP.seconds);
      next.line = `Stop beside the fire for ${seconds} seconds to relight the pot.`;
      if (job.stepState.scoopBrazier && job.stepState.scoopTime > 0 &&
          speedKmh !== null && Math.abs(speedKmh) < EMBER_SCOOP.stoppedKmh &&
          step.braziers.some(brazier => brazier.id === job.stepState.scoopBrazier &&
            Math.hypot(pointOf(player).x - pointOf(brazier).x, pointOf(player).z - pointOf(brazier).z) <= EMBER_SCOOP.radius))
        next.line = 'Relighting: hold still.';
    }
  }
  const gate=worldJob?.definition?.kind==='town-drive'?worldJob.definition.layout?.gate:null;
  const at=pointOf(player);
  const phase = worldJob?.open?.partOfDay;
  const hearth = NIGHT_2_SITES.hearthFront.position;
  const hearthPrompt = phase && step?.kind === 'roam' && onFoot && at &&
    Math.hypot(at.x - hearth.x, at.z - hearth.z) <= 2.5 ?
    (use && (phase === 'dusk' || phase === 'dark') ? `${use} TO TALK AT THE HEARTH` : '') : '';
  const learner = worldJob?.definition?.routineRun?.passenger;
  const bess = learner && worldJob.actors?.find(actor => actor.id === step?.actorId);
  const progress = bess?.position && step?.path ? pathShare(bess.position, bess.pathIndex, step.path).share : null;
  const townGatePrompt=gate&&finitePoint(player)&&Math.hypot(at.x-gate.x,at.z-gate.z)<=gate.halfWidth+8
    ?gate.prompt:'';
  const dx = target && position ? target.x - position.x : 0;
  const dz = target && position ? target.z - position.z : 0;
  const bearing = target && position ? (Math.atan2(dx, dz) * 180 / Math.PI + 360) % 360 : null;
  const finds = [...(worldJob?.definition?.finds ?? []), ...(job?.steps ?? []).flatMap(item => item.finds ?? [])];
  const strikeCues = onFoot ? (chapter?.footFight ?? job?.stepState?.brandAsh)?.strikeCues : null;
  const carriedPot = step?.potOnCar ? job.stepState.pot ?? step.pot ?? worldJob.chapter?.surrounded?.pot : null;
  const fightLine = strikeCues?.hurtSeconds > 0 ? 'You are badly hurt. The hearth will warm you.'
    : strikeCues?.missSeconds > 0 ? {
      far: 'Too far. Step closer to strike.',
      blocked: 'Something is in the way.',
    }[strikeCues.missed] : '';
  return {
    exileFade: Math.max(0, Math.min(1, ((worldJob?.tinTownExileFadeUntil ?? 0) - (stageTimeSec ?? 0)) / .85)),
    pocket: worldJob?.open?.parts.missionBoard?.on ? missionBoardList(worldJob.open.world.missionBoard, 'carried') : [],
    line: worldJob?.arrivalHold ? 'Delivered. The forge takes the fire.' :
      fightLine || worldJob?.open?.parts.people?.townVisit?.notice?.bell?.prompt ||
      renderControlText(next.line, controlOptions, onFoot), kind: next.kind, target, bearing,
    longCold: worldJob?.definition?.id === 'story-night-5' && worldJob.chapter
      ? {count: 'EMBERS ' + worldJob.chapter.ledger.stocks.embers, heat: LONG_COLD_LINE} : null,
    raidCount: raid?.count, dawn, dawnLine: dawn && dawn.value <= 30 ? 'Dawn is close.' : '',
    // While the town's ending is watched there is nothing to do, so nothing is asked.
    night1Handoff: !!night1Handoff,
    prompt: night1Handoff ? (onFoot ? NIGHT_1_HEARTH_PROMPT : night1GatePrompt(exit)) :
      potOnCar && step.id !== 'dot-oven' && entry ? `Hold ${entry} by your car to get back in.` :
      night1Bank || renderControlText(raid?.prompt, controlOptions, onFoot) || renderControlText(worldJob?.open?.parts.missionBoard?.prompt, controlOptions, onFoot) ||
      renderControlText(worldJob?.open?.parts.arcade?.prompt, controlOptions, onFoot) ||
      renderControlText(worldJob?.open?.parts.trade?.on ? worldJob.open.parts.trade.prompt : '', controlOptions, onFoot) || hearthPrompt || townGatePrompt ||
      (step?.kind === 'onfoot' && !job?.stepState?.townEnding ?
        (onFoot ? entry && `HOLD ${entry} TO RETURN TO YOUR CAR` : exit && `HOLD ${exit} TO GET OUT`) : ''),
    // HOME-GROUND-1: what the ground's part says, its burst bar and its name box; nothing while its switch is off.
    home: worldJob?.open?.parts.home?.on === true && !step?.openPerson ? homeHudOf(worldJob) : null,
    wave: step?.kind==='defend' ? {value:worldJob?.job?.stepState?.wave??0,max:step.waveCount??3} : null,
    well: step?.kind==='defend' ? {value:worldJob?.places?.[step.placeId]?.health??step.health??100,max:step.health??100} : null,
    // RUN-GAS: the escorted truck's health, while a step has raids on her road.
    truck: step?.kind==='escort'&&!step.gasLoad&&step.ambushes?.length ? {value:worldJob?.actors?.find(item=>item.id===step.actorId)?.health??step.health??100,max:step.health??100} : null,
    lesson: progress === null ? null : {progress, line: passengerLine(learner, progress)},
    gas: step?.gasLoad ? {value: job.stepState.gas ?? GAS_LOAD_RULE.start, max: GAS_LOAD_RULE.start,
      holes: job.stepState.holes ?? GAS_LOAD_RULE.startHoles} : null,
    // EVERBURN-REMAKE: the ember in Cinder's pot (src/world/jobs/ember-rule.js), while a carry step holds one.
    ember: carriedPot ? {value: carriedPot.ember, max: 100, out: carriedPot.lumps === 0, rate: carriedPot.rate ?? 0,
      jolts: carriedPot.joltCount ?? 0, lumps: carriedPot.lumps, relights: 0} :
      step?.ember && (!step.pickup || job.stepState.loaded) ? {value: job.stepState.ember ?? step.ember.start, max: step.ember.start, out: job.stepState.out === true,
      rate: job.stepState.rate ?? 0, jolts: job.stepState.pot?.joltCount ?? job.stepState.joltCount ?? 0, ...(worldJob.night1 ? {lumps: job.stepState.pot?.lumps ?? worldJob.night1.pot.lumps,
        returnTo: 'Cinder at the yard'} : {}), relights: job.stepState.relights ?? 0} : null,
    brand: step?.brand && job.stepState?.brandsUsed > 0 && !job.stepState.townEnding ? {
      value: job.stepState.brandSeconds ?? 0, max: BRAND_RULE.burnSeconds,
      out: !(job.stepState.brandSeconds > 0), brandsUsed: job.stepState.brandsUsed,
    } : null,
    // TOWN-HAUL-JOB: what is on the bed and what has fallen off, in kilograms.
    // TOWN-FIRE-JOB: the water in the fire truck's tank, in litres.
    water: step?.kind === 'douse' ? {value: job.stepState.tankL ?? step.tank?.startL ?? 3000, max: step.tank?.capacityL ?? 3000,
      spraying: job.stepState.spraying === true} : null,
    load: step?.kind === 'day-4-girders' ? {value: job.stepState.loadKg ?? 0, max: step.maxKg,
      lostKg: job.stepState.shedKg ?? 0, pieces: Math.floor((job.stepState.loadKg ?? 0) / GIRDER_KG)} :
      step?.kind === 'haul' ? {value: job.stepState.loadKg ?? 0, max: step.maxKg ?? 9000, lostKg: job.stepState.shedKg ?? 0,
      deliveredKg: job.stepState.deliveredKg ?? 0} : null,
    bellows: step?.bellows ? {
      value: job.stepState.bellows ?? BELLOWS_RULE.start, max: BELLOWS_RULE.start,
    } : null,
    seen: worldJob?.definition?.storyId === 'everburn' && worldJob.definition.number === 1 &&
      !job?.done && !worldJob.settled && (worldJob.skylineSight?.seenSeconds ?? 0) > 0
      ? {value: Math.min(worldJob.skylineSight.seenSeconds, FURNACE_PATIENCE_SECONDS), max: FURNACE_PATIENCE_SECONDS} : null,
    arrow: bearing,
    places: places.map(place => ({id: place.id, name: place.name, x: place.x, z: place.z})),
    finds: finds.map(item => {
      const marker = markerOf(item, places);
      return marker ? {...marker, found: found.includes(item.id)} : null;
    }).filter(Boolean),
    player: position,
  };
}

const STYLE_ID = 'world-hud-style';
export function drawGasGauge(gas, gauge, bar, label, note) {
  const share = Math.max(0, Math.min(1, gas.value / gas.max));
  bar.style.width = `${(share * 100).toFixed(1)}%`;
  gauge.style.setProperty('--ember-glow', share.toFixed(2));
  gauge.classList.remove('is-out', 'is-losing', 'is-flashing');
  label.textContent = 'GAS';
  const holes = `${gas.holes} ${gas.holes === 1 ? 'hole' : 'holes'} open.`;
  // Rounded down, so that the figure shown is never above the grade the gas is paid at (79.2 is paid as under 80).
  note.textContent = `${Math.floor(gas.value)} / ${gas.max}. ${holes}`;
  gauge.setAttribute('aria-label', `Gas is ${Math.floor(gas.value)} out of ${gas.max}. ${holes}`);
}

export function drawLoadGauge(load, gauge, bar, label, note) {
  const share = Math.max(0, Math.min(1, load.value / load.max));
  bar.style.width = `${(share * 100).toFixed(1)}%`;
  gauge.style.setProperty('--ember-glow', share.toFixed(2));
  gauge.classList.remove('is-out', 'is-losing', 'is-flashing');
  label.textContent = 'LOAD';
  const lost = load.lostKg > 0 ? ` ${groupKg(load.lostKg)} kg lost.` : '';
  note.textContent = `${groupKg(load.value)} kg on the bed.${lost}`;
  gauge.setAttribute('aria-label', `${groupKg(load.value)} kilograms on the bed out of ${groupKg(load.max)}.${lost}`);
}

export function drawWaterGauge(water, gauge, bar, label, note) {
  const share = Math.max(0, Math.min(1, water.value / water.max));
  bar.style.width = `${(share * 100).toFixed(1)}%`;
  gauge.style.setProperty('--ember-glow', share.toFixed(2));
  gauge.classList.remove('is-out', 'is-losing', 'is-flashing');
  if (!(water.value > 0)) gauge.classList.add('is-out');
  else if (water.spraying) gauge.classList.add('is-losing');
  label.textContent = 'WATER';
  note.textContent = `${groupLitres(water.value)} litres in the tank.`;
  gauge.setAttribute('aria-label', `${groupLitres(water.value)} litres of water in the tank out of ${groupLitres(water.max)}.`);
}

export function drawBellowsGauge(bellows, gauge, bar, label, note) {
  const share = Math.max(0, Math.min(1, bellows.value / bellows.max));
  bar.style.width = `${(share * 100).toFixed(1)}%`;
  gauge.style.setProperty('--ember-glow', share.toFixed(2));
  gauge.classList.remove('is-out', 'is-losing', 'is-flashing');
  label.textContent = 'BELLOWS';
  note.textContent = `${Math.ceil(bellows.value)} / ${bellows.max}`;
  gauge.setAttribute('aria-label', bellowsSentence(bellows.value));
}

function drawBrandGauge(brand, gauge, bar, label, note) {
  const share = Math.max(0, Math.min(1, brand.value / brand.max));
  bar.style.width = `${(share * 100).toFixed(1)}%`;
  gauge.style.setProperty('--ember-glow', share.toFixed(2));
  gauge.classList.toggle('is-out', brand.out);
  gauge.classList.remove('is-losing', 'is-flashing');
  label.textContent = 'BRAND';
  note.textContent = brand.out ? 'The brand is out.' : `${Math.ceil(brand.value)} s`;
  gauge.setAttribute('aria-label', brand.out ? 'The brand is out.' : `The brand has ${Math.ceil(brand.value)} seconds of fire left.`);
}

const BIG_MAP = Object.freeze({width: 1400, height: 1000});
// The picture of the land is made in slices, a frame at a time, from the first frame of a job: 10 ms a frame while the countdown
// runs (the car stands still), 4 ms a frame once the car is driving.
const PICTURE_SLICE_COUNTDOWN_MS = 10, PICTURE_SLICE_MS = 4;
// The small map is drawn at most this often; the arrow and markers move between draws by no more than a pixel or two.
const SMALL_MAP_EVERY_MS = 33;

// Where the car is and which way it faces, in the land's own metres (a person on foot is the person).
export function worldMapCar(state, course) {
  if (state.onFoot && state.fighter) return {x: state.fighter.x, z: state.fighter.z, heading: state.fighter.yaw ?? 0};
  const at = course.worldAt(state.s, state.lateral || 0);
  return {x: at.x, y: at.y, z: at.z, heading: (at.heading ?? 0) + (state.headingError || 0)};
}

// Direction on screen is relative to the car, with zero pointing towards the top.
export function brazierArrow(ember, car, knowledge) {
  if (!ember?.out || !car || !knowledge?.braziers?.size) return null;
  let nearest = null, distance = Infinity;
  for (const brazier of knowledge.braziers.values()) {
    const gap = Math.hypot(brazier.x - car.x, brazier.z - car.z);
    if (gap < distance) { nearest = brazier; distance = gap; }
  }
  const angle = Math.atan2(nearest.x - car.x, nearest.z - car.z) - (car.heading ?? 0);
  const x = Math.sin(angle), y = -Math.cos(angle);
  const scale = 1 / Math.max(Math.abs(x), Math.abs(y));
  return {id: nearest.id, distance, angle: angle * 180 / Math.PI, x: 50 + x * scale * 46, y: 50 + y * scale * 44};
}

// What both maps are drawn from at this moment: only reads the game.
export function worldMapFrame({state, course, model, knowledge, picture, canvas}) {
  const worldJob = state.arena.worldJob, car = worldMapCar(state, course);
  const data = worldJobMapData(course, state);
  const step = worldJob?.job?.steps?.[worldJob.job.stepIndex];
  // The road arrow follows markers; the map measures to the named destination.
  const destination = worldJob?.night1 && step?.kind === 'night-1-drive' ? markerOf(step.path.at(-1), SCABLANDS_PLACES) : model?.target;
  const target = destination ? {id: destination.id, name: destination.name, x: destination.x, z: destination.z} : null;
  const awaitingPickup = worldJob?.definition?.id === 'everburn-hot-delivery' && step?.pickup && !worldJob.job.stepState.loaded;
  const actors = awaitingPickup ? [] : (data?.marks ?? []).filter(mark => mark.kind !== 'player');
  const dace = step?.id === 'chase' ? worldJob.night2?.daceTrack : null;
  if (dace) actors.push({id: 'dace', kind: dace.visible ? 'dace' : 'dace-last', position: dace.position});
  for (const mark of worldJob?.chapter?.mapMarks ?? []) actors.push(mark);
  if (worldJob?.tinTownExile?.gateClosed)
    actors.push({id: EXILE_CAMP.id, name: EXILE_CAMP.name, kind: 'place', position: EXILE_CAMP.fire});
  return {picture, canvas, car, target, knowledge, actors, worldJob,
    onFoot: state.onFoot === true, racing: state.status === 'racing'};
}

// The ways to the job's place, each with its numbers (src/world/scablands-ways.js). From the job's own starting place when it has one
// (what is known before setting off), otherwise from the car.
export function worldMapWays({worldJob, car, target, land = LAND}) {
  if (worldJob?.definition?.mapWays) return {target, authored: true,
    ways: worldJob.definition.mapWays.map(way => ({...way, chosen: worldJob.chapter?.route === way.id}))};
  if (worldJob?.night1) return {ways: NIGHT_1_WAYS.map(w => {
    const way = describeWay(w, w.points);
    // Different survey crossings can name the same bridge. List it once per way.
    way.crossings = way.crossings.filter((crossing, i, all) =>
      all.findIndex(other => other.name === crossing.name && other.under === crossing.under) === i);
    return {...way, chosen: w.id === (worldJob.night1.plannedRoute ?? worldJob.night1.route)};
  }), target, destinationName: 'Tin Town gate'};
  if (!target) return {start: null, ways: []};
  const step = worldJob?.job?.steps?.[worldJob.job.stepIndex], origin = step?.origin?.position ?? step?.origin;
  const start = origin && Number.isFinite(origin.x) ? {x: origin.x, z: origin.z} : {x: car.x, z: car.z}, end = {x: target.x, z: target.z};
  const facts = jobFacts(worldJob);
  const watchers = facts.furnaces.filter(item => !item.hidden).map(item => ({id: item.id, name: 'the furnace', x: item.x, z: item.z, range: WATCH.furnace.range, eye: WATCH.furnace.eye}));
  const options = {barricades: facts.barricades, land};
  const made = [];
  if (worldJob?.definition?.id === 'everburn-hot-delivery') {
    for (const way of HOT_DELIVERY_WAYS) {
      const lookouts = (way.lookouts ?? []).map(id => { const place = land.at(id); return {id, name: "the Ridge's lookout", x: place.x, z: place.z, range: WATCH.lookout.range, eye: WATCH.lookout.eye}; });
      made.push(describeWay(way, routeFor(way.legs, {start, destination: end, land}), {...options, watchers: [...watchers, ...lookouts]}));
    }
  } else {
    const byRoad = roadWay(start, end);
    if (byRoad) made.push(describeWay({id: 'roads', name: 'By the roads'}, byRoad, {...options, watchers}));
    made.push(describeWay({id: 'straight', name: 'Straight over open ground'}, [start, end], {...options, watchers}));
  }
  return {start, ways: made};
}

// A crossing becomes useful map knowledge only when the car can see it.
export function learnWayCrossings(knowledge, result, crossings, car, tunnels = null, trace = sees) {
  let changed = false;
  for (const way of result.ways) {
    if (way.id === 'east-road' || knowledge.ways.has(way.id)) continue;
    const visible = way.crossings.some(item => {
      const crossing = crossings.find(place => place.id === item.id);
      return crossing && trace(car, crossing, {heightAt: scablandsSurfaceHeightAt, actorFloors: true,
        tunnels, eye: 1.5, target: 2, step: 5, range: 400});
    });
    if (visible) { knowledge.ways.add(way.id); changed = true; }
  }
  if (changed) knowledge.version++;
  return changed;
}

// Check crossing visibility at most twice per second for each job.
export function checkWayCrossings(schedule, now, knowledge, result, crossings, car, tunnels = null, trace = sees) {
  if (now - schedule.last < 0.5) return false;
  schedule.last = now;
  return learnWayCrossings(knowledge, result, crossings, car, tunnels, trace);
}

// Count distinct stretches driven near each way, so reversing over one stretch
// or jumping to a distant position cannot uncover a way.
export function learnDrivenWays(knowledge, result, car) {
  const progress = knowledge.drivenWays ??= new Map();
  let changed = false;
  for (const way of result.ways) {
    if (way.id === 'east-road' || knowledge.ways.has(way.id)) continue;
    const hit = nearestOnLine(way.points, car.x, car.z);
    if (!hit) continue;
    let record = progress.get(way.id);
    if (!record) progress.set(way.id, record = {previous:null, ranges:[]});
    const previous = record.previous;
    record.previous = hit.distance <= 30 ? {along:hit.along, x:car.x, z:car.z} : null;
    if (!previous || !record.previous || Math.hypot(car.x - previous.x, car.z - previous.z) > 50 ||
        Math.abs(hit.along - previous.along) > 50) continue;
    const ranges = [...record.ranges, [Math.min(previous.along, hit.along), Math.max(previous.along, hit.along)]]
      .sort((a, b) => a[0] - b[0]);
    record.ranges = [];
    for (const range of ranges) {
      const last = record.ranges.at(-1);
      if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
      else record.ranges.push(range);
    }
    if (record.ranges.reduce((sum, range) => sum + range[1] - range[0], 0) >= 300) {
      knowledge.ways.add(way.id); knowledge.version++; changed = true;
    }
  }
  return changed;
}

// A way's mark on the map and in its list: its talk number when the chapter gives one, otherwise its letter.
export const wayMark = (way, index) => way.mark === undefined ? String.fromCharCode(65 + index) : way.mark ?? '';
const escapeText = value => String(value).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// Remember hazards only after the car meets them during this job.
export function learnHotDeliveryDangers(knowledge, worldJob, car) {
  const dangers = knowledge.hotDeliveryDangers ??= new Set();
  const before = dangers.size;
  if (car && scablandsDriveAt(car.x, car.z).id === 'salt-pan') dangers.add('salt-pan');
  if (car && scablandsDriveAt(car.x, car.z).id === 'river-bed') dangers.add('river-bed');
  if (worldJob.pipeDeck?.onDeck) dangers.add('pipe');
  if (dangers.size !== before) knowledge.version++;
}

export function waysMarkup(result, targetName, knowledge, {hotDelivery = false} = {}) {
  // DAY-3-SCREENS: a chapter's ways carry the number their choice has in its talk; a way not offered has none.
  if (result.authored) return '<h3>The ways home</h3><ol>' + result.ways.map((way, index) =>
    `<li class="world-hud-way${way.mark === null ? ' world-hud-way-unmarked' : ''}" style="--way:${wayColour(index)}"><b>${escapeText(wayMark(way, index))}</b><div><strong>${escapeText(way.name)}</strong><p>${escapeText(way.known)}</p></div></li>`
  ).join('') + '</ol>';
  if (hotDelivery) {
    const east = result.ways.find(way => way.id === 'east-road');
    const items = result.ways.map((way, index) => {
      if (way !== east && !knowledge.ways.has(way.id)) return '';
      const detail = way === east ? '<ul><li>The Ash Men hold the Girder Bridge.</li></ul>' : ` <em>${wayKm(way.length)}</em>`;
      return `<li class="world-hud-way" style="--way:${wayColour(index)}"><b>${String.fromCharCode(65 + index)}</b><div><strong>${escapeText(way.name)}</strong>${detail}</div></li>`;
    }).join('');
    const dangers = [...knowledge.barricades.values()].map(item => `A barricade of the ${item.who}.`);
    if (knowledge.sights.size) dangers.push('The furnace watches the land.');
    if (knowledge.hotDeliveryDangers?.has('salt-pan')) dangers.push('The wind on the salt pan cools the ember faster.');
    if (knowledge.hotDeliveryDangers?.has('river-bed')) dangers.push('Cold mist lies in the hollows. Steer round it.');
    if (knowledge.hotDeliveryDangers?.has('pipe')) dangers.push('Cross the Pipe at 40 km/h or less.');
    const learnt = dangers.length ? `<ul class="world-hud-learnt">${dangers.map(line => `<li>${escapeText(line)}</li>`).join('')}</ul>` : '';
    return `<h3>WHAT YOU KNOW</h3><ol>${items}</ol>${learnt}`;
  }
  const heading = `<h3>WAYS TO ${escapeText((result.destinationName ?? targetName ?? 'THE MARKED PLACE').toUpperCase())}</h3>`;
  const items = result.ways.map((way, index) => {
    const lines = wayLines(way).map(line => `<li>${escapeText(line)}</li>`).join('');
    return `<li class="world-hud-way" style="--way:${wayColour(index)}"><b>${String.fromCharCode(65 + index)}</b><div><strong>${escapeText(way.name)}</strong>${way.chosen ? ' <span>Your plan</span>' : ''} <em${way.chosen !== undefined ? ' class="night-one-way-distance"' : ''}>${wayKm(way.length)}</em><span>${escapeText(groundWords(way))}</span>${lines ? `<ul>${lines}</ul>` : ''}</div></li>`;
  }).join('');
  const learnt = [...knowledge.barricades.values()].map(item => `A barricade of the ${item.who}`)
    .concat([...knowledge.crossings.values()].map(item => `${item.name} is held by the ${item.who}`), [...knowledge.sights.values()].map(() => "The furnace's sight, as far as the ground allows"));
  return `${heading}<ol>${items || '<li class="world-hud-way world-hud-way-none">No way is known.</li>'}</ol><h3>WHAT YOU HAVE LEARNT</h3>` +
    (learnt.length ? `<ul class="world-hud-learnt">${learnt.map(line => `<li>${escapeText(line)}</li>`).join('')}</ul>` : '<p class="world-hud-none">Nothing yet. Drive, and look.</p>');
}

export function moveMapCaption(caption, map, original = null) {
  if (!caption) return null;
  if (original) {
    original.parent.insertBefore(caption, original.next);
    return null;
  }
  const place = {parent: caption.parentNode, next: caption.nextSibling};
  map.append(caption);
  return place;
}

const readWorldControlNames = cacheControlWords(options => {
  const name = (context, action, form) => helpBindingName(context, [action], {...options, form});
  return {exit: name('car', 'interact', 'prose'), entry: name('foot', 'enter-car', 'prose'), use: name('foot', 'use', 'prose'),
    fire: name('foot', 'fire', 'prose'), recover: name('car', 'deep-ping'),
    flame: name('car', 'weapon:star'), spray: name('firetruck', 'spray', 'prose')};
});

export function worldHudFrameModel(duel, state, profile, app = null) {
  const actor = state.onFoot && state.fighter ? state.fighter : state;
  const flat = state.onFoot && state.fighter ? state.fighter : duel.course?.worldAt?.(actor.s, actor.lateral);
  // worldAt has no height. Night 1's fall from the bridge is read from the car's own floor (Claude, at the merge of NIGHT-1-COMBAT).
  const point = flat && flat !== state.fighter && Number.isFinite(state.groundHeight)
    ? {...flat, y: state.groundHeight + (state.airHeight || 0)} : flat;
  const job = state.arena.worldJob?.job;
  const douse = job?.steps[job.stepIndex]?.kind === 'douse';
  const named = duel.featureFlags?.enabled?.('controls-setup');
  const options = named ? promptControlOptions(app) : {};
  const controlNames = named ? readWorldControlNames(options) : undefined;
  const spray = named && douse ? (controlNames.spray ? `hold ${controlNames.spray} to spray` :
    {missing: unassignedControlText('Spray water')}) : undefined;
  const night1RiderTell = activeNight1RiderWarning(state)?.roadRider.attack.kind ?? false;
  return worldHudModel({worldJob: state.arena.worldJob, player: point, speedKmh:(state.speedMph ?? 0) * 1.609344, onFoot:state.onFoot,
    found: profile?.world?.found ?? [], spray, controlNames, night1RiderTell, stageTimeSec: state.stageTimeSec, controlOptions: options});
}

export function createWorldHud({host, app = null, picture = null}) {
  const doc = host.ownerDocument;
  if (doc?.head && !doc.getElementById(STYLE_ID)) {
    const link = doc.createElement('link'); link.id = STYLE_ID; link.rel = 'stylesheet';
    link.href = new URL('./world-hud.css', import.meta.url).href; doc.head.append(link);
  }
  const root = doc.createElement('section'); root.className = 'world-hud'; root.hidden = true;
  root.setAttribute('aria-label', 'Scablands job guidance');
  root.innerHTML = `<div class="world-hud-line" role="status"><span></span><span class="world-hud-dawn-line" hidden></span></div><div class="world-hud-tile" role="status" hidden><span class="world-hud-tile-count"><small>EMBERS</small><strong></strong></span><span class="world-hud-tile-heat"></span></div><div class="world-hud-prompt" role="status"></div><div class="world-hud-progress" hidden></div><div class="world-hud-truck" hidden><span></span><progress></progress></div><div class="world-hud-ember" hidden><b>EMBER</b><span class="world-hud-ember-dots" hidden></span><span class="world-hud-ember-bar"><i></i></span><em></em></div><div class="world-hud-ember world-hud-dawn" hidden><b>DAWN</b><span class="world-hud-ember-bar"><i></i></span><em></em></div><div class="world-hud-brazier-arrow" role="status" hidden><i>▲</i><span></span></div><div class="world-hud-compass" aria-label="Direction to goal"><b>N</b><i></i></div>
    <section class="world-hud-minimap" aria-label="Map of the land round your car"><canvas class="world-hud-minimap-canvas" width="${SMALL_MAP.width}" height="${SMALL_MAP.height}" role="img" aria-label="Map of the land round your car"></canvas></section>
    <button class="world-hud-map-button" type="button" aria-expanded="false">M · MAP</button>
    <section class="world-hud-map" role="dialog" aria-label="Scablands map" hidden><header><b>THE SCABLANDS</b><span class="world-hud-map-sub">The whole land, north at the top. The game stands still while this is open.</span><button type="button" data-world-map-close>CLOSE</button></header>
      <p class="world-hud-amends" hidden></p>
      <div class="world-hud-map-body"><canvas class="world-hud-map-canvas" width="${BIG_MAP.width}" height="${BIG_MAP.height}" role="img" aria-label="Map of the whole land with your car, the job's place and the ways to it"></canvas>
      <aside class="world-hud-ways" aria-label="Ways to the job's place"></aside></div>
      </section>`;
  host.append(root);
  // HOME-GROUND-1: the ground's sentence, the burst bar and the box in which he names his ground.
  const pocket = doc.createElement('aside'); pocket.className = 'mission-pocket'; pocket.hidden = true;
  pocket.setAttribute('aria-label', 'Carried mission notes'); root.appendChild(pocket);
  let pocketKey = '';
  const homeLine = doc.createElement('div'); homeLine.className = 'world-hud-home'; homeLine.setAttribute('role', 'status'); homeLine.hidden = true;
  const buildMeter = doc.createElement('progress'); buildMeter.className = 'world-hud-home-progress';
  buildMeter.max = 1; buildMeter.hidden = true; buildMeter.setAttribute('aria-label', 'Building this stage');
  const diggerKeys = doc.createElement('aside'); diggerKeys.className = 'world-hud-home-keys'; diggerKeys.hidden = true;
  diggerKeys.setAttribute('aria-label', 'Digger keys');
  const travelFade = doc.createElement('div'); travelFade.className = 'world-hud-travel-fade'; travelFade.hidden = true;
  travelFade.setAttribute('aria-hidden', 'true'); root.append(travelFade);
  const burstGauge = doc.createElement('div'); burstGauge.className = 'world-hud-burst'; burstGauge.hidden = true;
  burstGauge.innerHTML = '<b>BURST</b><span><i></i></span>';
  const nameBox = doc.createElement('form'); nameBox.className = 'world-hud-name'; nameBox.hidden = true;
  const nameNavigation = app?._switches?.().enabled('controls-setup') === true;
  nameBox.innerHTML = `<label><b>${HOME_WORDS.nameAsk}</b><input type="text" maxlength="${HOME_NAME_LONGEST}" autocomplete="off" spellcheck="false"></label><p>${HOME_WORDS.nameHint}</p>`;
  const namePresets = nameNavigation ? doc.createElement('div') : null;
  if (namePresets) {
    namePresets.className = 'world-hud-name-presets';
    namePresets.setAttribute('role', 'group');
    namePresets.setAttribute('aria-label', 'Ready names');
    nameBox.insertAdjacentHTML('beforeend', '<p>Or pick a name</p><button type="submit" class="secondary-button">Keep name</button>');
    nameBox.lastElementChild.before(namePresets);
  }
  // HOME-GROUND-2: the board at the gate, in three or four sentences.
  const boardCard = doc.createElement('section'); boardCard.className = 'world-hud-board'; boardCard.hidden = true;
  boardCard.setAttribute('role', 'status'); boardCard.setAttribute('aria-label', 'The board at your gate');
  const homeStack = doc.createElement('div');
  homeStack.className = 'world-hud-home-stack';
  homeStack.append(homeLine, buildMeter);
  root.append(homeStack, diggerKeys, burstGauge, nameBox, boardCard);
  const nameInput = nameBox.querySelector('input'), nameAsk = nameBox.querySelector('b'), nameHint = nameBox.querySelector('p'), burstBar = burstGauge.querySelector('i');
  let naming = '', boardText = '', shownDiggerRows;
  const diggerRows = cacheControlWords((options, mode) => homeDiggerControlRows(mode, options));
  const overheadWords = cacheControlWords((options, variant) => {
    const [kind, item] = variant.split('/');
    return homeOverheadControlWords(options, kind, item);
  });
  nameBox.addEventListener('submit', event => {
    event.preventDefault();
    if (app?.duel?.homeNameInput(nameInput.value)) nameInput.blur();
  });
  namePresets?.addEventListener('click', event => {
    const preset = event.target.closest('[data-name-preset]');
    if (preset) nameInput.value = preset.dataset.namePreset;
  });
  // HOME-GROUND-2: the name in the box is chosen whenever the box takes the keys, so that typing replaces it.
  nameInput.addEventListener('focus', () => nameInput.select?.());
  nameInput.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.code === 'Escape') { event.preventDefault(); app?.duel?.homeNameInput(null); nameInput.blur(); }
  });
  const seenGauge = doc.createElement('div');
  seenGauge.className = 'world-hud-seen';
  seenGauge.hidden = true;
  seenGauge.innerHTML = '<b>SEEN</b><progress aria-label="Seen by the furnace"></progress>';
  root.append(seenGauge);
  const seenMeter = seenGauge.querySelector('progress');
  const line = root.querySelector('.world-hud-line'), compass = root.querySelector('.world-hud-compass i');
  const [topLine, dawnLine] = line.children;
  const tile = root.querySelector('.world-hud-tile'), [tileCount, tileHeat] = [tile.querySelector('strong'), tile.querySelector('.world-hud-tile-heat')];
  const dawnGauge = root.querySelector('.world-hud-dawn');
  const dawnBar = dawnGauge.querySelector('i'), dawnNote = dawnGauge.querySelector('em');
  const prompt = root.querySelector('.world-hud-prompt'), progress = root.querySelector('.world-hud-progress');
  const truckBar = root.querySelector('.world-hud-truck'), truckLabel = truckBar.querySelector('span'), truckMeter = truckBar.querySelector('progress');
  const emberDots = root.querySelector('.world-hud-ember-dots');
  const emberDotNodes = Array.from({length: 6}, () => {const dot = doc.createElement('span'); dot.textContent = '\u25cf'; emberDots.append(dot); return dot;});
  const emberGauge = root.querySelector('.world-hud-ember'), emberBar = emberGauge.querySelector('i'), emberNote = emberGauge.querySelector('em'), emberLabel = emberGauge.querySelector('b');
  const brazierPointer = root.querySelector('.world-hud-brazier-arrow'), brazierDirection = brazierPointer.querySelector('i'), brazierDistance = brazierPointer.querySelector('span');
  let lastJolts = 0;
  const mapButton = root.querySelector('.world-hud-map-button'), map = root.querySelector('.world-hud-map');
  const canvas = root.querySelector('.world-hud-map-canvas'), context = canvas?.getContext?.('2d');
  const smallCanvas = root.querySelector('.world-hud-minimap-canvas'), smallContext = smallCanvas?.getContext?.('2d');
  const ways = root.querySelector('.world-hud-ways');
  const amendsLine = root.querySelector('.world-hud-amends');
  let displayedNight1Plan;
  let active = false, mapOpen = false, disposed = false, pausedByMap = false, captionPlace = null;
  const caption = host.querySelector('#race-callout');
  const land = picture ?? getLandPicture();
  let landCanvas = null, lastSmall = -Infinity, lastKnowledgeVersion = -1, lastFrame = null;
  const night1Maps = new WeakSet();
  const knowledgeOf = new WeakMap(), hotWaysOf = new WeakMap(), crossingChecksOf = new WeakMap();
  // What the maps cost, kept where a check can read it: draws, milliseconds drawing, the slowest draw, and the milliseconds that
  // making the picture of the land took.
  const stats = root.worldMapStats = {smallDraws: 0, smallMs: 0, smallMaxMs: 0, bigDraws: 0, bigMs: 0, waysMs: 0, pictureMs: 0, updateMs: 0, updates: 0};
  const clock = () => globalThis.performance?.now?.() ?? Date.now();
  // FAR-REGION: in the Far Side the big map draws the valley and its way home (the Far Side lies outside the Scablands' picture).
  const mapHeader = map?.querySelector?.('header b'), mapSub = map?.querySelector?.('.world-hud-map-sub');
  const mapWords = {scablands: {title: 'THE SCABLANDS', sub: 'The whole land, north at the top. The game stands still while this is open.',
    dialog: 'Scablands map', canvas: "Map of the whole land with your car, the job's place and the ways to it", ways: "Ways to the job's place"},
  farSide: {title: 'THE FAR SIDE', sub: 'The valley through the tunnel, north at the top. The game stands still while this is open.',
    dialog: 'Far Side map', canvas: 'Map of the Far Side with your car: the valley, the river, the Top Pond, the track and the tunnel home', ways: 'The way home'}};
  const nameMap = words => {
    if (mapHeader && mapHeader.textContent !== words.title) mapHeader.textContent = words.title;
    if (mapSub && mapSub.textContent !== words.sub) mapSub.textContent = words.sub;
    map?.setAttribute?.('aria-label', words.dialog); canvas?.setAttribute?.('aria-label', words.canvas); ways?.setAttribute?.('aria-label', words.ways);
  };
  const drawBig = frame => {
    const began = clock();
    nameMap(frame.farSide ? mapWords.farSide : mapWords.scablands);
    if (frame.farSide) {
      const home = farSideWayHome(frame.car);
      ways.innerHTML = `<h3>THE WAY HOME</h3><ol><li class="world-hud-way" style="--way:${wayColour(0)}"><b>A</b><div><strong>${escapeText(home.name)}</strong> <em>${wayKm(home.metres)}</em><ul>${home.lines.map(line => `<li>${escapeText(line)}</li>`).join('')}</ul></div></li></ol>`;
      amendsLine.hidden = true;
      if (context) drawFarSideBigMap(context, frame, BIG_MAP);
      stats.bigDraws++; stats.bigMs = clock() - began;
      return;
    }
    const hotDelivery = frame.worldJob?.definition?.id === 'everburn-hot-delivery';
    const target = hotDelivery ? LAND.at('tin-town') : frame.target;
    displayedNight1Plan = frame.worldJob?.night1?.plannedRoute;
    const result = worldMapWays({worldJob: frame.worldJob, car: frame.car, target});
    stats.waysMs = clock() - began;
    ways.innerHTML = waysMarkup(result, frame.target?.name, frame.knowledge, {hotDelivery});
    const amends = amendsProgress(frame.worldJob?.tinTownExile);
    amendsLine.hidden = !amends;
    if (amends) amendsLine.textContent = EXILE_CAMP.name + '. Amends: ' + amends.delivered + ' of ' + amends.owed + ' delivered.';
    if (context) drawBigMap(context, {...frame, ways: hotDelivery ? result.ways.filter(way => way.id === 'east-road' || frame.knowledge.ways.has(way.id)) : result.ways}, BIG_MAP);
    stats.bigDraws++; stats.bigMs = clock() - began;
  };
  // DAY-3-SCREENS: a chapter's map that opens by itself at a talk's choices (Day 3's forge) stands beside them instead of
  // over them: `besideTalk` is that talk step, and `closed` whether the player put the map away for the rest of it.
  let besideTalk = null;
  // The caption sits on the map's lower edge while the game is paused for the map.
  const setMapOpen = (value, beside = false) => {
    if (value && !mapOpen && app?.duel.state.paused) return;
    host.classList?.toggle('world-map-beside', value && beside);
    // The menu keeps the talk's choices for a pad while the map stands beside them (src/screen-router.js).
    if (app) app.worldMapBeside = value && beside;
    if (value === mapOpen) return;
    if (value && app) {
      app.worldMapOpen = true;
      if (app.duel.state.arena?.worldJob?.job.steps[app.duel.state.arena.worldJob.job.stepIndex]?.kind !== 'talk') { app.togglePause(); pausedByMap = true; }
    }
    mapOpen = value; map.hidden = !mapOpen; mapButton.setAttribute('aria-expanded', String(mapOpen)); host.classList?.toggle('world-map-open', mapOpen);
    captionPlace = moveMapCaption(caption, map, captionPlace);
    if (!value && app) { app.worldMapOpen = false; if (pausedByMap && app.duel.state.paused) app.togglePause(); pausedByMap = false; }
    if (mapOpen && lastFrame) drawBig(lastFrame);
  };
  // The player opening or closing the map: beside a talk, a map put away stays away until that talk step ends.
  const playerSetsMap = value => {
    if (besideTalk) besideTalk.closed = !value;
    setMapOpen(value, !!besideTalk);
  };
  registerMenuScope(map, {
    handle(action) {
      if (action !== 'menu-back') return false;
      playerSetsMap(false);
      return true;
    },
  });
  registerMenuScope(nameBox, {
    handle(action, active) {
      if (action === 'menu-confirm' && active === nameInput) nameBox.requestSubmit();
      else if (action === 'menu-back') {
        app?.duel?.homeNameInput(null);
        nameInput.blur();
      } else return false;
      return true;
    },
  });
  const click = event => {
    if (event.target.closest?.('[data-world-map-close]')) playerSetsMap(false);
    else if (event.target.closest?.('.world-hud-map-button')) playerSetsMap(!mapOpen);
  };
  const keydown = event => {
    if (!active || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName) || event.target?.isContentEditable) return;
    if (event.code === 'KeyM') { event.preventDefault(); playerSetsMap(!mapOpen); }
    else if (event.code === 'Escape' && mapOpen) { event.preventDefault(); playerSetsMap(false); }
  };
  root.addEventListener('click', click); doc.addEventListener('keydown', keydown);
  return {
    stats,
    update(state, duel, profile) {
      if (disposed) return;
      active = state?.arena?.mode === 'world-job' && ['countdown', 'racing'].includes(state.status);
      root.hidden = !active;
      host.classList?.toggle('world-minimap-on', active);
      if (!active) { besideTalk = null; setMapOpen(false); caption?.classList.remove('bridge-line'); return; }
      const began = clock();
      // The picture of the land is made, a slice a frame, from the first frame of the first job; until it is whole the maps show what is done.
      if (!land.done) { const before = clock(); land.step(state.status === 'countdown' ? PICTURE_SLICE_COUNTDOWN_MS : PICTURE_SLICE_MS); stats.pictureMs += clock() - before; }
      if (doc.createElement && !landCanvas) landCanvas = createPictureCanvas(land, doc);
      if (landCanvas && landCanvas.update()) lastSmall = -Infinity;
      const model = worldHudFrameModel(duel, state, profile, app);
      const chapterJob = state.arena.worldJob?.job;
      const chapterStep = chapterJob?.steps[chapterJob.stepIndex];
      const top = model.line;
      topLine.textContent = top;
      // NIGHT-5-SCREENS: The Long Cold's embers are one small plate under the game's logo (`.world-hud-tile`), on every screen of
      // the night, and never a second and third line of the top caption (which grew into the rear-view mirror).
      const dawnText = [model.raidCount, model.dawnLine].filter(Boolean).join(' · ');
      host.classList?.toggle('in-long-cold', model.longCold !== null);
      tile.hidden = model.longCold === null;
      tile.classList.toggle('is-hearth', model.longCold !== null && chapterStep?.id === 'hearth');
      if (model.longCold) {
        const count = model.longCold.count.replace(/^EMBERS\s*/, '');
        if (tileCount.textContent !== count) tileCount.textContent = count;
        if (tileHeat.textContent !== model.longCold.heat) tileHeat.textContent = model.longCold.heat;
      }
      if (dawnLine.textContent !== dawnText) dawnLine.textContent = dawnText;
      dawnLine.hidden = !dawnText;
      line.hidden = !top;
      const nextPocket = model.pocket.map(row => row.id).join('|');
      pocket.hidden = !nextPocket;
      root.classList.toggle('has-mission-pocket', !!nextPocket);
      if (nextPocket !== pocketKey) { pocketKey = nextPocket; pocket.innerHTML = pocketMarkup(model.pocket); }
      prompt.textContent = model.prompt;
      prompt.classList.toggle('night-one-handoff', model.night1Handoff);
      // With nothing to ask, the box goes too (it stayed as an empty dark pill beside the mirror).
      prompt.hidden = !model.prompt;
      const bars=model.wave?[{label:`WAVE ${Math.min(model.wave.value+1,model.wave.max)} / ${model.wave.max}`,value:Math.min(model.wave.value+1,model.wave.max),max:model.wave.max}]:[];
      if(model.well)bars.push({label:`WELL ${Math.ceil(model.well.value)} / ${model.well.max}`,value:model.well.value,max:model.well.max});
      progress.hidden=!bars.length;
      progress.replaceChildren(...bars.flatMap(bar=>{const label=doc.createElement('span'),meter=doc.createElement('progress');label.textContent=bar.label;meter.max=bar.max;meter.value=bar.value;meter.setAttribute('aria-label',bar.label);return[label,meter];}));
      // RUN-GAS: Big Bess's health sits at the lower left above the armour bar, clear of the rear-view mirror and the caption line.
      truckBar.hidden=!model.truck;
      if(model.truck){const label=`BIG BESS ${Math.ceil(model.truck.value)} / ${model.truck.max}`;truckLabel.textContent=label;truckMeter.max=model.truck.max;truckMeter.value=model.truck.value;truckMeter.setAttribute('aria-label',label);}
      // The ember gauge: a glowing bar that dims as the ember falls, flashes when a jolt takes ember, and says OUT at 0.
      seenGauge.hidden = !model.seen;
      if (model.seen) {
        seenMeter.max = model.seen.max;
        seenMeter.value = model.seen.value;
      }
      emberGauge.hidden = !model.ember && !model.brand && !model.bellows && !model.gas && !model.load && !model.water && !model.lesson;
      if (model.load) drawLoadGauge(model.load, emberGauge, emberBar, emberLabel, emberNote);
      if (model.water) drawWaterGauge(model.water, emberGauge, emberBar, emberLabel, emberNote);
      if (model.gas) drawGasGauge(model.gas, emberGauge, emberBar, emberLabel, emberNote);
      if (model.lesson) {
        const progress = model.lesson.progress;
        emberBar.style.width = `${(progress * 100).toFixed(1)}%`;
        emberGauge.style.setProperty('--ember-glow', progress.toFixed(2));
        emberGauge.classList.remove('is-out', 'is-losing', 'is-flashing');
        emberLabel.textContent = 'THE LESSON';
        emberNote.textContent = model.lesson.line;
        emberGauge.setAttribute('aria-label', model.lesson.line);
      }
      if (model.bellows) drawBellowsGauge(model.bellows, emberGauge, emberBar, emberLabel, emberNote);
      dawnGauge.hidden = !model.dawn;
      if (model.dawn) {
        const {value, max} = model.dawn;
        dawnBar.style.width = `${(value / max * 100).toFixed(1)}%`;
        dawnNote.textContent = `${Math.ceil(value)} s`;
      }
      if (model.brand) drawBrandGauge(model.brand, emberGauge, emberBar, emberLabel, emberNote);
      emberDots.hidden = model.ember?.lumps === undefined;
      if (!emberDots.hidden) {
        emberDotNodes.forEach((dot, i) => dot.classList.toggle('is-grey', i >= model.ember.lumps));
        emberDots.setAttribute('aria-label', model.ember.lumps + ' red lumps left');
      }
      if (model.ember) {
        const share = Math.max(0, Math.min(1, model.ember.value / model.ember.max));
        emberBar.style.width = `${(share * 100).toFixed(1)}%`;
        emberGauge.style.setProperty('--ember-glow', share.toFixed(2));
        emberGauge.classList.toggle('is-out', model.ember.out);
        emberGauge.classList.toggle('is-losing', !model.ember.out && model.ember.rate > 1);
        emberLabel.textContent = model.ember.out ? 'OUT' : 'EMBER';
        emberNote.textContent = model.ember.out ? 'back to ' + (model.ember.returnTo ?? 'the brazier') : `${Math.ceil(model.ember.value)}`;
        if (model.ember.jolts !== lastJolts) {
          lastJolts = model.ember.jolts;
          emberGauge.classList.remove('is-flashing'); void emberGauge.offsetWidth; emberGauge.classList.add('is-flashing');
        }
        emberGauge.setAttribute('aria-label', model.ember.out ? 'Ember out, go back to ' + (model.ember.returnTo ?? 'the brazier') : `Ember ${Math.ceil(model.ember.value)} out of ${model.ember.max}`);
      }
      compass.style.transform = model.arrow === null ? 'rotate(0deg)' : `rotate(${model.arrow}deg)`;
      const home = model.home;
      const fade = Math.max(home?.travelFade ?? 0, model.exileFade);
      travelFade.hidden = fade <= 0;
      travelFade.style.opacity = String(fade);
      root.classList.toggle('is-home-building', home?.building === true);
      const homeOptions = home && duel.featureFlags?.enabled?.('controls-setup') ? promptControlOptions(app) : {};
      const homePrompt = homeOptions.device && home?.abovePrompt
        ? overheadWords(homeOptions, home.abovePrompt.kind + '/' + home.abovePrompt.tool)
        : renderControlText(home?.controlPrompt ?? home?.prompt, homeOptions, state.onFoot);
      homeLine.textContent = home && !home.naming ? homePrompt : '';
      homeLine.hidden = !homeLine.textContent;
      buildMeter.hidden = home?.buildProgress == null || home?.naming;
      buildMeter.value = home?.buildProgress ?? 0;
      diggerKeys.hidden = !home?.diggerKeys || home.naming;
      const rows = diggerRows(homeOptions, home?.diggerKeys);
      if (shownDiggerRows !== rows) {
        shownDiggerRows = rows;
        diggerKeys.replaceChildren(...rows.map(text => {
          const line = doc.createElement('p'); line.textContent = text; return line;
        }));
      }
      burstGauge.hidden = !home?.burst;
      if (home?.burst) { burstBar.style.width = `${(home.burst.share * 100).toFixed(1)}%`; burstGauge.classList.toggle('is-spent', home.burst.spent); }
      const lines = home?.board && !home.naming && app?.footCameraMode !== 'overhead' ? home.board : null;
      const boardLines = (lines ?? []).map(text => renderControlText(text, homeOptions, state.onFoot));
      const nextBoard = boardLines.join('|');
      if (nextBoard !== boardText) {
        boardText = nextBoard; boardCard.hidden = !lines;
        boardCard.replaceChildren(...boardLines.map(text => { const line = doc.createElement('p'); line.textContent = text; return line; }));
      }
      if (home?.namingKey) nameHint.textContent = renderControlText(home.controlNameHint, homeOptions, true);
      if ((home?.namingKey ?? '') !== naming) {
        naming = home?.namingKey ?? ''; nameBox.hidden = !naming;
        if (naming) {
          nameAsk.textContent = home.ask;
          nameInput.value = home.name;
          if (namePresets) {
            const names = naming.startsWith('hen-') ? ['Pip', 'Clover', 'Pebble'] : ['Juniper Rest', 'Copper Patch', 'Windmill Yard'];
            namePresets.replaceChildren(...names.map(name => {
              const button = doc.createElement('button');
              button.type = 'button';
              button.className = 'secondary-button';
              button.textContent = name;
              button.dataset.namePreset = name;
              return button;
            }));
          }
          if (doc.pointerLockElement) doc.exitPointerLock?.();
          nameInput.focus?.(); nameInput.select?.();
        }
      }
      // HOME-GROUND-2: the box may open while a talk is still closing, before it can take the keys; until it has them it
      // takes them, with the old name chosen so that typing replaces it.
      if (naming && !nameBox.hidden && !nameBox.contains(doc.activeElement) && nameInput.getClientRects?.().length) {
        nameInput.focus?.(); nameInput.select?.();
      }
      // The maps read the game and change nothing in it. What the player has learnt stays for the job.
      const worldJob = state.arena.worldJob;
      let knowledge = knowledgeOf.get(worldJob);
      if (!knowledge) knowledgeOf.set(worldJob, knowledge = createKnowledge());
      const frame = worldMapFrame({state, course: duel.course, model, knowledge, picture: land, canvas: landCanvas?.canvas ?? null});
      frame.landmarkLines = duel.course.realismThings?.landmarkLines ?? [];
      frame.farSide = atFarSide(duel.course, frame.car); // FAR-REGION: the maps draw the valley there
      learn(knowledge, {car: frame.car, ...jobFacts(worldJob), crossings: land.marks.crossings, tunnels: duel.course.groundTunnels});
      if (worldJob?.definition?.id === 'everburn-hot-delivery') {
        let result = hotWaysOf.get(worldJob);
        if (!result) {
          result = worldMapWays({worldJob, car: frame.car, target: LAND.at('tin-town')});
          hotWaysOf.set(worldJob, result);
        }
        let crossingChecks = crossingChecksOf.get(worldJob);
        if (!crossingChecks) crossingChecksOf.set(worldJob, crossingChecks = {last: -Infinity});
        checkWayCrossings(crossingChecks, state.stageTimeSec ?? 0, knowledge, result, land.marks.crossings, frame.car, duel.course.groundTunnels);
        learnDrivenWays(knowledge, result, frame.car);
        learnHotDeliveryDangers(knowledge, worldJob, frame.car);
      }
      const pointer = brazierArrow(model.ember, frame.car, knowledge);
      brazierPointer.hidden = !pointer;
      if (pointer) {
        brazierPointer.style.left = `${pointer.x}%`;
        brazierPointer.style.top = `${pointer.y}%`;
        brazierDirection.style.transform = `rotate(${pointer.angle}deg)`;
        brazierDistance.textContent = `${Math.round(pointer.distance)} m`;
        brazierPointer.setAttribute('aria-label', `Nearest known brazier, ${Math.round(pointer.distance)} metres away`);
      }
      lastFrame = frame;
      // On Night 1's bridge the radio line is one small plate under the mirror, clear of the planks he must watch.
      caption?.classList.toggle('bridge-line', !!(worldJob?.night1 && worldJob.job.steps[worldJob.job.stepIndex]?.bridgeAsh));
      const currentStep = worldJob?.job?.steps[worldJob.job.stepIndex];
      const talkPhase = worldJob?.job?.stepState?.screen?.phase;
      if (currentStep?.showChapterMap && currentStep.kind === 'talk') {
        // Beside the talk the map shows while its choices are up, steps aside for an answer and comes back with them.
        if (besideTalk?.worldJob !== worldJob || besideTalk.stepIndex !== worldJob.job.stepIndex)
          besideTalk = {worldJob, stepIndex: worldJob.job.stepIndex, closed: false};
        const wanted = ['options', 'amounts'].includes(talkPhase) && !besideTalk.closed && !state.paused;
        if (wanted !== mapOpen) setMapOpen(wanted, true);
      } else {
        if (besideTalk) { besideTalk = null; setMapOpen(false); }
        if (!night1Maps.has(worldJob) && worldJob?.night1 && currentStep?.id === 'gate' && talkPhase === 'options') {
          night1Maps.add(worldJob); setMapOpen(true);
        }
      }
      if (mapOpen) {
        if (worldJob?.night1?.plannedRoute !== displayedNight1Plan) drawBig(frame);
        stats.updates++; stats.updateMs += clock() - began;
        return;
      }
      const now = clock();
      if (smallContext && (now - lastSmall >= SMALL_MAP_EVERY_MS || knowledge.version !== lastKnowledgeVersion)) {
        lastSmall = now; lastKnowledgeVersion = knowledge.version;
        const before = clock();
        const sawpit = atSawpit(worldJob);
        // FAR-REGION: in the Far Side the small map draws the valley (it lies outside the Scablands' picture).
        const farSideMap = !sawpit && frame.farSide;
        const marker = sawpit ? drawSawpitMap(smallContext,frame,SMALL_MAP) : farSideMap ? drawFarSideMap(smallContext, frame, SMALL_MAP) : drawSmallMap(smallContext, frame, SMALL_MAP);
        const cost = clock() - before;
        stats.smallDraws++; stats.smallMs += cost; stats.smallMaxMs = Math.max(stats.smallMaxMs, cost);
        const label = sawpit ? 'Map of the Sawpit: the clearing, Agnes, the timber and the south post home. North at the top.' : farSideMap ? 'Map of the Far Side round your car: the valley, the river, the track and the tunnel home. North at the top.' : `Map of the land round your car, north at the top. ${frame.target ? (marker?.onMap ? `${frame.target.name} is on the map.` : `${frame.target.name} is ${marker?.km?.toFixed(1)} km away.`) : ''}`;
        const dace = frame.actors.find(actor => actor.id === 'dace');
        const tracking = dace?.kind === 'dace' ? ' Dace is in sight.' : dace ? ' Dace’s last seen position is marked.' : '';
        if (smallCanvas.getAttribute('aria-label') !== label + tracking) smallCanvas.setAttribute('aria-label', label + tracking);
        smallCanvas.dataset.dace = dace?.kind ?? '';
      }
      stats.updates++; stats.updateMs += clock() - began;
    },
    dispose() {
      if (disposed) return;
      if (captionPlace) captionPlace = moveMapCaption(caption, map, captionPlace);
      disposed = true; root.removeEventListener('click', click); doc.removeEventListener('keydown', keydown); host.classList?.remove('world-map-open'); caption?.classList.remove('bridge-line'); host.classList?.remove('world-minimap-on'); host.classList?.remove('in-long-cold'); root.remove();
    },
  };
}
