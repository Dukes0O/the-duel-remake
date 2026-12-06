import {controlKey} from '../../control-text.js';
import {captionSeconds} from '../../story/caption-queue.js';
import {canUseFrom} from './steps/reach.js';
import {createFootFight, FOOT_FIGHT_RULE, stepFootFight} from './foot-fight-rule.js';

// Light the Town's load and lamps. The existing fighter owns all movement.
// All state here lasts for one job; none of it changes the career save.
export const BRAND_RULE = Object.freeze({
  burnSeconds: 90,
  relightRadius: 3,
  lampRadius: 3.5,
  lampSeconds: 2,
  lampRingWidth: 0.45,
  lampRingLift: 0.04,
  lampRingOpacity: 0.55,
  lampDistanceDecimalsBelow: 10,
  lampProgressTopPixels: 50,
  lampProgressWidthPixels: 250,
  meetingRadius: 8,
  auntieEast: -1,
  auntieSouth: 6,
  auntieHeight: 1.7,
  stoppedKmh: 1,
  endingSeconds: 9,
  theftAtSeconds: 5,
  thiefRunMps: 6,
  thiefLoadWidth: 0.55,
  thiefLoadHeight: 0.75,
  thiefLoadDepth: 0.3,
  thiefLoadLift: 1.1,
  thiefLoadBehind: 0.3,
  duskSeconds: 240,
  ashWaves: Object.freeze([1, 2]),
  smotherRadius: 2,
  lampWarningMetres: 15,
  smotherSeconds: 4,
  ashReleaseHeight: 1.4,
  ashArcHeight: 1.5,
  ashMarkWidth: 0.1,
  ashMarkLift: 0.04,
  swingRadius: 2,
  toolsWarningMetres: 12,
  mapMetresAcross: 300,
  mapPaddingMetres: 20,
  mapScaleBarMetres: 50,
  mapFireRadiusPixels: 6,
  mapFireStrokePixels: 2,
  mapLabelOffsetPixels: 13,
  mapLabelSizePixels: 12,
  footMarkerBottomPixels: 132,
  handFlamerRadius: 6,
  ashWalkMps: 4.5,
  ashRadiusMetres: 0.4,
  ashEntrySpacingMetres: 20,
  ashSeparationMetres: 1.2,
  ashYieldDegrees: 60,
  ashBackStepShare: 0.5,
  alleyCellMetres: 2,
  alleySampleMetres: 0.25,
  alleyReachMetres: 0.5,
  alleyRepathMetres: 4,
  alleyMarginMetres: 4,
  recoveryLampMetres: 2,
  recoveryClearanceMetres: 0.55,
  recoveryDirections: 16,
  lampClearance: 1.5,
  postRadius: 0.15,
  postHeight: 2.4,
  lanternWidth: 0.55,
  lanternHeight: 0.6,
  lanternLightRadius: 25,
  brandLength: 0.8,
  brandRadius: 0.035,
  brandHandSide: 0.3,
  brandHandHeight: 1.05,
  brandHandForward: 1,
  brandFlameHeight: 0.32,
  brandLightRadius: 12,
  brandLightIntensity: 8,
  wallEntryInset: 1,
  sites: Object.freeze({
    pumpSouth: 5,
    towerEast: 5,
    mastEast: 0.7,
    mastNorth: 3,
    hearthApproachSouth: 2.8,
    thiefAlleyEast: 20,
    thiefAlleySouth: 7,
    thiefGateApproachSouth: 30,
  }),
  pay: Object.freeze({one: 100, two: 70, many: 50}),
});

// The ending clock owns the runner's progress. Drawing it twice cannot move it.
export function brandThiefPose(step, state) {
  const path = step?.theftPath;
  if (!step?.brand || !state?.theftStarted || !path?.length) return null;
  const travelled = Math.max(0, state.endingElapsed - BRAND_RULE.theftAtSeconds) * BRAND_RULE.thiefRunMps;
  let remaining = travelled;
  for (let index = 1; index < path.length; index++) {
    const a = path[index - 1].position, b = path[index].position;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (remaining <= length || index === path.length - 1) {
      const share = length > 0 ? Math.min(1, remaining / length) : 1;
      return {x: a.x + (b.x - a.x) * share, z: a.z + (b.z - a.z) * share,
        yaw: Math.atan2(b.x - a.x, b.z - a.z), steps: travelled};
    }
    remaining -= length;
  }
  return null;
}

