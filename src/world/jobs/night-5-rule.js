import {takeMarkers} from './night-5-markers.js';
import {applyChoice, FEUD_WORDS} from '../../story/ledger.js';
import {outingAvailable, reserveOuting} from '../open/day-rule.js';

export const LONG_COLD_HEAT = 2;
export const LONG_COLD_LINE = 'Tonight the Long Cold burns two embers.';
export const NIGHT_5_QUESTIONS = ['smoke-knows', 'believe-the-boy', 'what-would-clinker-do', 'who-told-you'];
const gateChoices = ['give-boy-ember', 'carry-clinker-ember', 'invite-boy', 'send-boy-home'];
const stock = by => ({type: 'stock', stock: 'embers', by});
const mark = id => ({type: 'mark', id});
const friendly = word => ['Friendly', 'Sworn'].includes(word);
const has = (ledger, id) => ledger.marks.includes(id);

export function night5FireRule(ledger) {
  const rule = ledger.marks.findLast(id => ['rule-fire-for-work', 'rule-fire-for-anyone', 'rule-fire-for-tin-town'].includes(id));
  return rule?.slice('rule-fire-for-'.length) ?? null;
}

function shipsHaveEmber(ledger) {
  return !has(ledger, 'imre-promise-broken') && !has(ledger, 'ships-watch-broken') &&
    (has(ledger, 'imre-embers-paid') || ledger.words['deck-folk'] === 'Sworn');
}

export function night5Fires(ledger) {
  return [
    ...(['dot-pies', 'dot-bakes-for-school', 'dot-oven-lit'].some(id => has(ledger, id)) && !has(ledger, 'dot-promise-broken') ? ['dot'] : []),
    ...(has(ledger, 'school-fire-long-cold') ? ['school'] : []),
    ...(shipsHaveEmber(ledger) ? ['ships'] : []),
    ...(friendly(ledger.words.walkers) && !['wash-camp-taken', 'walkers-with-clinker'].some(id => has(ledger, id))
      ? ['walkers'] : []),
  ];
}

export const night5HasBo = ledger => has(ledger, 'school-fire-one-night') && !has(ledger, 'school-fire-long-cold');
export const night5CanCarry = state => outingAvailable(state.world) &&
  state.world.open.car?.armour !== 0;

export function night5Lenders(state) {
  const {ledger} = state;
  if (state.hearth || ledger.stocks.embers >= LONG_COLD_HEAT) return [];
  const borrowed = state.borrowedFrom;
  const canAskRell = !state.rellOnFence && friendly(ledger.words.walkers) && !has(ledger, 'walkers-with-clinker');
  const favour = ledger.obligations.find(item => item.type === 'debt' && item.owedBy !== 'player' &&
    item.id !== 'walkers-watch' && !state.calledFavour);
  return [
    ...(has(ledger, 'dot-pies') && !borrowed.includes('dot') ? [{id: 'borrow-dot', person: 'dot', ember: true}] : []),
    ...(shipsHaveEmber(ledger) && !borrowed.includes('captain-imre') ? [{id: 'borrow-ships', person: 'captain-imre', ember: true}] : []),
    ...(canAskRell ? [{id: 'ask-rell', person: 'rell', ember: false}] : []),
    ...(favour ? [{id: 'call-favour', person: favour.person, debt: favour.id, ember: false}] : []),
  ];
}

export function createNight5(world) {
  return {world, ledger: world.ledger, atStart: world, opening: {seed: world.ledger.seed, night: 5},
    night: false, gateAnswer: null, asked: [], bo: night5HasBo(world.ledger), boAnswer: null,
    carried: false, emberDelivered: false, borrowedFrom: [], rellOnFence: false, calledFavour: null, hearth: null,
    parley: null, tower: null, midnight: null, completed: false};
}

function record(state, id, effects) {
  const {ledger} = applyChoice(state.ledger, {id: 'night-5/' + id, effects});
  return {...state, ledger};
}

function answerBoy(state, id, asked) {
  if (state.gateAnswer) return state;
  const gives = id === 'give-boy-ember' || id === 'carry-clinker-ember';
  const carried = id === 'carry-clinker-ember';
  if ((gives && !state.ledger.stocks.embers) || (carried && !night5CanCarry(state))) return state;
  const questions = NIGHT_5_QUESTIONS.filter(key => state.asked.includes(key) || asked.includes(key));
  const effects = questions.length ? [mark('boy-was-asked')] : [];
  if (gives) effects.push(stock(-1));
  if (id === 'give-boy-ember') effects.push(mark('ember-to-clinker'));
  if (id === 'invite-boy') {
    effects.push(mark('boy-inside'), {type: 'feud', by: FEUD_WORDS.indexOf('War party') - FEUD_WORDS.indexOf(state.ledger.feud)});
  }
  if (id === 'send-boy-home') effects.push(mark('boy-sent-home'));
  const world = carried ? reserveOuting(state.world) : state.world;
  return record({...state, world, gateAnswer: id, asked: questions, carried, emberDelivered: id === 'give-boy-ember'}, id, effects);
}

