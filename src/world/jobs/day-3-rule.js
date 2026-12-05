import {applyChoice, FEUD_WORDS} from '../../story/ledger.js';
import {bankStoryOpenWorld} from '../../story/ledger-save.js';
import {outingAvailable, reserveOuting} from '../open/day-rule.js';
import {stepEscort, alongPath} from './steps/escort.js';
import {mesaCanStart} from './day-3-mesa-rule.js';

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
export const day3HasWatch = (ledger, dark) => ledger.marks.includes('ships-watch') ||
  !dark && ledger.marks.includes('ships-watch-day');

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

export function finishDay3(state, trip, {holds} = {}) {
  if (state.completed) return state;
  const outcome = day3Outcome({...trip, spent: state.spent});
  const effects = [
    {type: 'stock', stock: 'embers', by: outcome.embers},
    ...(outcome.wrecked ? [mark('day-3-player-car-wrecked')] : []),
    ...(outcome.stopped && friendly(state.ledger) ? [{type: 'debt', id: 'walkers-watch', person: 'walkers',
      text: 'The Walkers will watch the fence tonight.'}] : []),
  ];
  const made = applyChoice(state.ledger, {id: 'day-3/kiln', effects}).ledger;
  const open = outcome.wrecked ? {...state.world.open, car: {...state.world.open.car, armour: 0}} : state.world.open;
  const world = bankStoryOpenWorld({...state.world, ledger: made, open}, {storyChoices: true, holds, mesaEnabled: true});
  return {...state, completed: true, world, ledger: world.ledger, outcome};
}

const fordLine = (step, state, view, dt) => {
  const driver = view.carPosition, truck = view.actors?.find(actor => actor.id === step.actorId);
  if (!driver || !truck) return {state, outcome: null, speed: step.speed};
  const onLine = alongPath(step.path, driver), truckLine = alongPath(step.path, truck.position);
  const ahead = onLine.metres - truckLine.metres;
  const offset = onLine.gap;
  const atExit = onLine.metres >= step.fordLength - 3;
  const off = !atExit && offset > step.fordWidth && ahead > -4 && ahead < 45;
  const stuck = off || state.fordStuck && (offset > step.fordWidth || ahead < 5 || ahead > 45);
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
  const ashState = {...actual, roadMetres, roadSeconds, rookGap: inRookGap, ...(ashCovered && {plugElapsed: 0})};
  const outcome = stepEscort({...step, speed: ford?.speed ?? step.speed, dryEndsRun: true,
    ...(ashCovered && {plugUnderAsh: false}),
    ...(inRookGap && {holeInterval: 2})}, ashState, view, dt);
  if (outcome.events?.some(event => event.type === 'gasDry') || outcome.state?.gas <= 0)
    return finish('day3Stopped', 0);
  const gas = outcome.state?.gas ?? actual.gas;
  if (outcome.complete) return finish('day3Arrived', gas, {holes: outcome.state?.holes ?? actual.holes});
  const events = [...(outcome.events ?? [])];
  if (ashFalling && !previous.ashFalling) events.push({type: 'day3Sack', actorId: step.actorId});
  if (ford?.outcome) events.push({type: ford.outcome, actorId: step.actorId});
  const requests = (outcome.requests ?? []).map(request => request.type === 'follow'
    ? {...request, actorId: step.actorId, ...(ford && {track: actual.fordTrack})} : request);
  if (openGap) requests.push({type: 'marker', place: step.ashOnBridge.marker});
  if (ford?.outcome) requests.push({type: 'say', lineId: ford.outcome});
  const mark = step.fordWidth && truck && step.path.find(place => alongPath(step.path, place.position).metres >= (actual.fordMetres ?? 0) + 18);
  if (mark) requests.push({type: 'marker', place: mark});
  return {...outcome, state: {...outcome.state, ashFalling: !!ashFalling}, requests, events};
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
