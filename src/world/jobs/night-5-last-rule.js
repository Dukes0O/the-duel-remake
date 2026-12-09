import {applyChoice, bankHearth, FEUD_WORDS, ledgerPageData} from '../../story/ledger.js';
import {night5FireRule} from './night-5-rule.js';
import {townRaidEffects} from './town-raid-rule.js';

export const NIGHT_5_ENDINGS = ['friends', 'alone', 'shared-fire', 'cold-town', 'cold-night'];
export const NIGHT_5_ENDING_NAMES = {
  friends: 'The hearth holds, with friends on the fence',
  alone: 'The hearth holds, alone',
  'shared-fire': 'Shared fire',
  'cold-town': 'The cold town',
  // NIGHT-5-COLD-ENDING: the hearth was lost but the furnace's fire was banked, so the kiln is full and the town lives.
  'cold-night': 'A cold night',
};
const towerIds = ['tower-west-fence', 'tower-wash', 'tower-bridge-rise'];
const fireChoices = {
  'bank-his-fire': 'furnace-fire-banked',
  'leave-his-fire': 'furnace-fire-left',
  'put-out-his-fire': 'furnace-fire-put-out',
};

const has = (ledger, id) => ledger.marks.includes(id);
const friendly = word => ['Friendly', 'Sworn'].includes(word);
const mark = id => ({type: 'mark', id});
const stock = by => ({type: 'stock', stock: 'embers', by});
const read = (fact, key) => ({type: 'read', fact, key});
const aidMarks = [
  'paid-ash-toll', 'paid-over-wall', 'fought-the-bridge', 'ash-took-fire', 'ships-watch', 'ships-watch-broken',
  'imre-embers-paid', 'imre-promise-broken', 'walkers-with-clinker', 'walkers-inside', 'wash-camp-taken',
  'scout-escaped', 'night-2-lamps-counted', 'unseen-night-2-scout', 'ash-men-know-footpaths', 'dace-runner',
  'dace-sent-away', 'families-left', 'day-4-families-turned-away', 'bess-plated', 'ash-men-know-tunnel',
  'tunnel-open', 'rule-fire-for-anyone', 'rule-fire-for-work', 'rule-fire-for-tin-town',
  'dot-pies', 'dot-bakes-for-school', 'dot-oven-lit', 'dot-promise-broken',
  ...['night-1-gate-lamp', 'pump', 'mast', 'forge-yard', 'west-fence'].map(id => 'ash-raid-lamp/4/' + id),
  ...towerIds.flatMap(id => [id + '/burned', ...['captain-imre', 'rell', 'cinder'].map(person => id + '/keeper/' + person)]),
];
const aidReads = [...aidMarks.map(id => read('mark', id)), ...towerIds.map(id => read('made', id)),
  ...['walkers', 'deck-folk', 'dot', 'tin-town', 'families'].map(id => read('word', id)), read('feud'),
  read('debt', 'walkers-great-favour'), read('debt', 'walkers-watch')];

export function night5Aid(ledger, midnight) {
  const walkers = !has(ledger, 'walkers-with-clinker') && !has(ledger, 'wash-camp-taken') &&
    (friendly(ledger.words.walkers) || midnight.rellOnFence);
  const ships = !has(ledger, 'imre-promise-broken') && !has(ledger, 'ships-watch-broken') &&
    (has(ledger, 'imre-embers-paid') || has(ledger, 'ships-watch') && ledger.words['deck-folk'] === 'Sworn');
  const families = night5FireRule(ledger) === 'anyone' && !has(ledger, 'families-left') &&
    !has(ledger, 'day-4-families-turned-away');
  const towers = ledger.made.filter(id => towerIds.includes(id) && !has(ledger, id + '/burned'));
  const keepers = Object.fromEntries(towers.flatMap(id => {
    const prefix = id + '/keeper/';
    const keeper = ledger.marks.findLast(mark => mark.startsWith(prefix))?.slice(prefix.length);
    return keeper ? [[id, keeper]] : [];
  }));
  const tunnel = has(ledger, 'tunnel-open') ? has(ledger, 'ash-men-know-tunnel') ? 'ash-men' : 'friends' : null;
  const dace = has(ledger, 'dace-runner') && !has(ledger, 'dace-sent-away');
  const bess = has(ledger, 'bess-plated');
  const peoples = [
    ...(walkers && friendly(ledger.words.walkers) ? ['walkers'] : []),
    ...(ships && friendly(ledger.words['deck-folk']) ? ['deck-folk'] : []),
    ...(tunnel === 'friends' && friendly(ledger.words['tin-town']) ? ['tin-town'] : []),
    ...(families && friendly(ledger.words.families) ? ['families'] : []),
  ];
  const favour = ledger.obligations.find(({id, person, type, owedBy}) =>
    type === 'debt' && id !== 'walkers-watch' && ['rell', 'walkers'].includes(person) && owedBy !== 'player');
  return {walkers, ships, families, towers, keepers, tunnel, dace, bess, peoples, favour: favour?.id ?? null,
    holdsTown: walkers || families || dace || towers.length > 0,
    holdsRoad: bess || tunnel === 'friends' || ships};
}