export function deliverClinkerEmber(state) {
  if (!state.carried || state.emberDelivered) return state;
  return record({...state, emberDelivered: true}, 'delivered-ember', [mark('ember-to-clinker')]);
}

export function warmNight5Hearth(state) {
  if (state.hearth) return state;
  const burned = Math.min(LONG_COLD_HEAT, state.ledger.stocks.embers);
  const hearth = {needed: LONG_COLD_HEAT, burned, low: burned < LONG_COLD_HEAT};
  return record({...state, hearth}, 'hearth', burned ? [stock(-burned)] : []);
}

export function seeNight5Lights(state) {
  if (state.parley !== 'accepted' || state.tower) return state;
  const fires = night5Fires(state.ledger);
  return {...state, tower: {fires, fewerRaiders: fires.length > 0 ? 2 : 0, oldSmokeIn: false}};
}

export function chooseNight5(state, id, asked = []) {
  if (state.midnight) return state;
  if (gateChoices.includes(id)) return answerBoy(state, id, asked);
  if (id === 'give-bo-ember' || id === 'no-ember-for-bo') {
    if (!state.bo || state.boAnswer || id === 'give-bo-ember' && !state.ledger.stocks.embers) return state;
    return record({...state, boAnswer: id}, id, id === 'give-bo-ember' ? [stock(-1), mark('school-fire-long-cold')] : []);
  }
  const lender = night5Lenders(state).find(row => row.id === id);
  if (lender) {
    const effects = lender.ember ? [stock(1)] : lender.debt ? [{type: 'settle', id: lender.debt}] : [];
    return record({...state, rellOnFence: state.rellOnFence || id === 'ask-rell' || lender.person === 'walkers',
      borrowedFrom: lender.ember ? [...state.borrowedFrom, lender.person] : state.borrowedFrom,
      calledFavour: lender.debt ? lender.person : state.calledFavour}, id, effects);
  }
  if (state.emberDelivered && !state.parley && ['accept-parley', 'refuse-parley'].includes(id))
    return {...state, parley: id === 'accept-parley' ? 'accepted' : 'refused'};
  if (id === 'invite-smoke' && state.tower?.fires.length >= 3 && night5FireRule(state.ledger) !== 'tin-town')
    return record({...state, tower: {...state.tower, oldSmokeIn: true, fewerRaiders: 0}}, id, [mark('old-smoke-at-hearth')]);
  return state;
}

export function night5Midnight(state) {
  if (state.midnight) return state;
  state = warmNight5Hearth(state);
  const boyInside = state.gateAnswer === 'invite-boy';
  const midnight = {
    gateAnswer: state.gateAnswer, boAnswer: state.boAnswer, emberDelivered: state.emberDelivered,
    boyInside, boyWasAsked: state.asked.length > 0, boyAtMidnight: boyInside
      ? (state.asked.length ? 'relight-pump' : 'open-west-gate') : null,
    parley: state.parley, fires: state.tower?.fires ?? [], fewerRaiders: state.tower?.fewerRaiders ?? 0,
    oldSmokeIn: state.tower?.oldSmokeIn === true, hearth: state.hearth,
    rellOnFence: state.rellOnFence, calledFavour: state.calledFavour,
    insideFence: [...(boyInside ? ['clinkers-boy'] : []), ...(state.tower?.oldSmokeIn ? ['old-smoke'] : [])],
    lamps: state.ledger.marks.filter(id => id.startsWith('ash-raid-lamp/4/')).map(id => id.slice('ash-raid-lamp/4/'.length)),
  };
  return {...state, midnight};
}

const at = place => place.position ?? place;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function stepNight5Road(step, state, view) {
  const driver = view.carPosition;
  let reached = state.reached ?? 0, passed = state.passed ?? 0;
  if (!view.onFoot && driver) {
    // NIGHT-5-BRIDGE-WEDGE: markers are taken in order, and one the car drives past is counted as it passes its line.
    const taken = takeMarkers(step.path, reached, driver);
    reached = taken.reached;
    passed += taken.passed;
  }
  const finish = reached === step.path.length;
  return {state: {...state, reached, passed, ember: 100}, complete: finish,
    requests: [{type: 'marker', place: step.path[reached] ?? step.path.at(-1)}],
    events: finish ? [{type: 'night5BridgeReached'}] : []};
}

export function stepNight5Action(step, state, view, dt) {
  const elapsed = (state.elapsed ?? 0) + dt;
  if (step.action === 'furnace') {
    const actor = view.actors?.find(actor => actor.id === step.actor.id);
    const complete = !!actor && distance(actor.position, at(step.actor.path.at(-1))) < 1.1;
    return {state: {...state, elapsed}, complete,
      requests: [{type: 'follow', actorId: step.actor.id, path: step.actor.path, speed: complete ? 0 : step.actor.speed}],
      events: complete ? [{type: 'night5FurnaceStopped'}] : []};
  }
  const complete = elapsed >= step.seconds;
  return {state: {...state, elapsed}, complete, events: complete && step.event ? [step.event] : []};
}
