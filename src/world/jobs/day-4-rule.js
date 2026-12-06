import {applyChoice, FEUD_WORDS, namedThrow} from '../../story/ledger.js';
import {STORY_PEOPLE} from '../../story/people.js';
import {outingAvailable, reserveOuting} from '../open/day-rule.js';

export const DAY_4 = 4;
export const IMRE_PROMISE = 'imre-two-embers';
export const DOT_PROMISE = 'dot-ember';
export const TOWERS = Object.freeze(['tower-west-fence', 'tower-wash', 'tower-bridge-rise']);
export const TOWER_NAMES = Object.freeze({
  'tower-west-fence': 'The open west fence',
  'tower-wash': 'The Wash',
  'tower-bridge-rise': 'The rise above the bridge',
});
export const FIRE_RULES = Object.freeze(['rule-fire-for-work', 'rule-fire-for-anyone', 'rule-fire-for-tin-town']);

const known = (ledger, id) => ledger.marks.includes(id);
const friendly = (ledger, id) => ['Friendly', 'Sworn'].includes(ledger.words[id]);
const owns = (ledger, id) => ledger.made.includes(id) && !known(ledger, id + '/burned');
const mark = id => ({type: 'mark', id});
const made = id => ({type: 'made', id});
const word = (person, set) => ({type: 'word', person, set});
const embers = by => ({type: 'stock', stock: 'embers', by});
const roadWord = by => ({type: 'roadWord', by});
const settle = id => ({type: 'settle', id});

export const day4Promise = (ledger, id) => ledger.obligations.some(row =>
  row.id === id && row.type === 'promise' && row.owedBy === 'player' && row.due <= DAY_4);

export function day4Queue(ledger) {
  const {roadWord: word} = ledger;
  const dot = word >= 1 || friendly(ledger, 'dot') || day4Promise(ledger, DOT_PROMISE);
  return {dot, van: word >= 1, school: word >= 2, families: word >= 3};
}

export function createDay4(world) {
  const {ledger} = world;
  return {world, atStart: world, ledger, opening: {seed: ledger.seed, night: DAY_4},
    queue: day4Queue(ledger), answered: [], spent: !outingAvailable(world),
    outing: null, friend: null, tower: null, keeper: null, gas: null, raid: null, completed: false};
}

function record(state, id, effects) {
  const {ledger} = applyChoice(state.ledger, {id: 'day-4/' + id, effects});
  return ledger === state.ledger ? state : {...state, ledger, world: {...state.world, ledger}};
}

export const DAY_4_ANSWERS = Object.freeze({
  dot: [['dot-two', 2], ['dot-school', 1], ['dot-no', 0]],
  school: [['school-two', 2], ['school-one', 1], ['school-no', 0]],
  odessa: [['plate-bess', 2], ['plate-no', 0]],
  woodpile: [['wood-tower', 0], ['wood-kiln', 0]],
  rule: FIRE_RULES.map(id => [id, 0]),
});

export function day4Answers(state, scene) {
  return (DAY_4_ANSWERS[scene] ?? []).filter(([, price]) => price <= state.ledger.stocks.embers).map(([id]) => id);
}

function askEffects(ledger, id, hasFamilies) {
  switch (id) {
    case 'dot-two':
      return [embers(-2), mark('dot-pies'), word('dot', friendly(ledger, 'dot') ? 'Sworn' : 'Friendly'),
        roadWord(1), ...(day4Promise(ledger, DOT_PROMISE) ? [settle(DOT_PROMISE)] : [])];
    case 'dot-school':
      return [embers(-1), mark('dot-bakes-for-school'), {type: 'word', person: 'miss-quill', by: 1},
        ...(day4Promise(ledger, DOT_PROMISE) ? [settle(DOT_PROMISE)] : [])];
    case 'dot-no':
      return day4Promise(ledger, DOT_PROMISE) ? [settle(DOT_PROMISE), mark('dot-promise-broken'), word('dot', 'Cold')] : [];
    case 'school-two': return [embers(-2), mark('school-fire-long-cold'), roadWord(1)];
    case 'school-one': return [embers(-1), mark('school-fire-one-night')];
    case 'school-no': return [mark('school-sent-away')];
    case 'plate-bess': return [embers(-2), mark('bess-plated')];
    case 'rule-fire-for-work': return [mark(id), {type: 'shareHearth'}, mark('west-fence-mended')];
    case 'rule-fire-for-anyone': return [mark(id), roadWord(2), ...(hasFamilies ? [mark('day-4-families-inside')] : [])];
    case 'rule-fire-for-tin-town': return [mark(id), roadWord(-1), ...(hasFamilies ? [mark('day-4-families-turned-away')] : [])];
    default: return [];
  }
}

export function answerDay4(state, scene, id) {
  if (state.completed || state.answered.includes(scene) || !day4Answers(state, scene).includes(id)) return state;
  if (scene === 'dot' && !state.queue.dot || scene === 'school' && !state.queue.school) return state;
  return {...record(state, id, askEffects(state.ledger, id, state.queue.families)), answered: [...state.answered, scene],
    ...(scene === 'woodpile' ? {woodChoice: id} : {}), ...(scene === 'rule' ? {rule: id} : {})};
}

export function day4Outings(state) {
  if (state.spent || state.outing || state.completed) return [];
  const count = state.ledger.stocks.embers;
  const tower = state.woodChoice !== 'wood-kiln' && day4TowerSites(state.ledger).length > 0;
  return [...(count >= 2 ? ['ships', ...(tower ? ['tower'] : [])] : []), 'gas'];
}

export function day4TowerSites(ledger) {
  return TOWERS.filter(id => !owns(ledger, id));
}

