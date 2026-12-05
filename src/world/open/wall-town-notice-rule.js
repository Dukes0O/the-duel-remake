import {ARMED_RETREAT_RANGE, armedRetreat, armedWarning} from './town-armed-rule.js';
import {TOWN_MARKET_TRACK} from './content/wall-town-way-in.js';
import {TOWN_SHOPS} from './content/wall-town-trade.js';
import {TOWN_ASK_WORDS} from './content/wall-town-asks.js';
import {townAskTomorrow, townDunkOnDuty} from './wall-town-asks-rule.js';
// Ratchet's saved memory and outing-only noticing. No storage or drawing here.
import {makeRng} from '../../rng.js';
import {sweepObstacle} from '../../collision.js';
import {FRIEND_WORDS} from '../../story/ledger.js';
import {WALL_TOWN_PEOPLE} from './content/wall-town-people.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';
import {newTownTrade, readableTownTrade, migrateTown} from './wall-town-trade-record.js';

import {newTownKept, readableTownKept, WALL_TOWN_SAVE_VERSION} from './wall-town-kept-record.js';
import {newTownAsks, readableTownAsks} from './wall-town-asks-record.js';

import {newTownBell, readableTownBell} from './wall-town-bell-record.js';
import {stepTownBell, townMarketEscort, townSearchStart, wallTownDrawingDress} from './wall-town-bell-rule.js';

export {WALL_TOWN_SAVE_VERSION};
export const TOWN_DRESSES = Object.freeze(['own', 'tag', 'jacket', 'apron', 'armband']);
export const TOWN_MEMORIES = Object.freeze(['Never met', 'A customer', 'The new lad', 'A friend', 'The liar', 'The one who did it']);
export const TOWN_GROUPS = Object.freeze(['ratchet-market', 'ratchet-works', 'ratchet-rows', 'ratchet-sumps-own']);
export const TOWN_ANSWERS = Object.freeze(['Rubber down', "Sump's rules", 'Never walking']);
export const TOWN_NOTICE_CUES = Object.freeze({look: 'open.talk.hail', challenge: 'open.talk.hail',
  lampUp: 'open.pen.chain', lampDown: 'open.routine.home', child: 'open.encounter.leave',
  sure: 'open.talk.hail', answer: 'open.talk.hail', bribe: 'open.scrap.paid',
  dress: 'open.routine.home', friend: 'open.talk.hail'});
const near = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const count = n => Number.isSafeInteger(n) && n >= 0;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
export const townChild = id => id === 'jinx' || id.startsWith('rattling-');
export const townNamed = id => WALL_TOWN_PEOPLE.slice(0, 11).some(row => row.id === id);
export function townSpeaker(id) {
  const role = /^ratchet-(trader|stallholder|worker|mother)-/.exec(id)?.[1];
  if (role) return 'A ' + role;
  return /^ratchet-.+-guard$/.test(id) ? 'A guard' : id;
}
export const townGuard = id => id === 'chain' || id === 'dunk' || id.includes('guard');
export function townGroup(id) {
  if (['ma-clutch', 'magpie', 'bonnet-bill'].includes(id) || /stallholder|trader/.test(id)) return TOWN_GROUPS[0];
  if (id === 'tappet' || id.includes('worker')) return TOWN_GROUPS[1];
  if (townChild(id) || id === 'nan-sprocket' || id.includes('mother')) return TOWN_GROUPS[2];
  return TOWN_GROUPS[3];
}
export function newTownRecord(sitting = 0) {
  return {version: WALL_TOWN_SAVE_VERSION, memories: {}, lamps: 1, visits: 0,
    lastSitting: sitting, lastVisitSitting: sitting, newLadVisits: 0, trades: 0, trade: newTownTrade(), kept: newTownKept(), asks: newTownAsks(), bell: newTownBell()};
}
export function readableTown(record) {
  return object(record) && [1, 2, 3, 4, WALL_TOWN_SAVE_VERSION].includes(record.version) &&
    (record.version === 1 || readableTownTrade(record.trade)) &&
    (record.version < 3 || readableTownKept(record.kept)) &&
    (record.version < 4 || readableTownAsks(record.asks)) &&
    (record.version < 5 || readableTownBell(record.bell)) && object(record.memories) &&
    Object.entries(record.memories).every(([id, memory]) => (townNamed(id) || record.version >= 3 && memory?.word === 'The one who did it' &&
        WALL_TOWN_PEOPLE.some(person => person.id === id)) && object(memory) &&
      TOWN_MEMORIES.includes(memory.word) && (memory.word !== 'The liar' || TOWN_DRESSES.includes(memory.dress))) &&
    (!Object.hasOwn(record, 'departure') || (object(record.departure) &&
      ['tag', 'caught', 'noticed', 'newLad'].every(key => typeof record.departure[key] === 'boolean') &&
      object(record.departure.failed) && Object.entries(record.departure.failed).every(([id, dress]) =>
        WALL_TOWN_PEOPLE.some(p => p.id === id) && TOWN_DRESSES.includes(dress)))) &&
    count(record.lamps) && record.lamps >= 1 && record.lamps <= 3 && count(record.visits) &&
    count(record.lastSitting) && count(record.lastVisitSitting) && record.lastVisitSitting <= record.lastSitting &&
    count(record.newLadVisits) && count(record.trades);
}
export function townAnswer(seed, visit, lamps = 1) {
  return lamps >= 2 ? 'Count your crates' : makeRng((seed ^ Math.imul(visit, 0x726174)) >>> 0).pick(TOWN_ANSWERS);
}

