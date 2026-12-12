import {applyChoice, FEUD_WORDS} from '../../story/ledger.js';
import {outingAvailable, reserveOuting} from '../open/day-rule.js';
import {stepEscort, alongPath} from './steps/escort.js';
import {mesaCanStart} from './day-3-mesa-rule.js';
import {plateBump, secondRiderStart, stepSecondRider} from './day-3-scout.js';

const DAY = 3;
const friendly = ledger => ['Friendly', 'Sworn'].includes(ledger.words.walkers);
const mark = id => ({type: 'mark', id});
const spendEmber = {type: 'stock', stock: 'embers', by: -1};
const deckFriendly = {type: 'word', person: 'deck-folk', set: 'Friendly'};
const choices = {
  'pay-toll': [spendEmber, mark('paid-ash-toll'), {type: 'feud', by: -1}],
  'fight-bridge': [mark('fought-the-bridge'), {type: 'feud', by: 1}],
  'promise-imre': [deckFriendly, mark('ships-watch'), {type: 'promise', id: 'imre-two-embers', person: 'captain-imre',
    due: 4, text: 'You promised Captain Imre two embers by the fourth night.'}],
  'give-imre': [spendEmber, mark('ships-watch-day')],
  'refuse-imre': [],
  'pay-watch': [{type: 'settle', id: 'walkers-watch'}],
  'keep-watch': [],
};

export const day3Roads = ledger => ['bridge', 'ships', ...(friendly(ledger) ? ['ford'] : []), ...(mesaCanStart(ledger) ? ['mesa'] : [])];
export const day3GaveWalkersEmber = ledger => ledger.marks.includes('gave-rell-an-ember') ||
  ledger.history.some(change => change.night === 2 && change.choiceId === 'watch' &&
    change.type === 'stock' && change.key === 'embers' && change.after < change.before);
export const day3RaidCount = ledger => Math.min(3, Math.max(1, FEUD_WORDS.indexOf(ledger.feud) + 1));
// DAY-3-SCOUT: the riders waiting at the bend before the gate when the scout got home: two at Watching, three at Raiding
// or worse, one fewer on Easy.
export const day3BendRiders = (ledger, difficulty) =>
  (FEUD_WORDS.indexOf(ledger.feud) >= 1 ? 3 : 2) - (difficulty === 'easy' ? 1 : 0);
export const day3HasWatch = (ledger, dark) => !ledger.marks.includes('imre-promise-broken') &&
  (ledger.marks.includes('ships-watch') || !dark && ledger.marks.includes('ships-watch-day'));

export function createDay3(world) {
  return {world, atStart: world, ledger: world.ledger,
    opening: {seed: world.ledger.seed, night: DAY}, route: null, dark: false, gas: 100, holes: 0,
    spent: !outingAvailable(world), completed: false};
}

export function chooseDay3(state, id) {
  if (state.completed) return state;
  if (day3Roads(state.ledger).includes(id) && !state.route && !state.spent)
    return {...state, route: id, dark: id === 'ford', world: reserveOuting(state.world)};
  if (id === 'turn-back' && state.route === 'bridge') return {...state, route: 'ships', dark: true};
  if (!Object.hasOwn(choices, id) || ['pay-toll', 'give-imre'].includes(id) && state.ledger.stocks.embers === 0) return state;
  const {ledger} = applyChoice(state.ledger, {id: 'day-3/' + id, effects: choices[id]});
  return {...state, ledger};
}

export function day3Outcome({gas, stopped = false, wrecked = false, spent = false}) {
  const delivered = stopped || spent ? 0 : Math.max(0, Math.min(100, Math.floor(gas)));
  return {gas: delivered, embers: Math.floor(delivered / 20), stopped, wrecked, spent};
}

