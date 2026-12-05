import {controlKey} from '../../control-text.js';
import {captionSeconds} from '../../story/caption-queue.js';
import {canUseFrom} from './steps/reach.js';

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
  throwRange: 8,
  throwSeconds: 5,
  throwWarningSeconds: 1,
  ashRadius: 2,
  ashDrawingRadius: 0.25,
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
  wallRadius: 2,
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
  tools: 'Cinder: Burn him back with the flamer. Up close, the same click swings the brand.',
});

const spot = value => value?.position ?? value;
const distance = (a, b) => a && b
  ? Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z) : Infinity;

// Defence loans use the same burn time as a brand taken from the hearth.
export function defenceBrandSeconds(threadDefence, seconds) {
  if (!threadDefence?.weapons.includes('brand')) return null;
  return Math.max(0, (threadDefence.brandBurnsUntil ?? Infinity) - seconds);
}

// Night 1 can swing the held brand in open air. Hit range is checked separately.
export function brandSwingReady(state, heldItem) {
  const world = state.arena?.mode === 'world-job' && state.arena.worldJob;
  const job = world?.job, fighter = state.onFoot && state.fighter;
  if (state.status !== 'racing' || state.paused || !fighter || fighter.knockedDown) return false;
  if (world?.night1) return heldItem === 'burning-brand' && !(fighter.bailTumbleSeconds > 0);
  return ((job?.steps[job.stepIndex]?.brand === true && job.stepState?.brandSeconds > 0) ||
      world?.threadDefence?.weapons.includes('brand') === true) &&
    world.actors.some(actor => actor.brandAsh && distance(actor, fighter) <= BRAND_RULE.swingRadius);
}