export function townPlace(town, feet) {
  const room = town.roomAt(feet)?.id?.replace('ratchet/', '');
  if (room) {
    if (['armoury', 'show-night-box', 'loot-store', 'counting-house', 'house-of-doors'].includes(room)) return 'kept';
    if (room === 'flat-tyre') return 'bar';
    if (room === 'magpie-shed') return 'market';
    if (['buggy-line', 'tyre-shop', 'tappet-office'].includes(room)) return 'works';
    if (['chain-hut', 'sump-shack'].includes(room)) return 'gate-yard';
    return 'rows';
  }
  const x = feet.x - town.origin.x, z = feet.z - town.origin.z;
  if (z > 14 && x > 32 || feet.y > town.floor + 6 && z > 45) return 'kept';
  if (x < 26) return 'gate-yard';
  if (z < -25) return x >= 104 ? 'works' : 'rows';
  return 'market';
}
export function onTownMarketTrack(town, feet) {
  const x = feet.x - town.origin.x, z = feet.z - town.origin.z;
  return TOWN_MARKET_TRACK.slice(1).some(([bx, bz], index) => {
    const [ax, az] = TOWN_MARKET_TRACK[index];
    const dx = bx - ax, dz = bz - az;
    const share = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - share * dx, z - az - share * dz) <= 3;
  });
}
export function townBelongs(dress, place, part, {distance = Infinity, knows = false, marketWord = 'Strangers', marketTrack = false} = {}) {
  const day = part === 'day' || part === 'dawn', open = place === 'market' || place === 'bar';
  if (dress === 'own') return day && place === 'market' && ['Friendly', 'Sworn'].includes(marketWord);
  if (place === 'kept') return part !== 'dark' && dress === 'armband' && distance > 5;
  if (part === 'dark') return place === 'bar' && dress === 'jacket' && (distance > 3 || knows);
  if (dress === 'tag') return open || place === 'gate-yard' && marketTrack;
  if (dress === 'jacket') return distance > 3 || knows;
  if (dress === 'apron') return open || day && place === 'works';
  return false;
}
// Geometric line of sight uses the same collision walls as walking, including
// stalls. The extra washing panels below are sight blockers, never new solids.
export function townClearView(from, to, town, grid) {
  const solids = (grid?.movers ?? grid)?.near?.(from.x, from.z, to.x, to.z, 1) ?? town?.solids ?? [];
  const washing = town ? [[27, 40, -53], [64, 85, -48], [-38, -14, -58]].flatMap(([a, b, z]) =>
    Array.from({length: 5}, (_, i) => ({x: town.origin.x + a + (b - a) * (i + 1) / 6,
      z: town.origin.z + z, halfX: (.85 + .12 * (i % 2)) / 2, halfZ: .04,
      base: town.floor + .95 - .3 * Math.sin((i + 1) / 6 * Math.PI), height: 1.2}))) : [];
  return ![...solids, ...washing].some(solid => {
    const hit = sweepObstacle(from, to, solid, 0, {halfWidth: .01, halfLength: .01});
    if (!hit || hit.t < .001 || hit.t > .999) return false;
    const floor = town?.floor ?? 0, height = from.y ?? floor;
    const y = height + 1.4 + ((to.y ?? floor) - height - .4) * hit.t;
    const base = solid.base ?? solid.y ?? floor;
    return y >= base && y <= base + (solid.height ?? 2);
  });
}
export function townSees(person, feet, {town, grid, part = 'day', inLamp = false} = {}) {
  const from = person.position ?? person.target, d = near(from, feet);
  const range = part === 'dark' ? inLamp ? 15 : 6 : 12;
  if (d > range || !person.awake || person.task === 'sleep') return false;
  const dot = d < .01 ? 1 : (Math.sin(person.yaw ?? person.target?.yaw ?? 0) * (feet.x - from.x) +
    Math.cos(person.yaw ?? person.target?.yaw ?? 0) * (feet.z - from.z)) / d;
  return dot >= -.25 && townClearView(from, feet, town, grid);
}
export function townHears(kind, distance, band = false) {
  const range = {run: 8, crate: 20, engine: 40, bang: Infinity}[kind] ?? 0;
  return distance <= range * (band ? .5 : 1);
}
export function townQuestions({dress, place, part, distance, running, carrying, memory = {word: 'Never met'}, groupWord = 'Strangers', guard = false, knowsFace = false, marketTrack = false}) {
  const knows = memory.word !== 'Never met';
  const belongs = townBelongs(dress, place, part, {distance, knows, marketWord: groupWord, marketTrack});
  const ordinary = !running && (!carrying || dress === 'apron' || dress === 'tag' && place === 'market');
  const protectedByMemory = memory.word === 'A friend' || memory.word === 'A customer' && place === 'market' ||
    memory.word === 'The new lad' && dress === 'jacket';
  const sure = groupWord === 'Cold' || memory.word === 'The one who did it' ||
    memory.word === 'The liar' && memory.dress === dress || dress === 'jacket' && knowsFace;
  const friendlyApproach = part !== 'dark' && (place === 'market' || place === 'bar') && belongs && ordinary && !knows;
  return {belongs, ordinary, knows, sure, protected: protectedByMemory || dress === 'tag' && marketTrack && belongs && ordinary,
    friendlyApproach, no: [belongs, ordinary, knows].filter(x => !x).length, likes: memory.word === 'A friend'};
}
export function stepTownNotice(previous = {}, {visible = false, heard = false, questions, wary = false, armed = false, protected: protectedByGroup = false}, dt) {
  const state = {step: 0, clear: 0, lost: 0, ...previous};
  if (visible) {
    state.lost = 0;
    // A drawn weapon is a new offence, even after a guard accepted a bribe or a correct answer.
    if (questions.sure) state.step = 3;
    else if (!armed && (questions.protected || protectedByGroup || state.passed)) { state.step = 0; state.clear = 0; }
    else {
      state.clear += dt;
      while (state.clear >= 2) {
        state.clear -= 2;
        const concern = questions.no + (wary && questions.no ? 1 : 0) - (questions.likes ? 1 : 0);
        const ceiling = !armed && questions.friendlyApproach ? Math.max(2, state.step) : 3;
        state.step = Math.max(0, Math.min(ceiling, state.step + (armed ? Math.max(0, concern) + 1 : concern)));
      }
    }
  } else {
    state.clear = 0; state.lost += dt;
    while (state.lost >= 10) { state.step = Math.max(0, state.step - 1); state.lost -= 10; }
  }
  if (heard && state.step === 0) state.step = 1;
  return state;
}