export const BRAND_LINES = Object.freeze({
  lamps: "Auntie Solder: The fire is in. Now the lamps. Three of them, dark a year.",
  alleys: "Auntie Solder: You can't get that car down my alleys. You've legs, haven't you?",
  brand: `Cinder: Hold ${controlKey('car', 'interact')} to step out. Take a brand from the hearth.`,
  awake: 'Auntie Solder: Three lamps. Now we can see how bad it is.',
  thief: "Auntie Solder: Thief! He's got my bellows!",
  wallFirst: "Auntie Solder: One's over the wall!",
  wallSecond: 'Auntie Solder: Two more over the wall!',
  pump: 'Auntie Solder: They are at the pump lamp!',
  tower: 'Auntie Solder: They are at the tower lamp!',
  mast: 'Auntie Solder: They are at the mast lamp!',
  tools: 'Cinder: The hand flamer drops an Ash Man. Up close, the same click swings the brand.',
});

const spot = value => value?.position ?? value;
const distance = (a, b) => a && b
  ? Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z) : Infinity;

// Defence loans use the same burn time as a brand taken from the hearth.
export function defenceBrandSeconds(threadDefence, seconds) {
  if (!threadDefence?.weapons.includes('brand')) return null;
  return Math.max(0, (threadDefence.brandBurnsUntil ?? Infinity) - seconds);
}

// The held brand can swing in open air. Hit range is checked by the fight.
export function brandSwingReady(state, heldItem) {
  const world = state.arena?.mode === 'world-job' && state.arena.worldJob;
  const job = world?.job, fighter = state.onFoot && state.fighter;
  if (state.status !== 'racing' || state.paused || !fighter || fighter.knockedDown) return false;
  if (world?.night1) return heldItem === 'burning-brand' && !(fighter.bailTumbleSeconds > 0);
  if (job?.steps[job.stepIndex]?.townEnding) {
    if (job.stepState?.townEnding || fighter.bailTumbleSeconds > 0) return false;
    if (heldItem || state.footWeapons?.belt) return (heldItem ?? state.footWeapons.selected) === 'burning-brand';
    if (!(job.stepState?.brandSeconds > 0)) return false;
    if (state.footWeapons?.selected !== 'hand-flamer') return true;
    // The old controls still pick the brand up close and let the selected flamer work at range.
    const foes = world.actors.filter(actor => actor.brandAsh && !actor.knockedDown);
    if (foes.some(actor => distance(actor, fighter) <= FOOT_FIGHT_RULE.brand.reach)) return true;
    return !state.fighterInput?.aim && !foes.some(actor =>
      Math.hypot(actor.x - fighter.x, actor.z - fighter.z) <= BRAND_RULE.handFlamerRadius &&
      Math.abs(actor.y - fighter.y) < 2);
  }
  if (world?.threadDefence?.weapons.includes('brand'))
    return world.actors.some(actor => actor.footFightKind === 'ash-searcher' && !actor.missionRetreat &&
      distance(actor, fighter) <= FOOT_FIGHT_RULE.brand.reach);
  return job?.steps[job.stepIndex]?.brand === true && job.stepState?.brandSeconds > 0 &&
    world.actors.some(actor => actor.brandAsh && distance(actor, fighter) <= BRAND_RULE.swingRadius);
}