// Decisions for the existing job raiders. The arena supplies their positions
// and moves them with its normal foot mover; this rule never moves a fighter.
export function stepBrandAsh(step, state, view, dt = 0) {
  const lamps = step.places ?? [], entries = step.ashEntries ?? [];
  const here = view.onFoot ? view.fighter?.position : view.player?.position;
  const next = {...state, seen: [...(state.seen ?? [])], men: {...state.men}};
  const requests = [], events = [], smotheredLamps = [];
  let brandAshed = false;
  if (step.kind !== 'night-1-lamp' && !next.toolsExplained && view.onFoot && (view.ashMen ?? []).some(actor =>
      distance(spot(actor), here) <= BRAND_RULE.toolsWarningMetres)) {
    next.toolsExplained = true;
    requests.push({type: 'say', lineId: 'brand.tools'});
  }
  const nearest = (places, from) => places.reduce((best, place) =>
    distance(spot(place), from) < distance(spot(best), from) ? place : best, null);
  for (const lamp of lamps) if (view.lamps?.[lamp.id] && !next.seen.includes(lamp.id)) next.seen.push(lamp.id);
  let wave = state.wave ?? 0;
  while (wave < BRAND_RULE.ashWaves.length && next.seen.length > wave && entries.length && here) {
    const usedEntries = [];
    for (let index = 0; index < BRAND_RULE.ashWaves[wave]; index++) {
      const available = entries.filter(entry => usedEntries.every(used =>
        distance(spot(entry), spot(used)) >= BRAND_RULE.ashEntrySpacingMetres) &&
        (view.ashMen ?? []).every(actor => distance(spot(entry), spot(actor)) >= BRAND_RULE.ashSeparationMetres) &&
        requests.filter(request => request.type === 'spawnBrandAsh').every(request =>
          distance(spot(entry), spot(request.from)) >= BRAND_RULE.ashSeparationMetres));
      const from = available.reduce((best, entry) => !best ||
        distance(spot(entry), here) > distance(spot(best), here) ? entry : best, null);
      if (!from) throw new Error('The town needs separate clear wall entries for its Ash Men.');
      usedEntries.push(from);
      const id = `town-ash-${wave}-${index}`;
      // Exactly one lamp smotherer; the other two throw ash at the player.
      next.men[id] = {role: wave === 0 ? 'smother' : 'throw', throwWait: 0};
      requests.push({type: 'spawnBrandAsh', id, from});
    }
    events.push({type: 'ashOverWall', lineId: wave === 0 ? 'brand.wallFirst' : 'brand.wallSecond'});
    wave++;
  }
  next.wave = wave;
  // A thrower's ash is for the brand. While the brand is out he has nothing to throw at, so he goes for a lit lamp as
  // the smotherer does, and comes back for the player when the brand burns again (Claude's hand play, 17 November 2026:
  // with the brand out the two throwers stood face to face with the player and did nothing).
  const brandOut = view.brandSeconds <= 0;
  const soughtLamps = new Set();
  // A lamp's warning is said once while any man is at it, however many of them come (two throwers arriving together
  // made Auntie say it twice), and again when a man comes to it after every man had left it or after it had gone dark
  // and been relit (both found by the review of slice 13). The list of lamps with a man at them is the whole memory.
  const warnedBefore = new Set(state.lampsWarned ?? []), atLamps = new Set();
  for (const actor of view.ashMen ?? []) {
    if (!next.men[actor.id]) continue;
    const man = next.men[actor.id] = {...next.men[actor.id]};
    if (man.gone) continue;
    const at = spot(actor), playerGap = distance(at, here);
    // The flamer's reach is measured over the ground, as its cone is (the arena checks the difference in height on its own).
    const flatGap = at && here ? Math.hypot(at.x - here.x, at.z - here.z) : Infinity;
    const hit = view.onFoot && ((view.brandSwing && view.brandSeconds > 0 && playerGap <= BRAND_RULE.swingRadius) ||
      ((view.handFlamerHits ?? []).includes(actor.id) && flatGap <= BRAND_RULE.handFlamerRadius));
    if (hit && !man.fleeing) {
      man.fleeing = true;
      man.wall = nearest(entries, at);
      man.ash = null;
      events.push({type: 'ashFled', id: actor.id});
    }
    if (man.fleeing) {
      if (distance(at, spot(man.wall)) <= BRAND_RULE.wallRadius) {
        man.gone = true;
        requests.push({type: 'removeBrandAsh', id: actor.id});
      } else requests.push({type: 'moveBrandAsh', id: actor.id, place: man.wall});
      continue;
    }
    if (man.role === 'smother' || (brandOut && !man.ash)) {
      // Each man takes the nearest lit lamp no other man is already going for, when there is one.
      const litLamps = lamps.filter(candidate => view.lamps?.[candidate.id]);
      const lamp = nearest(litLamps.some(candidate => !soughtLamps.has(candidate.id))
        ? litLamps.filter(candidate => !soughtLamps.has(candidate.id)) : litLamps, at);
      if (lamp) soughtLamps.add(lamp.id);
      if (lamp && man.lamp !== lamp.id) {
        man.smotherSeconds = 0;
      }
      if (lamp && distance(at, spot(lamp)) <= BRAND_RULE.lampWarningMetres) {
        if (!warnedBefore.has(lamp.id) && !atLamps.has(lamp.id)) events.push({type: 'lampThreatened', id: lamp.id});
        atLamps.add(lamp.id);
      }
      man.lamp = lamp?.id ?? null;
      man.smotherSeconds = lamp && distance(at, spot(lamp)) <= BRAND_RULE.smotherRadius
        ? (man.smotherSeconds ?? 0) + dt : 0;
      if (lamp) requests.push({type: 'moveBrandAsh', id: actor.id, place: lamp});
      // No lamp is alight: a thrower keeps by the player until there is a brand or a lamp again.
      else if (man.role === 'throw' && playerGap > BRAND_RULE.throwRange && here)
        requests.push({type: 'moveBrandAsh', id: actor.id, place: {position: here}});
      if (man.smotherSeconds >= BRAND_RULE.smotherSeconds) {
        smotheredLamps.push(lamp.id);
        man.smotherSeconds = 0;
      }
    } else {
      // Back to the brand: whatever he had begun at a lamp is dropped.
      if (man.role === 'throw' && man.lamp) { man.lamp = null; man.smotherSeconds = 0; }
      man.throwWait = Math.max(0, man.throwWait - dt);
      if (man.ash) {
        man.ash = {...man.ash, remaining: man.ash.remaining - dt};
        if (man.ash.remaining <= 0) {
          if (view.onFoot && distance(here, man.ash.position) <= BRAND_RULE.ashRadius) brandAshed = true;
          man.ash = null;
        }
      }
      if (!man.ash && man.throwWait === 0 && view.onFoot && playerGap <= BRAND_RULE.throwRange) {
        man.ash = {position: {...here}, remaining: BRAND_RULE.throwWarningSeconds};
        man.throwWait = BRAND_RULE.throwSeconds;
        events.push({type: 'ashThrow', id: actor.id, position: {...here}});
      }
      if (playerGap > BRAND_RULE.throwRange && here) requests.push({type: 'moveBrandAsh', id: actor.id, place: {position: here}});
    }
  }
  next.lampsWarned = [...atLamps];
  return {state: next, requests, events, smotheredLamps, brandAshed};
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
  const belt = view.heldTool !== undefined;
  if (belt) next.brandWorkInReach = false;
  const lamps = step.places ?? [];
  const ash = step.ashEntries?.length ? stepBrandAsh(step, state.brandAsh ?? {},
    {...view, lamps: next.lamps, brandSeconds: next.brandSeconds}, dt) : null;
  if (ash) {
    next.brandAsh = ash.state;
    events.push(...ash.events);
    requests.push(...ash.requests);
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
  if (view.onFoot && view.fighter?.knockedDown) {
    const last = lamps.find(lamp => lamp.id === state.lastLamp);
    const place = view.difficulty === 'easy' && last ? last : step.hearth;
    if (!state.brandKnockdown) {
      const text = place === step.hearth ? 'Down. Returning to the hearth.' : 'Down. Returning to the lamp.';
      next.returnNotice = {text, remaining:captionSeconds(text)};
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