function destination(ledger, aid) {
  if (aid.walkers) return 'walkers';
  if (!has(ledger, 'dot-promise-broken') && (friendly(ledger.words.dot) ||
      ['dot-pies', 'dot-bakes-for-school', 'dot-oven-lit'].some(id => has(ledger, id)))) return 'dot';
  if (aid.ships || !has(ledger, 'imre-promise-broken') && friendly(ledger.words['deck-folk'])) return 'ships';
  return 'yard';
}

export function startLastNight(chapter) {
  const {ledger, midnight} = chapter;
  const aid = night5Aid(ledger, midnight);
  chapter = rememberLastNight(chapter, 'who-stood-with-us', aidReads);
  return {...chapter, lastNight: {aid, paidTwice: has(ledger, 'paid-ash-toll') && has(ledger, 'paid-over-wall'),
    coldAtMidnight: midnight.hearth.low, payment: null, first: null, fights: {},
    fire: null, ending: null, coldRoad: destination(ledger, aid), potHandedDown: false, favourUsed: false}};
}

export function rememberLastNight(chapter, id, effects = []) {
  const {ledger} = applyChoice(chapter.ledger, {id: 'night-5/' + id, effects});
  return {...chapter, ledger};
}

export function seeLastNightChoices(chapter, ids) {
  return {...chapter, seenChoices: [...new Set([...(chapter.seenChoices ?? []), ...ids])]};
}

function patch(chapter, change) {
  return {...chapter, lastNight: {...chapter.lastNight, ...change}};
}

export function decideLastNight(chapter, id) {
  const run = chapter.lastNight;
  if (run.paidTwice && !run.payment && ['pay-for-peace', 'refuse-last-toll'].includes(id)) {
    const paid = id === 'pay-for-peace';
    const effects = paid ? [mark('long-cold-paid-again'), stock(-chapter.ledger.stocks.embers)] : [];
    return rememberLastNight(patch(chapter, {payment: id, ending: paid ? 'cold-town' : null}), id, effects);
  }
  if (!run.first && ['stand-on-road', 'stand-in-town'].includes(id))
    return rememberLastNight(patch(chapter, {first: id === 'stand-on-road' ? 'road' : 'town'}), id, [mark(id)]);
  if (id === 'call-great-favour' && !run.favourUsed && run.aid.favour)
    return rememberLastNight(patch(chapter, {favourUsed: true}), id, [{type: 'settle', id: run.aid.favour}]);
  // The pot carries the whole store. Handed down, it leaves only the one Cinder kept back (NIGHT-5-COLD-ENDING).
  if (id === 'hand-down-last-lump' && !run.potHandedDown)
    return rememberLastNight(patch(chapter, {potHandedDown: true}), id,
      [mark('last-lump-handed-down'), mark('cinder-last-reserve'),
        ...(chapter.ledger.stocks.embers > 1 ? [stock(1 - chapter.ledger.stocks.embers)] : [])]);
  if (Object.hasOwn(fireChoices, id) && !run.fire && run.fights.road?.stopped) {
    const feud = id === 'leave-his-fire' ? FEUD_WORDS.indexOf(chapter.ledger.feud) : 0;
    return rememberLastNight(patch(chapter, {fire: id}), id, [mark(fireChoices[id]),
      ...(id === 'bank-his-fire' ? [stock(Math.max(0, 30 - chapter.ledger.stocks.embers))] : []),
      ...(feud > 0 ? [{type: 'feud', by: -feud}] : [])]);
  }
  return chapter;
}