const fordLine = (step, state, view, dt) => {
  const driver = view.carPosition, truck = view.actors?.find(actor => actor.id === step.actorId);
  if (!driver || !truck) return {state, outcome: null, speed: step.speed};
  const onLine = alongPath(step.path, driver), truckLine = alongPath(step.path, truck.position);
  const ahead = onLine.metres - truckLine.metres;
  const offset = onLine.gap;
  const atExit = onLine.metres >= step.fordLength - 3;
  const off = !atExit && offset > step.fordWidth && ahead > -4 && ahead < 45;
  // The lantern line ends at the far bank, so a car waiting there can never be 5 m ahead of a Bess stuck in the
  // last metres. She is let off there instead of draining dry (FIRST-CUT-PLAY, 8 December 2026).
  const freeAtExit = atExit && truckLine.metres >= step.fordLength - 12;
  const stuck = off || state.fordStuck && !freeAtExit && (offset > step.fordWidth || ahead < 5 || ahead > 45);
  const recover = state.fordStuck && !stuck;
  const travelled = Math.max(0, truckLine.metres - (state.fordMetres ?? 0));
  const gas = Math.max(0, state.gas - travelled * step.fordLeak - (stuck ? .55 * dt : 0));
  const track = state.fordTrack ?? step.path;
  const sample = Math.round(onLine.metres / step.fordLength * (track.length - 1));
  const record = !stuck && offset <= step.fordWidth && ahead > 4 && sample > 0 && sample < track.length - 1 &&
    Math.hypot(driver.x - step.path[sample].position.x, driver.z - step.path[sample].position.z) < 2;
  const nextTrack = record ? track.map((place, i) => i === sample ? {...place, position: {...driver}} : place) : track;
  return {state: {...state, gas, fordStuck: stuck, fordMetres: truckLine.metres, fordTrack: nextTrack},
    outcome: off && !state.fordStuck ? 'ford-wheel' : recover ? 'ford-free' : null,
    speed: stuck || ahead < 8 && !atExit || ahead > 45 ? 0 : step.speed};
};