export function day4Keepers(ledger) {
  return [...(friendly(ledger, 'deck-folk') ? ['captain-imre'] : []),
    ...(friendly(ledger, 'walkers') ? ['rell'] : []), 'cinder', 'unkept'];
}

export function day4TowerKeepers(ledger) {
  return Object.fromEntries(TOWERS.flatMap(id => {
    const keeper = ['captain-imre', 'rell', 'cinder'].find(person => known(ledger, id + '/keeper/' + person));
    return keeper && owns(ledger, id) ? [[id, keeper]] : [];
  }));
}

export function takeDay4Outing(state, id, {tower, keeper} = {}) {
  if (!day4Outings(state).includes(id)) return state;
  if (id === 'tower' && (!day4TowerSites(state.ledger).includes(tower) || !day4Keepers(state.ledger).includes(keeper))) return state;
  const taken = record(state, 'outing-' + id, id === 'gas' ? [] : [embers(-2)]);
  return {...taken, outing: id, world: reserveOuting(taken.world),
    ...(id === 'tower' ? {tower, keeper} : {})};
}

const runnerDebts = new Set(['walkers-watch', 'walkers-great-favour']);
const debts = ledger => ledger.obligations.filter(row => row.type === 'debt' &&
  (row.owedBy === 'walkers' && runnerDebts.has(row.id) || row.owedBy === 'dace' && row.person === 'dace'));

export function day4RoadFriend(ledger) {
  const debt = debts(ledger).find(row => row.owedBy !== 'dace' || !known(ledger, 'dace-sent-away'));
  return debt ? {id: debt.owedBy === 'walkers' ? 'rell' : 'dace', debt: debt.id} : null;
}

export function spendDay4RoadHelp(state, friend) {
  return friend && debts(state.ledger).some(row => row.id === friend.debt) ?
    record(state, 'ships-help', [settle(friend.debt)]) : state;
}

export function day4Friends(state) {
  const {ledger} = state;
  if (state.completed || state.friend || ledger.stocks.embers < 2 || !day4Promise(ledger, IMRE_PROMISE) ||
      state.outing === 'ships') return [];
  const owed = debts(ledger);
  return [...(!known(ledger, 'dace-sent-away') && (known(ledger, 'dace-runner') || owed.some(row => row.owedBy === 'dace'))
    ? ['dace'] : []), ...(owed.some(row => row.owedBy === 'walkers') ? ['walkers'] : [])];
}

function shipsKept(state) {
  return record(state, 'ships-kept', [mark('imre-embers-paid'), mark('ships-watch'),
    word('deck-folk', 'Sworn'), ...(day4Promise(state.ledger, IMRE_PROMISE) ? [settle(IMRE_PROMISE)] : [])]);
}

export function sendDay4Friend(state, id) {
  if (!day4Friends(state).includes(id)) return state;
  const debt = debts(state.ledger).find(row => row.owedBy === id);
  const sent = record(state, 'send-' + id, [embers(-2), mark('day-4/ships-runner/' + id), ...(debt ? [settle(debt.id)] : [])]);
  const feud = Math.max(0, FEUD_WORDS.indexOf(sent.ledger.feud));
  const arrives = namedThrow(sent.ledger, 'day-4/ships-runner/' + id, [.86, .68, .52, .36][feud]);
  return {...sent, friend: id, friendArrives: arrives};
}

export function deliverDay4Friend(state) {
  if (!state.friend || state.friendDelivered) return state;
  return {...(state.friendArrives ? shipsKept(state) : state), friendDelivered: true};
}

export function settleDay4Ships(state, {delivered = false, surrendered = false, wrecked = false} = {}) {
  if (state.outing !== 'ships' || state.outingDone) return state;
  const result = delivered ? shipsKept(state) : record(state, 'ships-lost', [
    mark('day-4/ships-pot-lost'), ...(surrendered || wrecked ? [mark('ash-took-fire')] : []),
  ]);
  return {...result, outingDone: true, wrecked, shipsDelivered: delivered};
}

export function finishDay4Promises(state) {
  if (!day4Promise(state.ledger, IMRE_PROMISE)) return state;
  return record(state, 'ships-broken', [settle(IMRE_PROMISE), mark('imre-promise-broken'), word('deck-folk', 'Cold')]);
}

export function settleDay4Tower(state, raised) {
  if (state.outing !== 'tower' || state.outingDone) return state;
  const {tower, keeper} = state;
  const effects = raised ? [made(tower), ...(keeper !== 'unkept' ? [mark(tower + '/keeper/' + keeper)] : []),
    ...(keeper === 'cinder' ? [mark('tower-crew-off-fence')] : [])] : [mark('day-4/girders-left-on-road')];
  return {...record(state, raised ? 'tower-raised' : 'tower-lost', effects), outingDone: true, raised};
}

export function settleDay4Gas(state, trip) {
  if (state.outing !== 'gas' || state.outingDone) return state;
  const gas = trip.stopped ? 0 : Math.max(0, Math.min(120, Number.isFinite(trip.gas) ? Math.floor(trip.gas) : 0));
  const baked = Math.floor(gas / 20);
  const next = record(state, 'gas-baked', baked ? [embers(baked)] : []);
  return {...next, outingDone: true, gas: {gas, baked}, wrecked: trip.wrecked === true};
}

export function day4PiePeople(ledger) {
  return known(ledger, 'dot-pies') ? Object.keys(ledger.words).filter(id =>
    Object.hasOwn(STORY_PEOPLE, id) && ledger.words[id] === 'Wary').sort() : [];
}

export function giveDay4Pie(state, id) {
  if (!day4PiePeople(state.ledger).includes(id) || state.pieGiven) return state;
  return {...record(state, 'pie', [{type: 'word', person: id, by: 1}]), pieGiven: id};
}
