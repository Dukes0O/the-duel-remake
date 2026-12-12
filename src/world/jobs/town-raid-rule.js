import {makeRng} from '../../rng.js';
import {FEUD_WORDS} from '../../story/ledger.js';
import {captionSeconds} from '../../story/caption-queue.js';
import {BRAND_RULE, stepBrand} from './brand-rule.js';
import {createFootFight, FOOT_FIGHT_RULE, footFightGap, stepFootFight, warmFootFighter} from './foot-fight-rule.js';
import {canUseFrom} from './steps/reach.js';

export const TOWN_RAID = Object.freeze({
  seconds: 240, warningSeconds: 20, quietSeconds: 4, wallToll: 2, fighters: [4, 6, 8, 10],
  entrySpacing: 34, lastArrival: 136, lightRange: 34, exitReach: 2.5, retreatSeconds: 9,
  // NIGHT-5-LAST-NIGHT-MENDS: a man who has stood in one place this long with nothing thrown, struck or worked (a body between him
  // and his lamp, a lamp he cannot reach) first comes in for the player and, if he stands off again, rides away.
  standoffSeconds: 20, chargeSeconds: 14, standoffRadius: 2.5,
});

export const TOWN_RAID_LINES = Object.freeze({
  dusk: {speaker: 'Cinder', text: "They'll come tonight, because they always come the night before a hard cold. How many lamps do you want lit?"},
  scout: {speaker: 'Cinder', text: 'They went straight for our weakest lamp, so somebody must have counted our lamps. Nobody kept a proper watch on our fence the night the Walkers came, did they?'},
  dace: {speaker: 'Auntie Solder', text: "That's the salt boy up there, the one you sent away. He's pointing at something. He's pointing at my pump."},
  paths: {speaker: 'Cinder', text: "They're coming in by the footpaths, and only the salt people knew those paths. You'll remember which salt people you turned away from the gate."},
  walkers: {speaker: 'Rell', text: "We'll look after that lamp. You mind the rest."},
  offer: {speaker: 'Clinker', text: "There's no need for all this. You pay, don't you? Throw two embers over the wall, and we'll all go home to bed."},
  families: {speaker: 'Auntie Solder', text: "Every lamp was dark at dawn, and two families decided that our fire won't hold. They walked out by the East Road."},
  tower: {speaker: 'Auntie Solder', text: 'Nobody was keeping watch in the tower, so the Ash Men burned it down.'},
});

export function townRaidSize(feud, earlyRaid = false) {
  return (TOWN_RAID.fighters[FEUD_WORDS.indexOf(feud)] ?? TOWN_RAID.fighters[0]) + (earlyRaid ? 2 : 0);
}

const at = place => place?.position ?? place;
const say = (line, position, cue = 'story.talk.line') => ({type: 'raidLine', ...line, position: at(position), cue});
const called = (key, position) => ({...say(TOWN_RAID_LINES[key], position), id: key});
const requestMove = (id, place) => ({type: 'moveBrandAsh', id, place});
const theNearest = (point, places) => places.reduce((best, place) =>
  footFightGap(point, at(place)) < footFightGap(point, at(best)) ? place : best, null);
const litLamps = (step, state) => step.places.filter(lamp => state.lamps[lamp.id]);
const hearthLit = state => state.hearthSmothered !== true;
const lastAid = {
  'boy-pump': {speaker: "Clinker's boy", text: 'You asked me questions at the gate, and nobody at home ever asks me anything. So I fetched a brand and lit the pump lamp again.'},
  'boy-gate': {speaker: 'Auntie Solder', text: "The boy's opened the west gate from the inside."},
  'dace-lamp': {speaker: 'Dace', text: "I've got a brand, so I'll light this lamp again."},
  'last-favour': {speaker: 'Rell', text: 'We came in through the west side, behind the raiders. That pays what we owe you.'},
  'families-fence': {speaker: 'Auntie Solder', text: 'That raider has just met six people with pans and poles. Look at him go!'},
};
const aided = (id, place, cue) => ({...say(lastAid[id], place, cue), id});

export function townRaidDawnClock(step, state) {
  const quiet = state.emptyTown;
  if (!quiet) return {value: Math.max(0, step.seconds - state.elapsed), max: step.seconds};
  return {value: Math.max(0, quiet.at + TOWN_RAID.quietSeconds - state.elapsed),
    max: TOWN_RAID.quietSeconds / Math.max(Number.EPSILON, (step.seconds - quiet.at) / step.seconds)};
}