export function stepDay3Road(step, previous, view, dt) {
  const state = {gas: 100, holes: 0, ...previous, gasLoaded: true};
  const finish = (type, gas, extra = {}) => ({state: {...state, gas}, complete: true,
    events: [{type, gas, ...extra}], requests: [{type: 'follow', path: step.path, actorId: step.actorId, speed: 0}]});
  if (view.combatWrecking) return finish('day3Wrecked', state.gas);
  if (state.gas <= 0) return finish('day3Stopped', 0);
  const ford = step.fordWidth ? fordLine(step, state, view, dt) : null;
  const actual = ford?.state ?? state;
  const truck = view.actors?.find(actor => actor.id === step.actorId);
  const bridge = step.ashOnBridge && truck ? alongPath(step.path, truck.position).metres : -1;
  const roadSeconds = (actual.roadSeconds ?? 0) + dt;
  const ashFalling = step.ashOnBridge && bridge >= step.ashOnBridge.from && bridge <= step.ashOnBridge.to &&
    (actual.burntBarricades?.length ?? 0) < step.barriers.length && roadSeconds % 9 >= 2;
  const ashCovered = ashFalling && actual.holes > 0;
  const openGap = step.ashOnBridge?.gap && roadSeconds % 9 < 2;
  const driverRoad = openGap && view.carPosition ? alongPath(step.path, view.carPosition) : null;
  const inRookGap = actual.rookGap || !!(driverRoad && driverRoad.gap < 2.5 &&
    Math.abs(driverRoad.metres - step.ashOnBridge.gapMetres) < 8);
  const roadMetres = truck ? alongPath(step.path, truck.position).metres : 0;
  const extra = [], said = [];
  let scouted = {};
  // DAY-3-SCOUT: the plate's bumps, each a unit out of her filler as she reaches it (never her last unit).
  if (step.plate && truck) {
    let gas = actual.gas, bumps = actual.plateBumps ?? 0, bumpAt = actual.plateBumpAt;
    while (bumps < step.plate.bumps.length && roadMetres >= step.plate.bumps[bumps]) {
      gas = plateBump(gas);
      bumps++;
      bumpAt = roadSeconds;
      extra.push({type: 'day3Bump', index: bumps, actorId: step.actorId});
      if (bumps === 1) said.push('day-3-plate.first');
      if (bumps === step.plate.bumps.length) said.push('day-3-plate.last');
    }
    scouted = {gas, plateBumps: bumps, ...(bumpAt != null && {plateBumpAt: bumpAt})};
  }
  // The second rider comes at her tank once the car has been far from her long enough, and only once.
  if (step.secondRider && truck && view.carPosition) {
    const carToBess = Math.hypot(view.carPosition.x - truck.position.x, view.carPosition.z - truck.position.z);
    const rider = stepSecondRider(actual, {carToBess, dt, easy: view.difficulty === 'easy'});
    said.push(...rider.said);
    scouted = {...scouted, ...rider.state};
    if (rider.comes) {
      const raid = step.gasRaids.find(row => row.id === step.secondRider);
      const from = secondRiderStart(step.path.map(row => row.position), roadMetres, raid.side);
      scouted = {...scouted, gasRaids: [...(actual.gasRaids ?? []), step.secondRider], secondRiderFrom: from};
      extra.push({type: 'day3SecondRider', position: from});
    }
  }
  const ashState = {...actual, ...scouted, roadMetres, roadSeconds, rookGap: inRookGap, ...(ashCovered && {plugElapsed: 0})};
  const outcome = stepEscort({...step, speed: ford?.speed ?? step.speed, dryEndsRun: true,
    ...(ashCovered && {plugUnderAsh: false}),
    ...(inRookGap && {holeInterval: 2})}, ashState,
    {...view, playerFlaming: view.playerFlaming && previous.flameWarningSaid === true}, dt);
  if (outcome.events?.some(event => event.type === 'gasDry') || outcome.state?.gas <= 0)
    return finish('day3Stopped', 0);
  const gas = outcome.state?.gas ?? actual.gas;
  // Whether the well road's scout was stopped goes on with her into the day (src/world/jobs/day-3.js).
  if (outcome.complete) return finish('day3Arrived', gas, {holes: outcome.state?.holes ?? actual.holes,
    ...(step.day3Scout && {scoutStopped: actual.scout?.phase === 'stopped'})});
  const events = [...(outcome.events ?? []), ...extra];
  // Each sack is kept with the road's clock and Bess's place when it was counted, so that the men on the girders throw
  // it (src/world/girder-men-look.js). Nothing in the rules reads it.
  const sack = ashFalling && !previous.ashFalling ? {seconds: roadSeconds, metres: roadMetres} : null;
  if (sack) events.push({type: 'day3Sack', actorId: step.actorId});
  if (ford?.outcome) events.push({type: ford.outcome, actorId: step.actorId});
  const requests = (outcome.requests ?? []).map(request => request.type === 'follow'
    ? {...request, actorId: step.actorId, ...(ford && {track: actual.fordTrack})} : request);
  const flameWarningSaid = previous.flameWarningSaid ||
    (outcome.state.holes > 0 && (view.playerFlamerReady === true || view.playerFlaming === true));
  if (flameWarningSaid && !previous.flameWarningSaid) requests.push({type: 'say', lineId: 'day-3-flame-warning', urgent: true});
  const plugSaid = previous.plugSaid || requests.some(request => request.lineId === 'day-3-plug');
  if (previous.plugSaid) {
    for (let i = requests.length - 1; i >= 0; i--)
      if (requests[i].lineId === 'day-3-plug') requests.splice(i, 1);
  }
  if (openGap) requests.push({type: 'marker', place: step.ashOnBridge.marker});
  if (ford?.outcome) requests.push({type: 'say', lineId: ford.outcome});
  for (const lineId of said) requests.push({type: 'say', lineId});
  const mark = step.fordWidth && truck && step.path.find(place => alongPath(step.path, place.position).metres >= (actual.fordMetres ?? 0) + 18);
  if (mark) requests.push({type: 'marker', place: mark});
  return {...outcome, state: {...outcome.state, flameWarningSaid, plugSaid, ashFalling: !!ashFalling, ...(sack && {sack})}, requests, events};
}

export function stepDay3Ride(step, previous, view, dt) {
  const elapsed = (previous.elapsed ?? 0) + dt;
  return {state: {elapsed}, complete: elapsed >= step.seconds,
    requests: [{type: 'follow', path: step.path, speed: step.speed, actorId: step.actor.id}]};
}

export function stepDay3Kiln(step, previous, view, dt) {
  const elapsed = Math.min(step.seconds, (previous.elapsed ?? 0) + dt);
  const baked = Math.floor(step.embers * elapsed / step.seconds);
  const events = baked > (previous.baked ?? 0) ? [{type: 'day3Ember', baked}] : [];
  return {state: {elapsed, baked}, complete: elapsed >= step.seconds, events};
}