// The town chooses the waves and which lamps to put out. The foot fight owns attacks and health.
export function stepBrandAsh(step, state, view, dt = 0) {
  const lamps = step.places ?? [], entries = step.ashEntries ?? [];
  const fighter = view.onFoot ? view.fighter : null;
  const here = fighter ? fighter.knockedDown ? null : fighter.position : view.player?.position;
  const seen = [...(state.seen ?? [])];
  const ashMen = view.ashMen ?? [], foes = [];
  const requests = [], events = [], smotheredLamps = [];
  let toolsExplained = state.toolsExplained;
  if (!toolsExplained && fighter && ashMen.some(actor => actor.health !== 0 &&
      distance(spot(actor), here) <= BRAND_RULE.toolsWarningMetres)) {
    toolsExplained = true;
    requests.push({type: 'say', lineId: 'brand.tools'});
  }
  const nearest = (places, from) => places.reduce((best, place) =>
    distance(spot(place), from) < distance(spot(best), from) ? place : best, null);
  for (const lamp of lamps) if (view.lamps?.[lamp.id] && !seen.includes(lamp.id)) seen.push(lamp.id);
  let wave = state.wave ?? 0;
  while (wave < BRAND_RULE.ashWaves.length && seen.length > wave && entries.length && here) {
    const usedEntries = [];
    const kind = wave === 0 ? 'ash-smotherer' : 'ash-thrower';
    for (let index = 0; index < BRAND_RULE.ashWaves[wave]; index++) {
      const available = entries.filter(entry => usedEntries.every(used =>
        distance(spot(entry), spot(used)) >= BRAND_RULE.ashEntrySpacingMetres) &&
        ashMen.every(actor => actor.health === 0 || distance(spot(entry), spot(actor)) >= BRAND_RULE.ashSeparationMetres) &&
        requests.filter(request => request.type === 'spawnBrandAsh').every(request =>
          distance(spot(entry), spot(request.from)) >= BRAND_RULE.ashSeparationMetres));
      const from = available.reduce((best, entry) => !best ||
        distance(spot(entry), here) > distance(spot(best), here) ? entry : best, null);
      if (!from) throw new Error('The town needs separate clear wall entries for its Ash Men.');
      usedEntries.push(from);
      const id = `town-ash-${wave}-${index}`;
      foes.push({id, kind});
      requests.push({type: 'spawnBrandAsh', id, kind, from});
    }
    events.push({type: 'ashOverWall', lineId: wave === 0 ? 'brand.wallFirst' : 'brand.wallSecond'});
    wave++;
  }

  const arriving = createFootFight(foes);
  const previous = {...arriving, ...state, knockedOut: fighter?.knockedDown && state.knockedOut,
    men: {...state.men, ...arriving.men}};
  const brandOut = view.brandSeconds <= 0;
  const litLamps = lamps.filter(lamp => view.lamps?.[lamp.id]);
  const orders = {}, targets = {}, soughtLamps = new Set();
  for (const actor of ashMen) {
    const man = previous.men[actor.id];
    if (!man || man.health === 0 || actor.health === 0) continue;
    const smotherer = man.kind === 'ash-smotherer';
    if (smotherer || (brandOut && !man.ash)) {
      const unclaimed = litLamps.filter(lamp => !soughtLamps.has(lamp.id));
      const lamp = nearest(unclaimed.length ? unclaimed : litLamps, spot(actor));
      if (lamp) {
        soughtLamps.add(lamp.id);
        targets[actor.id] = lamp;
        orders[actor.id] = lamp;
      }
    }
    if (!orders[actor.id] && (!smotherer || fighter)) orders[actor.id] = here;
  }

  const fight = stepFootFight(previous, {...view, throwsEnabled: !brandOut}, orders, dt);
  events.push(...fight.events);
  requests.push(...fight.requests);

  // Warn once while anyone is at a lit lamp. Another warning can follow if all leave or it goes out.
  const warnedBefore = new Set(state.lampsWarned ?? []), atLamps = new Set();
  for (const actor of ashMen) {
    const man = fight.state.men[actor.id], lamp = targets[actor.id];
    if (!man || man.health === 0) continue;
    const gap = distance(spot(actor), spot(lamp));
    if (gap <= BRAND_RULE.lampWarningMetres) {
      if (!warnedBefore.has(lamp.id) && !atLamps.has(lamp.id)) events.push({type: 'lampThreatened', id: lamp.id});
      atLamps.add(lamp.id);
    }
    const seconds = lamp && view.stunnedId !== actor.id && !man.strike && canUseFrom(spot(actor), lamp, BRAND_RULE.smotherRadius, view.walkingGrid)
      ? (man.lamp === lamp.id ? man.smotherSeconds ?? 0 : 0) + dt : 0;
    man.lamp = lamp?.id ?? null;
    man.smotherSeconds = seconds >= BRAND_RULE.smotherSeconds ? 0 : seconds;
    if (seconds >= BRAND_RULE.smotherSeconds && !smotheredLamps.includes(lamp.id)) smotheredLamps.push(lamp.id);
  }
  return {state: {...fight.state, seen, wave, toolsExplained, lampsWarned: [...atLamps]}, requests, events,
    smotheredLamps, brandAshed: fight.brandAshed, health: fight.health};
}

export function brandPay(brandsUsed) {
  return brandsUsed === 1 ? BRAND_RULE.pay.one
    : brandsUsed === 2 ? BRAND_RULE.pay.two : BRAND_RULE.pay.many;
}