export function createTownRaidState(step) {
  return {phase: step.skipDusk ? 'gathering' : 'dusk', phaseSeconds: 0, elapsed: 0,
    lamps: {...step.initialLamps}, embers: step.embers, embersTaken: 0, embersPaid: 0,
    announced: false, brandSeconds: BRAND_RULE.burnSeconds, brandsUsed: 1, arrived: 0,
    warningSaid: false, walkersRelit: false, nextLampWatch: 0, watchLamp: null,
    roster: {}, brandAsh: createFootFight([]), ...(step.lastNight && {
      hearthAsh: 0, hearthSmothered: !step.lastNight.hearthLit, boyActed: false, runnerActed: false,
      fireWatchActed: false, favourUsed: step.lastNight.favourUsed, familySpoke: false,
    })};
}

function arrive(step, next, events, requests) {
  const towerHeld = step.towerDefence && step.tower && next.lamps[step.tower.lamp];
  const entries = (litLamps(step, next).length ? step.entries : step.darkEntries)
    .filter(entry => !towerHeld || entry.side !== step.tower.side);
  const interval = Math.min(TOWN_RAID.entrySpacing, TOWN_RAID.lastArrival / Math.max(1, step.count - 1));
  const rng = makeRng(step.seed + next.arrived + 1);
  const index = next.arrived++;
  const west = (step.memory.paths || step.westGate) && index % 3 === 1 && (!towerHeld || step.tower.side !== 'west');
  const entry = west ? step.westEntries[index % step.westEntries.length]
    : entries[(index + rng.int(0, entries.length - 1)) % entries.length];
  const kind = index % 4 === 3 ? 'ash-smotherer' : 'ash-thrower';
  const id = 'town-raid-ash-' + (index + 1);
  next.roster[id] = {phase: 'in', side: west ? 'west' : entry.side, escape: entry.escape, kind,
    ...(step.memory.scout && index === 0 && {seeksWeakest: true})};
  Object.assign(next.brandAsh.men, createFootFight([{id, kind}]).men);
  requests.push({type: 'spawnBrandAsh', id, kind, from: entry});
  if (step.lastNight && next.favourUsed && entry.side === 'west') next.roster[id].phase = 'turned';
  if (index === 0 || west && !next.pathsSaid) {
    events.push({type: 'raidArrival', id, position: at(entry), cue: 'story.raid.over-wall'});
    if (index === 0 && step.memory.scout && litLamps(step, next).length)
      events.push(called('scout', entry));
    if (west) {
      next.pathsSaid = true;
      events.push(called('paths', entry));
    }
  }
  return interval;
}

function startNight(step, next, events, requests) {
  next.phase = 'gathering';
  next.phaseSeconds = 0;
  requests.push({type: 'marker', draw: false});
  if (step.tower) {
    const lamp = step.places.find(place => place.id === step.tower.lamp);
    requests.push({type: 'raidStandAt', place: lamp});
    events.push({type: 'raidTower', id: step.tower.id, side: step.tower.side,
      position: at(lamp), cue: 'night.whistle'});
  }
  if (step.memory.dace) events.push(called('dace', step.wall));
  if (step.westGate) {
    events.push(aided('boy-gate', step.westGate, 'world.tintown.gate'));
    next.boyActed = true;
    requests.push({type: 'lastStoryMove', id: 'clinkers-boy', place: step.westGate});
  }
  events.push({type: 'raidNight', id: 'night', position: at(step.hearth), cue: 'story.raid.bell'});
}

function returnCarriedEmber(step, next, id, man, events) {
  if (man.phase !== 'carrying') return;
  next.embers++;
  events.push({type: 'storeEmberReturned', id, position: at(step.store), cue: 'world.ember.scoop'});
}