// Future trade/kept cards send these named rule events, with a unique id.
const GROUP_ACTIONS = {
  'fair-trade': ['ratchet-market', 0], 'market-job': ['ratchet-market', 1],
  'stall-theft': ['ratchet-market', -1], 'market-broken': ['ratchet-market', -1],
  'admire-work': ['ratchet-works', 1], 'bring-part': ['ratchet-works', 1],
  'buggy-spoiled': ['ratchet-works', -1], 'works-broken': ['ratchet-works', -1],
  'kind-child': ['ratchet-rows', 1], 'free-prisoner': ['ratchet-rows', 1], 'feed-person': ['ratchet-rows', 1],
  'washing-taken': ['ratchet-rows', -1], 'home-broken': ['ratchet-rows', -1], 'child-frightened': ['ratchet-rows', -1],
  'new-lad-visits': ['ratchet-sumps-own', 1], 'dusk-race': ['ratchet-sumps-own', 1],
  'counted-missing': ['ratchet-sumps-own', -1], 'guard-flying': ['ratchet-sumps-own', -1], 'kept-open': ['ratchet-sumps-own', -1],
};
export function townAction(record, action, words = {}) {
  const next = structuredClone(record), wordEffects = [];
  const group = GROUP_ACTIONS[action.kind];
  if (action.kind === 'fair-trade') next.trades++;
  if (group) {
    let by = group[1];
    if (action.kind === 'fair-trade' && next.trades % 5 === 0 && FRIEND_WORDS.indexOf(words[group[0]] ?? 'Strangers') < 3) by = 1;
    if (by) wordEffects.push({type: 'word', person: group[0], by});
  }
  if (townNamed(action.person) || next.version >= 3 && action.memory === 'The one who did it' &&
      WALL_TOWN_PEOPLE.some(person => person.id === action.person)) {
    const word = action.memory ?? ({'fair-trade': 'A customer', 'challenge-passed': 'The new lad',
      'challenge-failed': 'The liar', 'kind-child': 'A friend', 'feed-person': 'A friend',
      'market-job': 'A friend', 'stall-theft': 'The one who did it', 'buggy-spoiled': 'The one who did it',
      'washing-taken': 'The one who did it', 'market-broken': 'The one who did it',
      'works-broken': 'The one who did it', 'home-broken': 'The one who did it'})[action.kind];
    if (word && TOWN_MEMORIES.includes(word)) next.memories[action.person] = {word, ...(word === 'The liar' ? {dress: action.dress ?? 'own'} : {})};
  }
  if (['counted-missing', 'tag-missing', 'liar-away', 'wall-stranger', 'building-outside'].includes(action.kind)) next.lamps = Math.min(3, next.lamps + 1);
  if (['guard-flying', 'kept-open'].includes(action.kind)) next.lamps = 3;
  return {record: next, wordEffects};
}
export function townPriceMultiplier(word = 'Strangers', lamps = 1) {
  const price = {Cold: null, Wary: 1.25, Strangers: 1, Friendly: .75, Sworn: .5}[word];
  return price === null ? null : price * (lamps >= 2 ? 1.25 : 1);
}
export function calmTownAway(record, sitting) {
  if (sitting <= record.lastSitting) return record;
  const from = Math.max(record.lastSitting, record.lastVisitSitting + 1);
  const drops = Math.floor(Math.max(0, sitting - record.lastVisitSitting - 1) / 2) -
    Math.floor(Math.max(0, from - record.lastVisitSitting - 1) / 2);
  return {...record, lastSitting: sitting, lamps: Math.max(1, record.lamps - drops)};
}

export function townSearchRoute(town) {
  const order = ['chain-hut', 'sump-shack', 'nan-bus', 'rattlings-den', 'wash-house',
    'buggy-line', 'tyre-shop', 'tappet-office', 'magpie-shed', 'flat-tyre',
    'armoury', 'show-night-box', 'loot-store', 'counting-house', 'house-of-doors'];
  const route = [], at = (x, z, rise = 0) => ({x: town.origin.x + x, z: town.origin.z + z, y: town.floor + rise});
  // Walk through the authored district ways. A straight line from the hut to
  // the shack crosses the buggy bays; between districts it crosses rock walls.
  const approaches = {
    'chain-hut': [[-84, 29], [-84, 15], [-30, 15]],
    'sump-shack': [[-28.5,32], [-14.5,24.5], [-12.5,22.5], [-8,-5]],
    'nan-bus': [[-7.5,-4.5], [-4,-5], [5.5,-14.5], [6.5,-15], [26,-16], [32,-16], [32,-34.5]],
    'tyre-shop': [[143, -47], [143, -28]],
    'tappet-office': [[143, -28], [113, -28]],
    'magpie-shed': [[113, -16], [72, -16]],
    'flat-tyre': [[72, -16], [149, -16]],
    armoury: [[149, -16], [132, -16], [132, 10], [84, 10], [84, 18], [84, 38]],
    'loot-store': [[84, 38], [84, 18]],
    'counting-house': [[84, 18], [84, 29]],
    'house-of-doors': [[84, 38], [98, 38]],
  };
  for (const id of order) {
    const room = town.rooms.find(r => r.id === 'ratchet/' + id);
    if (!room) continue;
    const door = town.ways.find(w => w.building === room.id && !['roof', 'cellar'].includes(w.side));
    const ladder = id === 'rattlings-den' ? town.climbs.find(c => c.id === 'children-ladder') : null;
    const hutRamp = id === 'chain-hut' ? town.ramps.find(r => r.id === 'ratchet/chain-hut/door/approach') : null;
    const stairs = id === 'house-of-doors' ? [at(98, 48), at(98, 56.5, 3.6), at(98, 58, 3.6),
      at(99.5, 58, 3.6), at(118, 64, 8), at(118, 65, 8), at(132, 65, 8)] : [];
    route.push(...(approaches[id] ?? []).map(p => ({at: {...at(...p), y: scablandsActorHeightAt(at(...p).x, at(...p).z, town.floor)}})));
    route.push(...stairs.map(at => ({at})));
    if (hutRamp) route.push({at: hutRamp.from}, {at: hutRamp.to});
    if (ladder) route.push({at: ladder.from}, {at: ladder.to, climb: ladder});
    else if (door) route.push({at: door.outside});
    route.push({at: door?.inside ?? at(...room.at, room.rise ?? 0), building: room.id, inspect: true});
    if (ladder) route.push({at: ladder.to}, {at: ladder.from, climb: {from: ladder.to, to: ladder.from}});
    else if (door) route.push({at: door.outside});
    if (hutRamp) route.push({at: hutRamp.to}, {at: hutRamp.from});
    if (hutRamp) route.push(...[[-30, 15], [-84, 15], [-84, 29]].map(p => ({at: {...at(...p), y: scablandsActorHeightAt(at(...p).x, at(...p).z, town.floor)}})));
    route.push(...stairs.toReversed().map(at => ({at})));
  }
  const groundStop = p => ({at: {...at(...p), y: scablandsActorHeightAt(at(...p).x, at(...p).z, town.floor)}});
  route.push(...[[98, 38], [84, 38], [84, 10], [132, 10], [132, -16], [45, -16], [45, -52.5], [42, -52.5], [42, -58], [-42, -58]].map(groundStop));
  for (const home of town.buildings.filter(b => b.id.startsWith('ratchet/home-'))) {
    if (home.id === 'ratchet/home-6') route.push(...[[22, -58], [42, -58], [42, -52.5], [45, -52.5], [45, -16], [38, -16]].map(groundStop));
    route.push({at: at(home.at[0], home.at[1] + home.size[1] / 2 + 1), building: home.id, inspect: true});
  }
  return route;
}