export function brandSentence(brandsUsed) {
  return brandsUsed === 1 ? 'You lit the town with one brand.'
    : brandsUsed === 2 ? 'You lit the town with two brands.'
      : `You lit the town with ${brandsUsed} brands.`;
}

// Called by the existing onfoot step only when it names a brand and hearth.
// Ash impacts and lamp smothering are facts supplied by the job's opponents.
export function stepBrand(step, state, view, dt) {
  const rule = BRAND_RULE;
  // The stop beside Auntie is the meeting: made in the car, before a brand can be taken. From that moment the hearth
  // gives a brand, and Auntie's two sentences are said while the player may already be stepping out (Claude's hand play,
  // 17 November 2026: the hearth gave nothing for twelve seconds while the screen said HOLD F TO GET OUT).
  // The meeting is optional so rule fixtures can exercise the load directly.
  const briefing = [];
  if (step.meeting && !state.brandBriefed) {
    const stopped = !view.onFoot && Math.abs(view.speedKmh ?? 0) < rule.stoppedKmh;
    if (!stopped || distance(view.player?.position, spot(step.meeting)) > rule.meetingRadius)
      return {state, complete: false, events: [], requests: [{type: 'marker', place: step.meeting}]};
    briefing.push(...['lamps', 'alleys'].map(key => ({type: 'say', lineId: `brand.${key}`})));
    state = {...state, brandMeeting: true, brandBriefed: true};
  } else if (state.brandMeeting && !state.brandHinted &&
      !(state.lineQueue?.length > 0) && !(state.lineRemaining > 0)) {
    // Cinder's hint follows Auntie's sentences, and only for a player who is still sitting in the car without a brand.
    state = {...state, brandHinted: true};
    if (!view.onFoot && !(state.brandsUsed > 0)) briefing.push({type: 'say', lineId: 'brand.brand'});
  }
  // Once the town wakes, neither ash nor a burning brand can undo arrival.
  if (state.townEnding) return stepBrandEnding(state, dt);
  const next = {...state, lamps: {...state.lamps},
    brandSeconds: state.brandSeconds ?? 0, brandsUsed: state.brandsUsed ?? 0,
    brandElapsed: state.brandElapsed ?? 0};
  const events = [], requests = [...briefing];
  if (step.townEnding && view.brandSwing && view.onFoot && view.fighter?.position)
    events.push({type: 'brandSwing', position: {...view.fighter.position}, cue: 'world.brand.swing'});
  const belt = view.heldTool !== undefined;
  if (belt) next.brandWorkInReach = false;
  const lamps = step.places ?? [];
  const ash = step.ashEntries?.length ? stepBrandAsh(step, state.brandAsh ?? {},
    {...view, lamps: next.lamps, brandSeconds: next.brandSeconds}, dt) : null;
  if (ash) {
    next.brandAsh = ash.state;
    events.push(...ash.events);
    requests.push(...ash.requests);
    if (ash.health !== view.fighter?.health && Number.isFinite(ash.health))
      requests.push({type: 'footFightHealth', health: ash.health, knockout: ash.health === 0});
    for (const event of ash.events) if (event.type === 'lampThreatened')
      requests.push({type: 'say', lineId: `brand.${event.id}`});
    else if (event.type === 'ashOverWall')
      requests.push({type: 'say', lineId: event.lineId});
  }
  const here = view.onFoot ? view.fighter?.position : null;
  const carried = next.brandsUsed > 0;
  if (carried) next.brandElapsed += dt;
  next.dusk = Math.min(1, next.brandElapsed / rule.duskSeconds);

  for (const id of [...(view.smotheredLamps ?? []), ...(ash?.smotheredLamps ?? [])]) {
    if (next.lamps[id] && lamps.some(lamp => lamp.id === id)) {
      next.lamps[id] = false;
      events.push({type: 'lampSmothered', id});
    }
  }

  // A knockdown's recovery request is issued once, even across many frames.
  if (view.onFoot && (view.fighter?.knockedDown || ash?.health === 0)) {
    const last = lamps.find(lamp => lamp.id === state.lastLamp);
    const place = view.difficulty === 'easy' && last ? last : step.hearth;
    if (!state.brandKnockdown) {
      const text = place === step.hearth ? 'Down. Returning to the hearth.' : 'Down. Returning to the lamp.';
      next.returnNotice = {text, remaining:captionSeconds(text)};
      if (ash?.health === 0 || (step.townEnding && view.fighter?.knockedDown))
        requests.push({type: 'holdBrandRecovery', seconds: next.returnNotice.remaining});
      next.brandSeconds = 0;
      events.push({type: 'brandOut'});
    } else if (state.returnNotice) {
      const remaining = state.returnNotice.remaining - Math.max(0, dt);
      if (remaining > 1e-8) next.returnNotice = {...state.returnNotice, remaining};
      else {
        next.returnNotice = null;
        requests.push({type:'brandRecovery', place});
      }
    }
    next.brandKnockdown = true;
    next.lightingLamp = null;
    next.lightingSeconds = 0;
    return {state: next, complete: false, events, requests};
  }
  if (state.brandKnockdown) {
    next.returnNotice = null;
    next.brandSeconds = rule.burnSeconds;
    next.brandsUsed++;
    events.push({type: 'brandCatch'});
  }
  next.brandKnockdown = false;

  if (here && carried && next.brandSeconds > 0) {
    next.brandSeconds = view.brandAshed || ash?.brandAshed ? 0 : Math.max(0, next.brandSeconds - dt);
    if (next.brandSeconds === 0) events.push({type: 'brandOut'});
  }
  const brandInHand = !belt || view.heldTool === 'burning-brand';
  const litSources = view.brandWarmth?.sources ?? [step.hearth, ...lamps.filter(lamp => next.lamps[lamp.id])];
  const relightRadius = view.brandWarmth?.reach ?? rule.relightRadius;
  const source = here && litSources.find(place => canUseFrom(here, place, relightRadius, view.walkingGrid));
  if (source && (brandInHand || !carried)) {
    if (next.brandSeconds === 0) {
      next.brandsUsed++;
      events.push({type: 'brandCatch', id: source.id});
    }
    next.brandSeconds = rule.burnSeconds;
  }

  const lampInReach = here && next.brandSeconds > 0 && lamps.find(candidate =>
    !next.lamps[candidate.id] && canUseFrom(here, candidate, rule.lampRadius, view.walkingGrid));
  if (belt) next.brandWorkInReach = carried && !!(source || lampInReach);
  const lamp = brandInHand && lampInReach;
  next.lightingLamp = lamp ? lamp.id : null;
  next.lightingSeconds = lamp
    ? (state.lightingLamp === lamp.id ? state.lightingSeconds ?? 0 : 0) + dt : 0;
  if (lamp && next.lightingSeconds + 1e-9 >= rule.lampSeconds) {
    next.lamps[lamp.id] = true;
    next.lastLamp = lamp.id;
    next.lightingLamp = null;
    next.lightingSeconds = 0;
    events.push({type: 'lit', id: lamp.id});
  }
  const unlit = lamps.filter(candidate => !next.lamps[candidate.id]);
  if (step.townEnding && lamps.length > 0 && unlit.length === 0) {
    return {state: {...next, townEnding: true, endingElapsed: 0}, complete: false,
      events: [...events, {type: 'townWoke'}],
      requests: [...requests, {type: 'say', lineId: 'brand.awake'}]};
  }
  const nearest = places => places.reduce((best, place) =>
    distance(here, spot(place)) < distance(here, spot(best)) ? place : best, null);
  const marker = next.brandSeconds > 0 ? nearest(unlit)
    : nearest(litSources);
  if (marker) requests.push({type: 'marker', place: marker});
  return {state: next, complete: lamps.length > 0 && unlit.length === 0, events, requests};
}

function stepBrandEnding(state, dt) {
  const elapsed = Math.min(BRAND_RULE.endingSeconds, (state.endingElapsed ?? 0) + dt);
  // The ending has no place to walk to: the last lamp's ring goes with the walk.
  const events = [], requests = [{type: 'marker', place: null}];
  const theft = !state.theftStarted && elapsed >= BRAND_RULE.theftAtSeconds;
  if (theft) {
    events.push({type: 'brandTheft'});
    requests.push({type: 'say', lineId: 'brand.thief'});
  }
  const complete = elapsed >= BRAND_RULE.endingSeconds;
  if (complete) events.push({type: 'brandArrived', brandsUsed: state.brandsUsed,
    pay: brandPay(state.brandsUsed), sentence: brandSentence(state.brandsUsed)});
  return {state: {...state, endingElapsed: elapsed, theftStarted: state.theftStarted || theft},
    complete, events, requests};
}