function startClosing(step, next, outcome, events) {
  for (const [id, man] of Object.entries(next.roster)) {
    if (man.phase !== 'carrying') continue;
    returnCarriedEmber(step, next, id, man, events);
    man.phase = 'retreating';
  }
  const snapshot = outcome === 'dawn' ? next.emptyTown : null;
  const lampsStillLit = snapshot?.lamps ?? litLamps(step, next).map(lamp => lamp.id);
  const embersLeft = snapshot?.embers ?? next.embers;
  const families = lampsStillLit.length === 0;
  const towerBurned = outcome !== 'paid' && step.tower &&
    (step.lastNight ? !next.lamps[step.tower.lamp] : !step.tower.keeper) ? step.tower.id : null;
  const embersAfterBank = Math.max(0, embersLeft - (step.lastNight ? 0 : step.bankCost));
  const namedCount = ['no', 'one', 'two', 'three', 'four', 'five'];
  const count = n => namedCount[n] ?? n;
  const lines = [
    say({speaker: 'Auntie Solder', text: `We have ${count(lampsStillLit.length)} ${lampsStillLit.length === 1 ? 'lamp' : 'lamps'} still lit and ${count(embersAfterBank)} ${embersAfterBank === 1 ? 'ember' : 'embers'} in the store, and nobody has stolen the soup. I'll call that a win. I've called worse nights than this a win.`}, step.hearth),
    ...(families ? [called('families', step.hearth)] : []),
    ...(towerBurned ? [called('tower', step.hearth)] : []),
  ];
  if (outcome === 'broken') events.push({type: 'raidBroken', id: 'broken', position: at(step.gate), cue: 'world.town.wake'});
  next.result = {outcome, night: step.night, embersTaken: next.embersTaken, embersPaid: next.embersPaid, embersLeft,
    embersAfterBank, lampsStillLit, towerBurned, ...(step.lastNight && {hearthSmothered: !hearthLit(next)}), familiesLeft: families ? 2 : 0,
    marks: [...(outcome === 'paid' ? ['paid-over-wall'] : ['ash-raid']), ...(families ? ['families-left'] : [])]};
  next.phase = 'closing';
  next.phaseSeconds = 0;
  next.closeLines = lines;
  next.closeWait = 1;
}

function chooseTarget(step, next, man, actor, fighter) {
  if (man.charging && fighter?.position) return fighter.position;
  const lamps = litLamps(step, next);
  if (step.lastNight && hearthLit(next) && (!lamps.length || man.kind === 'ash-smotherer')) return step.hearth;
  if (lamps.length) {
    if (man.kind === 'ash-smotherer') return fighter?.position;
    if (man.seeksWeakest) return step.weakestOrder.map(id => lamps.find(lamp => lamp.id === id)).find(Boolean);
    return theNearest(actor.position, lamps);
  }
  return next.embers > 0 ? step.store : fighter?.position;
}