export function lastNightFightStart(chapter, where) {
  const {aid, first, favourUsed} = chapter.lastNight;
  const second = first !== where;
  const held = where === 'town' ? aid.holdsTown || favourUsed : aid.holdsRoad;
  return {halfLost: second && !held, held: second && held};
}

export function finishLastNightFight(chapter, where, result) {
  const run = chapter.lastNight;
  if (run.fights[where]) return chapter;
  const next = patch(chapter, {fights: {...run.fights, [where]: result}});
  if (where !== 'town' || !result.marks) return next;
  return rememberLastNight(next, 'last-raid', townRaidEffects(result));
}

export function chooseLastNightEnding(chapter) {
  const {lastNight: run, midnight} = chapter;
  if (run.ending) return chapter;
  const cold = run.coldAtMidnight || !midnight.hearth.burned || run.fights.town?.hearthSmothered;
  // A cold hearth with the furnace's fire banked in the kiln is one cold night; with nothing banked it is the cold town.
  const ending = midnight.oldSmokeIn ? 'shared-fire' : cold ? run.fire === 'bank-his-fire' ? 'cold-night' : 'cold-town'
    : run.aid.peoples.length + Number(run.favourUsed && !run.aid.peoples.includes('walkers')) >= 2 ? 'friends' : 'alone';
  return patch(chapter, {ending});
}

// How many embers the pot carries on the cold road: the store, or the one lump the town keeps back when the store is empty.
export const coldRoadEmbers = chapter => Math.max(1, chapter.ledger.stocks.embers);

export function finishLastNight(chapter) {
  if (chapter.completed || !chapter.lastNight.ending) return chapter;
  const {lastNight: run} = chapter;
  const ending = run.ending;
  const effects = [mark('long-cold-ending/' + ending)];
  if (ending === 'cold-town') {
    effects.push(mark('cold-road/' + run.coldRoad));
    if (!chapter.ledger.stocks.embers) effects.push(stock(1));
  }
  const told = rememberLastNight(chapter, 'dawn-' + ending, effects);
  const {ledger} = bankHearth(told.ledger, {heatAlreadyPaid: true});
  const world = {...told.world, ledger, open: {...told.world.open, resting: [],
    day: {night: ledger.night, seconds: 0}}};
  return {...told, completed: true, ledger, world, remembered: NIGHT_5_ENDING_NAMES[ending], page: ledgerPageData(ledger)};
}


const at = point => point.position ?? point;

export function stepNight5Escape(step, state, view, dt) {
  const car = view.carPosition;
  let reached = state.reached ?? 0;
  const elapsed = (state.elapsed ?? 0) + dt;
  if (!car || view.onFoot) return {state, complete: false};
  const threats = (view.actors ?? []).filter(actor => actor.id.startsWith('last-lump-rider-') &&
    actor.health !== 0 && Math.hypot(at(actor).x - car.x, at(actor).z - car.z) < 18);
  const checkpoint = step.path[reached];
  if (checkpoint && Math.hypot(at(checkpoint).x - car.x, at(checkpoint).z - car.z) <= checkpoint.radius) reached++;
  const blocked = (state.blocked ?? 0) + dt;
  const stopped = !step.breakingOut && threats.length > 0 && Math.abs(view.speedKmh ?? 0) < 6;
  const requests = [{type: 'marker', place: step.path[reached] ?? step.path.at(-1)}];
  if (!state.riders && elapsed >= 3)
    requests.push({type: 'chapterCue', id: 'last-lump-riders', cue: 'world.ashmen.horn', position: car});
  const surrounded = !step.breakingOut && (view.combatWrecking === true || stopped && blocked > 6);
  return {state: {reached, elapsed, riders: state.riders || elapsed >= 3, loaded: elapsed >= 3, blocked: stopped ? blocked : 0, ember: 100},
    complete: reached >= step.path.length || surrounded, requests,
    ...(surrounded && {goto: 'cold-surround'}),
    events: surrounded ? [{type: 'lastLumpSurrounded', car: {...car}, reached}] : []};
}