// Only authored ladders are used. Both ends and every intermediate pose stay
// in the simulation, at walking pace; the view supplies no movement.
export function townSearchClimb(person, search, dt) {
  const climb = search?.climb;
  if (!climb || !person.position || !person.townClimb &&
      (near(person.position, climb.from) > 1.5 || Math.abs(person.position.y - climb.from.y) > .7)) return null;
  const from = person.townClimb?.from ?? {...person.position};
  const offset = person.id === 'ratchet-stores-guard' ? .5 : person.id === 'ratchet-lamp-guard' ? -.5 : 0;
  const to = person.townClimb?.to ?? {...climb.to, x: climb.to.x + offset};
  const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const progress = Math.min(1, (person.townClimb?.progress ?? 0) + dt * 1.8 / length);
  const position = Object.fromEntries(['x', 'y', 'z'].map(key => [key, from[key] + (to[key] - from[key]) * progress]));
  return {...person, position, task: 'walk', distance: (person.distance ?? 0) + Math.min(1.8 * dt, length * (1 - (person.townClimb?.progress ?? 0))),
    townClimb: progress < 1 ? {progress, from, to} : null};
}

// The people part supplies last tick's actual poses. Schedules only fill a new
// person's first tick, so sight never follows a target through a wall.
export function stepWallTownNotice(previous, visit, context, dt, scheduled) {
  const {world, view} = context, town = view.wallTown;
  const feet = view.onFoot ? view.fighter?.position : view.carPosition;
  const sitting = world.open.home?.raids?.sittings ?? 0;
  const savedPen = world.open.wallTown?.bell?.pen;
  if (!feet && savedPen) return {state: previous, choices: [], events: [], requests: []};
  const inside = savedPen && savedPen.stage !== 'creep' || feet && feet.x >= town.origin.x - 55 && feet.x <= town.origin.x + 180 &&
    Math.abs(feet.z - town.origin.z) <= 80 && feet.y >= town.floor - 5;
  let record = world.open.wallTown;
  let waitSeconds = 0;
  const choices = [], events = [], requests = [];
  const state = {...previous, people: {...previous?.people}, used: {...previous?.used},
    vouched: {...previous?.vouched}, failed: {...previous?.failed}, dress: previous?.dress ?? 'own'};
  if (view.weaponDrawn) state.armedWarnings = new Set(previous?.armedWarnings);
  else {
    delete state.armedWarnings;
    delete state.armedAlarm;
  }
  const cue = name => events.push({type: 'homeCue', cue: TOWN_NOTICE_CUES[name]});
  const say = (person, text, id) => requests.push({type: 'say', lineId: 'ratchet/' + id, speaker: townSpeaker(person), text});
  if (!record && !inside || record && !readableTown(record)) return {state, choices, events, requests};
  // Reading or walking elsewhere must not migrate an old save.
  const migrating = record && record.version < WALL_TOWN_SAVE_VERSION;
  if (migrating && !inside) return {state, choices, events, requests};
  record = calmTownAway(record ? migrateTown(record) : newTownRecord(sitting), sitting);
  // A released player can walk out, including on the first step of an old save.
  if (!inside && savedPen?.stage === 'creep') record = {...record, bell: {...record.bell, pen: null}};
  const beforeLamps = world.open.wallTown?.lamps ?? 1;
  let words = {...world.ledger.words};
  const action = (entry, id) => {
    if (entry.kind === 'counted-missing') record.bell.countedMissing = true;
    const changed = townAction(record, entry, words);
    record = changed.record;
    for (const effect of changed.wordEffects) {
      words[effect.person] = FRIEND_WORDS[Math.max(0, Math.min(4, FRIEND_WORDS.indexOf(words[effect.person] ?? 'Strangers') + effect.by))];
    }
    if (changed.wordEffects.length) choices.push({id: 'ratchet/action/' + record.visits + '/' + id, effects: changed.wordEffects});
    if (['counted-missing', 'tag-missing', 'liar-away', 'wall-stranger', 'building-outside', 'guard-flying', 'kept-open',
      'stall-theft', 'market-broken', 'buggy-spoiled', 'works-broken', 'washing-taken', 'home-broken', 'child-frightened'].includes(entry.kind)) state.noticed = true;
  };
  const pending = (!previous || migrating) && record.departure;
  // A loaded creep inside Ratchet is still on the visit that ended in the pen.
  const resumingCreep = pending && inside && savedPen?.stage === 'creep';
  if (pending) Object.assign(state, pending, {failed: {...pending.failed}});
  if ((pending && !resumingCreep) || !inside && previous?.inside) {
    if (!state.caught && (pending ? pending.tag : visit.tag && !visit.tag.owned)) {
      action({kind: 'tag-missing'}, 'tag-missing');
      if (record.trade) record = {...record, trade: {...record.trade, tagMissed: true}};
    }
    if (!state.caught) {
      for (const [person, dress] of Object.entries(state.failed)) action({kind: 'challenge-failed', person, dress}, 'liar-' + person);
      if (Object.keys(state.failed).length) action({kind: 'liar-away'}, 'liar-away');
    }
    if (!state.noticed && !previous?.bell?.remaining) record = {...record, lamps: Math.max(1, record.lamps - 1)};
    if (state.newLad) {
      record = {...record, newLadVisits: record.newLadVisits + 1};
      if (record.newLadVisits % 3 === 0) action({kind: 'new-lad-visits'}, 'new-lad');
    }
    visit.tag = null; visit.admitted = false; state.dress = 'own'; state.challenge = null; state.help = null;
    const {departure, ...closed} = record;
    record = closed;
  }
  if (inside && !previous?.inside && !resumingCreep) {
    record = {...record, visits: record.visits + 1, lastVisitSitting: sitting, lastSitting: sitting};
    Object.assign(state, {used: {}, vouched: {}, failed: {}, people: {}, bribe: false, noticed: false, newLad: false, cartChecked: false, cargoChecked: false, caught: false});
  }
  if (!inside && previous?.bell?.remaining > 0) {
    const remaining = Math.max(0, previous.bell.remaining - dt);
    state.bell = {remaining, shout: previous.bell.shout};
    if (!remaining) {
      record.lamps = 3;
      events.push({type: 'wallTownBellStopped'});
    }
  } else if (!inside) state.bell = null;
  state.inside = !!inside;
  record.lamps = townAskTomorrow(record, world.ledger.night, view.daySeconds ?? view.clockSec ?? 0, inside);
  let keptResult;
  if (inside && context.keptActions && (!record.bell.pen || record.bell.pen.stage === 'creep') && !previous?.bell?.hidden && !previous?.bell?.inPen) {
    const result = context.keptActions(record, state);
    keptResult = result;
    record = result.record;
    for (const [index, entry] of result.actions.entries())
      action(entry, 'kept/' + (view.daySeconds ?? context.seconds) + '/' + index);
    requests.push(...result.requests);
    events.push(...result.events);
  }
  if (inside) {
    let shout = null, caught = false;
    const part = view.partOfDay ?? 'day', place = townPlace(town, feet);
    const people = scheduled.map(row => ({...row, ...(context.townPeople?.find(p => p.id === row.id) ?? {})}));
    const penHeld = record.bell.pen && record.bell.pen.stage !== 'creep';
    const seenBy = (penHeld || state.bell?.hidden || state.bell?.inPen ? [] : people).filter(row => townSees(row, feet, {town, grid: view.peopleGrid, part,
      inLamp: near(feet, town.spots.bell) <= 15 || people.some(p => p.lamp && near(feet, p.position ?? p.target) <= 15)}));
    const desired = view.wallTownDress;
    const chairDuty = townDunkOnDuty(record.asks, world.ledger.night, (view.daySeconds ?? view.clockSec ?? 0) + (visit.darkSeconds ?? 0));
    const currentDress = visit.tag && visit.tag.hung !== false ? 'tag' : state.dress;
    if (TOWN_DRESSES.includes(desired) && desired !== currentDress && (desired !== 'tag' || visit.tag) && !seenBy.length && (!view.wallTownDressRestricted || view.wallTownDressSheltered)) {
      state.dress = desired;
      if (visit.tag) visit.tag = {...visit.tag, hung: desired === 'tag'};
      cue('dress');
    }
    const dress = chairDuty ? 'armband' : visit.tag && visit.tag.hung !== false ? 'tag' : state.dress;
    state.worn = dress;
    for (const entry of view.jobEvents ?? []) if (entry.type === 'wallTownAction' &&
        typeof entry.id === 'string' && /^[a-z0-9/-]+$/.test(entry.id) && !state.used[entry.id]) {
      state.used[entry.id] = true; action(entry, entry.id);
      if (entry.kind === 'kind-child') for (const [id, notice] of Object.entries(state.people))
        if (townChild(id)) state.people[id] = {...notice, step: 0, report: 0, passed: true};
    }
    const selected = (view.jobEvents ?? []).find(e => e.type === 'talkChoice' && e.scene === state.challenge?.scene);
    const helpChoice = (view.jobEvents ?? []).find(e => e.type === 'talkChoice' && e.scene === state.help?.scene);
    if (state.help && helpChoice) {
      const person = state.help.person;
      if (['look', 'shop'].includes(helpChoice.id)) {
        state.people[person] = {...state.people[person], step: 0, passed: true};
        if (helpChoice.id === 'shop') events.push({type: 'wallTownHelpShop', person});
      }
      state.help = null;
    } else if (state.help && (view.jobEvents ?? []).some(e =>
      ['openTalkClosed', 'openTalkSkipped'].includes(e.type) && e.scene === state.help.scene)) {
      state.people[state.help.person] = {...state.people[state.help.person], spoken: false};
      state.help = null;
    }
    if (selected && state.challenge) {
      const id = state.challenge.person, npc = state.people[id] ?? {};
      if (selected.id === 'bribe' && !state.bribe && !['spanner', 'chain'].includes(id) && record.trade?.basket.scrap >= 5) {
        state.bribe = true; state.people[id] = {...npc, step: 0, passed: true};
        record = {...record, trade: {...record.trade, basket: {...record.trade.basket, scrap: record.trade.basket.scrap - 5}}}; cue('bribe');
      } else if (selected.id === townAnswer(world.seed, record.visits, record.lamps)) {
        state.people[id] = {...npc, step: 0, passed: true}; cue('answer');
        if (id === 'spanner' && !record.asks.said.includes('spanner-right')) {
          record.asks.said.push('spanner-right');
          say(id, TOWN_ASK_WORDS['spanner-right'], 'spanner/right');
        }
        if (dress === 'jacket') { action({kind: 'challenge-passed', person: id}, 'pass-' + id); state.newLad = true; }
      } else if (selected.id !== 'leave') {
        state.people[id] = {...npc, step: 3}; state.failed[id] = dress;
      }
      state.challenge = null;
    }
    if ((view.jobEvents ?? []).some(e => ['openTalkClosed', 'openTalkSkipped'].includes(e.type) && e.scene === state.challenge?.scene)) state.challenge = null;
    const running = view.fighter?.locomotion === 'sprint' || view.fighter?.sprinting === true || view.fighter?.running === true;
    const carrying = view.wallTownCarrying === true || !!view.carrying || !!record.kept?.cargo.length || record.asks.bonnet === 'carried';
    const shot = Number.isFinite(view.wallTownShot) && view.wallTownShot !== previous?.shot;
    const blasts = view.wallTownBlasts ?? [];
    const bang = shot || blasts.some(id => !(previous?.blasts ?? []).includes(id));
    state.shot = view.wallTownShot; state.blasts = blasts;
    const noise = view.wallTownNoise ?? (bang ? 'bang' : running ? 'run' : !view.onFoot && Math.abs(view.player?.speed ?? 0) > 1 ? 'engine' : null);
    const receivingTrader = view.onFoot && visit.gateArrival && !state.bell?.remaining && !view.weaponDrawn && !running && !bang;
    const marketTrack = view.onFoot && place === 'gate-yard' && onTownMarketTrack(town, feet);
    for (const person of penHeld || state.bell?.inPen || state.bell?.hidden || visit.escort || receivingTrader ? [] : people) {
      const id = person.id, group = townGroup(id), groupWord = words[group] ?? 'Strangers';
      const old = state.people[id] ?? {}, position = person.position ?? person.target;
      const visible = seenBy.some(p => p.id === id);
      const resting = visit.trade?.loft && place === 'bar' && feet.y >= town.floor + 3;
      const guard = townGuard(id);
      const mindsWeapon = view.weaponDrawn && groupWord !== 'Sworn';
      const armed = visible && !resting && mindsWeapon && guard;
      const memory = record.memories[id] ?? {word: 'Never met'};
      const questions = townQuestions({dress, place, part, distance: near(position, feet), running, carrying,
        memory, groupWord, guard, marketTrack, knowsFace: id === 'lug' && !!world.open.home?.raids?.lost});
      const approaching = old.step === 2 && !old.spoken && visible && !questions.sure && !townChild(id) && !armed &&
        (!old.friendlyApproach || questions.friendlyApproach);
      const notice = stepTownNotice(id === 'chain' && state.cargoChecked ? {...old, step: 3} : old, {visible: visible && !resting, heard: person.awake && townHears(noise, near(position, feet), visit.bandPlaying),
        questions, armed, wary: groupWord === 'Wary', protected: !townNamed(id) && ['Friendly', 'Sworn'].includes(groupWord)}, approaching ? 0 : dt);
      notice.friendlyApproach = questions.friendlyApproach;
      if (visible && !notice.passed && !state.bell?.shout && dress === wallTownDrawingDress(record)) notice.step = Math.max(1, notice.step);
      if (id === 'chain' && state.cargoChecked) notice.step = 3;
      if (id === 'spanner' && record.asks.progress.spanner === 'done') { notice.bell = false; notice.step = Math.min(1, notice.step); }
      if (townChild(id) && old.tell && !old.reported && !old.passed) notice.step = 3;
      if (!guard && mindsWeapon && near(position, feet) <= ARMED_RETREAT_RANGE &&
          person.task !== 'sleep' && person.awake) {
        if (!old.retreat && visible && !resting) {
          notice.retreat = armedRetreat(person, feet, view.peopleGrid);
          armedWarning('ratchet', id, state.armedWarnings, requests, events);
        }
      } else if (notice.retreat) delete notice.retreat;
      state.people[id] = notice;
      if (notice.step < 3) {
        notice.bell = false;
        delete notice.shout;
        delete notice.reachedBell;
      }
      if (notice.step === 3 && old.step !== 3) state.noticed = true;
      if (notice.step > old.step || !old.step && notice.step) cue(notice.step >= 3 ? townChild(id) ? 'child' : 'sure' : 'look');
      const walkOut = !armed && notice.step >= 2 && near(position, feet) <= 2.5 && guard && dress === 'own' &&
        place === 'market' && ['day', 'dawn'].includes(part) && !['Friendly', 'Sworn'].includes(words['ratchet-market']);
      if (walkOut && !visit.escort) { townMarketEscort(visit, requests); notice.step = 0; notice.passed = true; notice.spoken = true; state.caught = true; }
      if (!armed && !notice.retreat && !keptResult?.ownsUse && !state.bell?.remaining && !state.bell?.menu && notice.step === 2 && near(position, feet) <= 2.5 && !townChild(id) && !notice.passed && !notice.spoken && !state.challenge && !state.help && !visit.talk && !visit.trade?.menu && !view.homeTalking) {
        notice.spoken = true;
        if (questions.friendlyApproach) {
          const scene = 'ratchet/help/' + id, speaker = townSpeaker(id);
          const choices = [{id: 'look', words: 'Just looking.'}];
          if (TOWN_SHOPS.some(shop => shop.person === id && shop.group === TOWN_GROUPS[0]))
            choices.push({id: 'shop', words: 'What have you got?'});
          state.help = {person: id, scene};
          requests.push({type: 'talk', id: scene, person: id, speaker, scene: {
            lines: [{speaker, words: 'Can I help you?'}], choices}});
          cue('challenge');
        } else if (group === TOWN_GROUPS[3]) {
          const scene = 'ratchet/challenge/' + id;
          state.challenge = {person: id, scene}; cue('challenge');
          requests.push({type: 'talk', id: scene, person: id, speaker: townSpeaker(id), scene: {
            lines: [{speaker: townSpeaker(id), words: id === 'spanner' && !record.memories.spanner ? TOWN_ASK_WORDS['spanner-greet'] : TOWN_ASK_WORDS.guard}], choices: [
              ...[...TOWN_ANSWERS, ...(record.lamps >= 2 ? ['Count your crates'] : [])].map(words => ({id: words, words})),
              ...(!state.bribe && !['spanner', 'chain'].includes(id) && record.trade?.basket.scrap >= 5 ? [{id: 'bribe', words: 'Hold out five scrap.'}] : []),
            ]}});
        } else say(id, group === TOWN_GROUPS[1] ? TOWN_ASK_WORDS.worker : 'Can I help you?', 'help/' + id);
      }
      // Friends speak for him once each visit. Sworn people never go for a bell.
      if (notice.step >= 2 && !armed) {
        const friend = people.find(p => record.memories[p.id]?.word === 'A friend' && !state.vouched[p.id] &&
          near(p.position ?? p.target, feet) <= 12 && townClearView(p.position ?? p.target, feet, town, view.peopleGrid));
        if (friend) {
          state.vouched[friend.id] = true; notice.step = 0; notice.passed = true;
          say(friend.id, "That one's with me", 'friend/' + friend.id); cue('friend');
        }
      }
      if (notice.step === 3) {
        if (townChild(id)) {
          notice.report = (old.report ?? 0) + dt;
          const adult = people.filter(p => !townChild(p.id) && p.awake).sort((a, b) => near(a.position ?? a.target, position) - near(b.position ?? b.target, position))[0];
          notice.tell = adult?.id;
          if (notice.report >= 15 && adult && !notice.reported) {
            notice.reported = true;
            state.people[adult.id] = {...state.people[adult.id], step: 3};
            say(id, TOWN_ASK_WORDS.child, 'child/' + id);
            events.push({type: 'wallTownChildTold', person: id, adult: adult.id});
          }
        } else if (groupWord !== 'Sworn') {
          if (!notice.shouted) {
            say(id, armed ? 'That person has a weapon!' : TOWN_ASK_WORDS['guard-sure'], 'sure/' + id);
            notice.shouted = true;
          }
          if (guard) {
            // All guards share one alarm for this draw, even if they notice at different times.
            if (armed && !state.armedAlarm) {
              shout ??= {...position};
              state.armedAlarm = true;
            }
            if (near(position, feet) <= 2.5 && !visit.escort) {
              if (place === 'market' && ['day', 'dawn'].includes(part) && !visit.tag) townMarketEscort(visit, requests);
              else caught = true;
              state.caught = true;
            }
          } else {
            notice.bell = true;
            notice.shout ??= {...position};
            if (!keptResult?.ownsUse && !state.bell?.remaining && !state.challenge && !view.homeTalking && view.interact && !state.stopHeld &&
                near(position, feet) < 3 && near(position, town.spots.bell) >= 1.5 &&
                !state.bribe && id !== 'spanner' && record.trade?.basket.scrap >= 5) {
              const scene = 'ratchet/stop-runner/' + id;
              state.challenge = {person: id, scene};
              requests.push({type: 'talk', id: scene, person: id, speaker: id, threadPriority: true,
                scene: {lines: [], choices: [{id: 'bribe', words: 'Hold out five scrap.'}, {id: 'leave', words: 'Leave.'}]}});
            }
          }
          const atBell = notice.bell && near(position, town.spots.bell) < 1.5;
          notice.bellWait = atBell ? (notice.bellWait ?? 0) + dt : 0;
          if (atBell && !notice.reachedBell && (!record.kept?.spoiled.includes('wrench') || notice.bellWait >= 10)) {
            notice.reachedBell = true; shout ??= notice.shout; events.push({type: 'wallTownBellReached', person: id});
          }
        }
      }
    }
    state.stopHeld = !!view.interact;
    const gateGuardAway = view.wallTownGateGuardAway ?? !people.some(person => townGuard(person.id) &&
      person.awake && near(person.position ?? person.target, town.spots['guard-gate']) <= 6);
    const bell = stepTownBell(state.bell, record, {...context, words, feet, place, part, dress, gateGuardAway,
      useBusy: !!visit.talk || !!visit.escort || !!visit.trade?.menu || !!keptResult?.state.work,
      chainTag: !!visit.tag && !visit.tag.owned && visit.tag.hung !== false,
      entered: !previous?.inside, seen: seenBy.length > 0, trigger: bang || noise === 'bang' && previous?.noise !== 'bang' ? feet : shout, caught}, dt);
    state.noise = noise;
    waitSeconds = bell.waitSeconds ?? 0;
    if (bell.started) {
      state.search = null;
      state.noticed = true;
    }
    if (bell.caught) {
      state.caught = true;
      if (visit.tag && !visit.tag.owned) {
        visit.tag = null;
        visit.admitted = false;
        if (state.dress === 'tag') state.dress = 'own';
        if (state.worn === 'tag') state.worn = state.dress;
      }
    }
    state.bell = bell.state;
    record = bell.record;
    const menu = bell.requests.find(row => row.id === 'ratchet/escape');
    if (menu && keptResult) {
      const keptMenu = requests.find(row => row.id === 'ratchet/kept');
      const keptChoices = (keptMenu?.scene.choices ?? []).filter(row => row.id !== 'leave' && !row.id.startsWith('talk/'));
      menu.scene.choices = [
        ...keptResult.conversations.map(row => ({...row, id: 'kept/' + row.id})),
        ...menu.scene.choices.filter(row => row.id !== 'leave'),
        ...keptChoices.map(row => ({...row, id: 'kept/' + row.id})), {id: 'leave', words: 'Leave.'},
      ];
      if (keptMenu?.scene.amounts) {
        menu.scene.amounts = keptMenu.scene.amounts.map(row => ({...row, id: 'kept/' + row.id}));
        menu.scene.amountsAfterChoices = true;
        menu.scene.walking = false;
      }
      keptResult.state.menu = true;
    }
    if (bell.requests.some(row => row.type === 'talk')) {
      for (let index = requests.length - 1; index >= 0; index--)
        if (requests[index].type === 'talk') requests.splice(index, 1);
    }
    if (bell.requests.some(request => request.type === 'talk')) {
      state.challenge = null;
      state.help = null;
    }
    requests.push(...bell.requests);
    choices.push(...bell.choices);
    events.push(...bell.events);
    state.place = place;
  }
  if (state.bell?.remaining > 0 || record.lamps >= 3 && view.partOfDay === 'dark') {
    const people = scheduled.map(row => ({...row, ...(context.townPeople?.find(p => p.id === row.id) ?? {})}));
    const route = townSearchRoute(town);
    const search = {...state.search, index: state.search?.index ?? townSearchStart(route, state.bell?.shout), dwell: state.search?.dwell ?? 0};
    const stop = route[search.index % route.length];
    if (stop) {
      Object.assign(search, stop, {adjacentAt: route[(search.index + (stop.inspect ? route.length - 1 : 1)) % route.length].at, climb: stop.climb ?? null, building: stop.building ?? null, inspect: !!stop.inspect});
      const arrived = people.filter(p => ['ratchet-stores-guard', 'ratchet-lamp-guard'].includes(p.id) &&
          near(p.position ?? p.target, search.at) < (stop.inspect ? 2 : 1.5) &&
          Math.abs((p.position ?? p.target).y - search.at.y) < (stop.climb ? .1 : 1) && (!stop.climb || !p.townClimb));
      search.dwell = arrived.length === 2 ? search.dwell + dt : 0;
      if (!state.bell?.hidden && stop.inspect && arrived.length === 2 && (town.roomAt(feet)?.id === stop.building || view.wallTownHiddenDoor === stop.building) && !search.found) {
        search.found = true; state.noticed = true; events.push({type: 'wallTownHidingFound', building: stop.building});
        cue('sure');
        for (const p of arrived) state.people[p.id] = {...state.people[p.id], step: 3};
      }
      if (arrived.length === 2 && (!stop.inspect || search.dwell >= 5)) { search.index++; search.dwell = 0; search.found = false; }
    }
    state.search = search;
  } else state.search = null;
  if (inside && record.lamps >= 2 && (!state.cartChecked || record.kept?.cargo.length && !state.cargoChecked) && near(feet, town.spots['guard-gate']) < 4 && visit.tag) {
    state.cartChecked = true;
    if (record.kept?.cargo.length) {
      state.cargoChecked = true;
      state.people.chain = {...state.people.chain, step: 3, passed: false};
      state.noticed = true;
    }
    events.push({type: 'wallTownCartChecked', person: 'chain'}); cue('look');
  }
  const overhear = inside && view.onFoot && !state.bell?.remaining && !state.search && !record.bell.pen && (['bar', 'market'].includes(state.place) && near(feet, {x: town.origin.x + 160, z: town.origin.z - 18}) <= 5 ||
    near(feet, {x: town.origin.x + 26, z: town.origin.z - 16}) <= 5);
  state.listen = overhear ? (previous?.listen ?? 0) + dt : 0;
  const answer = townAnswer(world.seed, record.visits, record.lamps);
  const heardId = 'answer/' + record.visits + '/' + answer;
  if (state.listen >= 3 && state.heardAnswer !== answer && !record.trade?.heard.includes(heardId)) {
    if (record.trade) record = {...record, trade: {...record.trade, heard: [...record.trade.heard, heardId]}};
    state.heardAnswer = answer; say('ratchet-back-guard', answer, 'answer/' + record.visits + '/' + record.lamps); cue('answer');
  }
  if (inside) record = {...record, departure: {tag: !!visit.tag && !visit.tag.owned, failed: {...state.failed}, caught: !!state.caught,
    noticed: !!state.noticed, newLad: !!state.newLad}};
  if (record.lamps !== beforeLamps) cue(record.lamps > beforeLamps ? 'lampUp' : 'lampDown');
  state.lamps = record.lamps;
  if (JSON.stringify(record) !== JSON.stringify(world.open.wallTown)) choices.push({id: 'ratchet/record', effects: [{type: 'wallTown', record}]});
  return {state, choices, events, requests, waitSeconds, ownsUse: !!(state.challenge || state.help || state.bell?.menu || state.bell?.inPen ||
    state.bell?.hidden || record.bell.pen || requests.some(row => row.type === 'talk'))};
}

export function townNoticeTarget(person, notice, town, driver, people) {
  if (!notice?.step) return person.target;
  if (townChild(person.id)) {
    if (notice.step === 3 && notice.tell) return people.find(p => p.id === notice.tell)?.position ?? person.target;
    if (!driver) return person.target;
    const at = person.position ?? person.target, d = near(at, driver);
    const index = person.id === 'jinx' ? 0 : Number(person.id.split('-').at(-1));
    const spacing = 4 + index * 1.2;
    return d > spacing ? {...driver, x: driver.x + (at.x - driver.x) / d * spacing,
      z: driver.z + (at.z - driver.z) / d * spacing, task: 'walk'} : {...at, task: 'stand'};
  }
  if (notice.bell) return {...town.spots.bell, task: 'walk'};
  if (notice.step >= 2 && driver) return near(person.position ?? person.target, driver) > 2 ? {...driver, task: 'walk'} : {...(person.position ?? person.target), task: 'stand'};
  return {...(person.position ?? person.target), task: 'stand'};
}