function runFighters(step, next, view, dt, events, requests) {
  const boys = view.ashMen.filter(actor => next.roster[actor.id]);
  const orders = {}, throwTargets = {};
  for (const actor of boys) {
    const man = next.roster[actor.id];
    if (man.phase !== 'in') continue;
    const target = chooseTarget(step, next, man, actor, view.fighter);
    if (!target) continue;
    orders[actor.id] = target;
    if (next.lamps[target.id] || step.lastNight && target.id === step.hearth.id) throwTargets[actor.id] = target;
  }
  const fight = stepFootFight(next.brandAsh, {...view, ashMen: boys, brandSeconds: next.brandSeconds,
    throwTargets}, orders, dt);
  next.brandAsh = fight.state;
  requests.push(...fight.requests);
  for (const event of fight.events) {
    if (event.type === 'footEnemyDown') {
      const man = next.roster[event.id];
      if (man.phase === 'gone' || man.phase === 'driven') continue;
      returnCarriedEmber(step, next, event.id, man, events);
      man.phase = 'turned';
      events.push({...event, type: 'footEnemyHit', cue: 'night.lamp.strike'});
    } else if (event.type === 'footSackLanded' && event.targetId) {
      if (step.lastNight && event.targetId === step.hearth.id && hearthLit(next)) {
        next.hearthAsh++;
        if (next.hearthAsh >= (step.lastNight.hearthLow ? 1 : 2)) {
          next.hearthSmothered = true;
          events.push({type: 'hearthSmothered', id: step.hearth.id, position: at(step.hearth), cue: 'night.lamp.gutter'});
        }
      }
      if (next.lamps[event.targetId]) {
        next.lamps[event.targetId] = false;
        events.push({type: 'lampSmothered', id: event.targetId, actorId: event.id,
          position: event.position, cue: 'night.lamp.gutter'});
        if (step.memory.walkers && !next.walkersRelit && !next.watchLamp) {
          next.watchLamp = event.targetId;
          next.nextLampWatch = next.elapsed + 6;
        }
      }
      events.push(event);
    } else events.push(event);
  }

  for (const actor of boys) {
    const man = next.roster[actor.id];
    if (man.phase === 'in') watchStandoff(next, man, actor, fight, events, dt);
    if (step.lastNight && hearthLit(next) && man.phase === 'in' && man.kind === 'ash-smotherer') {
      if (canUseFrom(actor.position, step.hearth, 2, view.walkingGrid)) {
        next.hearthWork = (next.hearthWork ?? 0) + dt;
        if (next.hearthWork >= (step.lastNight.hearthLow ? 2 : 4)) {
          next.hearthSmothered = true;
          events.push({type: 'hearthSmothered', id: step.hearth.id, position: at(step.hearth), cue: 'night.lamp.gutter'});
        }
      }
    }
    if (man.phase === 'in' && step.lastNight?.familyFence?.length === 6 &&
        step.lastNight.familyFence.every(place => footFightGap(actor.position, place) <= 10.5)) {
      man.phase = 'turned';
      if (!next.familySpoke) {
        next.familySpoke = true;
        events.push(aided('families-fence', actor, 'world.ash.throw'));
      }
    }
    if (man.phase === 'in' && next.embers > 0 && !litLamps(step, next).length &&
        !next.brandAsh.men[actor.id]?.ash && canUseFrom(actor.position, step.store, step.store.radius, view.walkingGrid)) {
      next.embers--;
      man.phase = 'carrying';
      events.push({type: 'storeRobbed', id: actor.id, position: at(step.store), cue: 'story.store.robbed'});
    }
    if (man.phase === 'turned' || man.phase === 'gate') {
      const target = man.phase === 'turned' ? step.gate : step.gateOutside;
      if (footFightGap(actor.position, at(target)) <= TOWN_RAID.exitReach) {
        if (man.phase === 'gate') {
          man.phase = 'driven';
          requests.push({type: 'removeBrandAsh', id: actor.id});
        } else man.phase = 'gate';
      }
      if (man.phase !== 'driven') requests.push(requestMove(actor.id, man.phase === 'gate' ? step.gateOutside : step.gate));
    } else if (man.phase === 'carrying') {
      if (footFightGap(actor.position, at(man.escape)) <= TOWN_RAID.exitReach) {
        man.phase = 'gone';
        next.embersTaken++;
        requests.push({type: 'removeBrandAsh', id: actor.id});
      } else requests.push(requestMove(actor.id, man.escape));
    }
  }
  return fight;
}

// A man who throws, winds up a blow or is mid-throw is fighting. One who has not moved from his place for standoffSeconds is
// standing off: he comes in for the player, and if that stalls too he turns for the gate like a man driven out.
function watchStandoff(next, man, actor, fight, events, dt) {
  const fighting = fight.state.men[actor.id]?.ash || fight.state.men[actor.id]?.strike !== null ||
    fight.events.some(event => event.id === actor.id && (event.type === 'ashThrow' || event.type === 'footStrikeWindup'));
  const here = {x: actor.position.x, z: actor.position.z};
  if (fighting || !man.anchor || footFightGap(here, man.anchor) > TOWN_RAID.standoffRadius) {
    man.anchor = here;
    man.standSeconds = 0;
    return;
  }
  man.standSeconds += dt;
  if (man.standSeconds + 1e-9 < (man.charging ? TOWN_RAID.chargeSeconds : TOWN_RAID.standoffSeconds)) return;
  man.anchor = here;
  man.standSeconds = 0;
  if (!man.charging) man.charging = true;
  else {
    man.phase = 'turned';
    events.push({type: 'raidStandoffEnds', id: actor.id, position: here});
  }
}

function walkOff(step, next, view, requests) {
  for (const actor of view.ashMen) {
    const man = next.roster[actor.id];
    if (!man) continue;
    if (footFightGap(actor.position, at(man.escape)) <= TOWN_RAID.exitReach)
      requests.push({type: 'removeBrandAsh', id: actor.id});
    else requests.push(requestMove(actor.id, man.escape ?? step.gate));
  }
}

function stepFight(step, next, view, dt, events, requests) {
  next.elapsed += dt;
  const due = (step.memory.watch ? TOWN_RAID.warningSeconds : 0) + (next.nextArrival ?? 0);
  if (next.arrived < step.count && next.elapsed + 1e-9 >= due) {
    const interval = arrive(step, next, events, requests);
    next.nextArrival = (next.nextArrival ?? 0) + interval;
  }
  if (next.watchLamp && next.elapsed + 1e-9 >= next.nextLampWatch) {
    const lamp = step.places.find(place => place.id === next.watchLamp);
    if (!next.lamps[lamp.id]) {
      next.lamps[lamp.id] = true;
      next.walkersRelit = true;
      events.push({type: 'lit', id: lamp.id, position: lamp.position}, called('walkers', lamp));
    }
    next.watchLamp = null;
  }
  const fight = runFighters(step, next, view, dt, events, requests);
  if (step.lastNight) runLastAid(step, next, view, events, requests);
  if (!next.emptyTown && next.arrived === step.count &&
      Object.values(next.roster).every(man => man.phase === 'driven' || man.phase === 'gone')) {
    next.emptyTown = {at: next.elapsed, lamps: litLamps(step, next).map(lamp => lamp.id), embers: next.embers};
  }
  const sources = [...(hearthLit(next) ? [step.hearth] : []), ...litLamps(step, next)];
  const brand = stepBrand({...step, ashEntries: []}, next,
    {...view, brandWarmth: {sources, reach: FOOT_FIGHT_RULE.warmth.reach}, brandAshed: fight.brandAshed}, dt);
  Object.assign(next, brand.state);
  events.push(...brand.events);
  requests.push(...brand.requests.filter(request => request.type !== 'marker'));
  if (view.brandSwing && view.fighter?.position)
    events.push({type: 'brandSwing', position: view.fighter.position, cue: 'world.brand.swing'});
  const health = warmFootFighter(view.fighter, fight.health, sources, view.walkingGrid, dt);
  if (health !== view.fighter?.health && Number.isFinite(health))
    requests.push({type: 'footFightHealth', health, knockout: health === 0});
  const driven = Object.values(next.roster).filter(man => man.phase === 'driven').length;
  if (driven * 2 >= step.count) startClosing(step, next, 'broken', events);
  else if (next.elapsed + 1e-9 >= (next.emptyTown ? next.emptyTown.at + TOWN_RAID.quietSeconds : step.seconds))
    startClosing(step, next, 'dawn', events);
}

function runLastAid(step, next, view, events, requests) {
  const {boyAtMidnight, runner, walkers, favour} = step.lastNight;
  const putBack = (lamp, id) => {
    next.lamps[lamp.id] = true;
    events.push({type: 'lit', id: lamp.id, position: lamp.position, cue: 'world.brand.catch'}, aided(id, lamp));
  };
  const putOut = events.filter(event => event.type === 'lampSmothered');
  if (boyAtMidnight === 'relight-pump' && !next.boyActed && putOut.some(event => event.id === 'pump')) {
    const pump = step.places.find(lamp => lamp.id === 'pump');
    putBack(pump, 'boy-pump');
    requests.push({type: 'lastStoryMove', id: 'clinkers-boy', place: pump});
    next.boyActed = true;
  }
  const lamp = step.places.find(lamp => !next.lamps[lamp.id] && putOut.some(event => event.id === lamp.id));
  if (lamp && runner && !next.runnerActed) {
    putBack(lamp, 'dace-lamp');
    requests.push({type: 'lastStoryMove', id: 'dace', place: lamp});
    next.runnerActed = true;
  } else if (lamp && walkers && !next.fireWatchActed) {
    next.lamps[lamp.id] = true;
    events.push({type: 'lit', id: lamp.id, position: lamp.position, cue: 'world.brand.catch'}, called('walkers', lamp));
    requests.push({type: 'lastStoryMove', id: 'rell', place: lamp});
    next.fireWatchActed = true;
  }
  if (favour && !next.favourUsed && view.controls?.whistle) {
    next.favourUsed = true;
    for (const [id, man] of Object.entries(next.roster)) if (man.side === 'west' && man.phase === 'in') {
      man.phase = 'turned';
      requests.push(requestMove(id, step.gate));
    }
    requests.push({type: 'lastWalkersArrive', place: step.westEntries[0]});
    events.push({type: 'lastFavourCalled', id: 'last-favour', position: at(step.westEntries[0]), cue: 'night.whistle'},
      aided('last-favour', step.westEntries[0]));
  }
}

function scheduleSpeech(next, events, dt) {
  next.speechWait = Math.max(0, (next.speechWait ?? 0) - dt);
  const lines = [...(next.speech ?? []), ...events.filter(event => event.type === 'raidLine')];
  if (next.speechWait <= 1e-9 && lines.length) {
    const line = lines.shift();
    next.speechWait = captionSeconds(line.speaker + ': ' + line.text) + .1;
    events.push({...line, type: 'raidSpeech'});
  }
  next.speech = lines;
}

export function stepTownRaid(step, state, view, dt = 0) {
  const next = state.phase ? {...state, lamps: {...state.lamps},
    roster: Object.fromEntries(Object.entries(state.roster).map(([id, man]) => [id, {...man}])),
    brandAsh: {...state.brandAsh, men: {...state.brandAsh.men}}} : createTownRaidState(step);
  const live = {...view, ashMen: view.ashMen ?? []};
  const events = [], requests = [];
  if (!state.phase && step.skipDusk) startNight(step, next, events, requests);
  const fighter = view.onFoot && !view.fighter?.knockedDown ? view.fighter?.position : null;
  const use = view.interact && !next.useHeld;
  next.useHeld = view.interact === true;
  next.phaseSeconds += dt;

  if (next.phase === 'dusk') {
    if (!next.announced) {
      next.announced = true;
      if (!step.skipAnnouncement) events.push(called('dusk', step.hearth));
    }
    const lamp = step.places.find(place => canUseFrom(fighter, place, BRAND_RULE.lampRadius, view.walkingGrid));
    if (use && lamp) {
      next.lamps[lamp.id] = !next.lamps[lamp.id];
      events.push({type: next.lamps[lamp.id] ? 'lit' : 'lampSwitchedOff', id: lamp.id, position: lamp.position,
        ...(next.lamps[lamp.id] ? {} : {cue: 'world.brand.out'})});
    } else if (use && canUseFrom(fighter, step.hearth, 4, view.walkingGrid)) {
      if (step.memory.offer) {
        next.phase = 'offer';
        next.phaseSeconds = 0;
        requests.push({type: 'marker', place: step.decline});
        events.push(called('offer', step.wall));
      } else startNight(step, next, events, requests);
    }
  } else if (next.phase === 'offer') {
    if (use && next.embers >= TOWN_RAID.wallToll && canUseFrom(fighter, step.hearth, 4, view.walkingGrid)) {
      next.embersPaid = TOWN_RAID.wallToll;
      next.embers -= next.embersPaid;
      events.push({type: 'wallTollPaid', id: 'paid-over-wall', position: at(step.wall), cue: 'story.toll.paid'});
      startClosing(step, next, 'paid', events);
    } else if (use && (next.embers < TOWN_RAID.wallToll || canUseFrom(fighter, step.decline, 4, view.walkingGrid))) {
      startNight(step, next, events, requests);
    }
  } else if (next.phase === 'gathering') {
    if (step.memory.watch && !next.warningSaid) {
      next.warningSaid = true;
      events.push({type: 'raidWhistle', id: 'watch', position: at(step.whistle), cue: 'night.whistle'});
    }
    next.phase = 'fight';
    stepFight(step, next, live, dt, events, requests);
  } else if (next.phase === 'fight') {
    stepFight(step, next, live, dt, events, requests);
  } else {
    walkOff(step, next, live, requests);
    next.closeWait -= dt;
    if (next.closeWait <= 0 && next.closeLines.length) {
      const [line, ...remaining] = next.closeLines;
      next.closeLines = remaining;
      next.closeWait = captionSeconds(line.text);
      events.push(line);
    }
  }
  scheduleSpeech(next, events, dt);
  const complete = next.phase === 'closing' && !next.closeLines.length && next.closeWait <= 0 &&
    next.phaseSeconds >= TOWN_RAID.retreatSeconds && !next.speech.length && next.speechWait <= 1e-9;
  if (complete) events.push({type: 'townRaidResult', result: next.result});
  return {state: next, complete, events, requests};
}

export function townRaidEffects(result) {
  const spent = result.embersTaken + result.embersPaid;
  return [...(spent ? [{type: 'stock', stock: 'embers', by: -spent}] : []),
    ...result.marks.map(id => ({type: 'mark', id})),
    ...result.lampsStillLit.map(lamp => ({type: 'mark', id: `ash-raid-lamp/${result.night}/${lamp}`})),
    ...(result.towerBurned ? [{type: 'mark', id: result.towerBurned + '/burned'}] : [])];
}
