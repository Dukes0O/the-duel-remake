import {townClearLine} from './foot-reach.js';
import {nearbyTownAsk, settleDunkDuty, townDunkOnDuty} from './wall-town-asks-rule.js';
import {WALL_TOWN_PEOPLE} from './content/wall-town-people.js';
import {townGuard, townSees} from './wall-town-notice-rule.js';

export const KEPT_BUILDINGS = Object.freeze(['armoury', 'show-night-box', 'loot-store', 'counting-house', 'house-of-doors']);
export const KEPT_CUES = Object.freeze({
  lift: 'open.routine.home', setDown: 'open.encounter.leave', bars: 'open.pen.chain',
  sheet: 'home.fence.hammer', lock: 'open.pen.chain', door: 'open.door',
  tyres: 'open.wash', tap: 'open.wash', lead: 'open.pen.chain', find: 'open.talk.hail',
});

// Later cards grant these facts. They use the same ownership and spoil rules.
export const WALL_ASKS_KEPT = Object.freeze({
  dunkChair: 'dunk-chair', tappetApron: 'tappet-apron', gasketApron: 'gasket-apron', tappetPin: 'tappet-pin',
});
export function grantTownKeptAsk(kept, ask) {
  if (!Object.values(WALL_ASKS_KEPT).includes(ask)) return kept;
  const reward = ask === WALL_ASKS_KEPT.dunkChair ? 'armband' : 'apron';
  return {...kept, found: [...new Set([...kept.found, ask])],
    dresses: ask === WALL_ASKS_KEPT.tappetPin ? kept.dresses : [...new Set([...kept.dresses, reward])],
    keys: ask === WALL_ASKS_KEPT.dunkChair ? [...new Set([...kept.keys, 'armoury'])] : kept.keys};
}

const near = (a, b, radius = 2.3) => a && b && Math.abs(a.y - b.y) < 1.6 && Math.hypot(a.x - b.x, a.z - b.z) <= radius;
const local = (town, x, z, rise = 0) => ({x: town.origin.x + x, z: town.origin.z + z, y: town.floor + rise});
const day = part => part === 'day' || part === 'dawn';
export function townDressShelter(town, feet) {
  if (!feet || !town.ways) return false;
  if (town.roomAt(feet)?.id === 'ratchet/wash-house') return true;
  return town.ways.some(way => ['door', 'board', 'sheet', 'bars'].includes(way.kind) && near(feet, way.inside, 1.8)) ||
    ['tunnel-door-1', 'tunnel-door-2', 'tunnel-door-3'].some(id => {
      const mouth = town.spots[id];
      return mouth && feet.y < mouth.y - .8 && Math.hypot(feet.x - mouth.x, feet.z - mouth.z) <= 2;
    });
}

export function townKeptWay(way, kept, dress) {
  const id = way.building.slice(8);
  if (way.kind === 'bars') return {seconds: 8, cue: 'bars', label: 'work the loose bars out'};
  if (way.kind === 'sheet') return dress === 'apron' ? {seconds: 12, cue: 'sheet', label: 'pull the four nails'} : null;
  if (way.id.endsWith('/iron-door') || way.id.endsWith('/padlocked-door'))
    return kept.keys.includes(id) ? {seconds: 0, cue: 'lock', label: 'unlock the padlock'} : null;
  return {seconds: 0, cue: 'door', label: 'open the ' + (way.side === 'roof' ? 'hatch' : way.kind)};
}

function countRow(kept, when, night, visit) {
  let row = kept.counts.find(row => row.when === when && row.night === night);
  if (!row) {
    row = {when, night, visit, missing: false, stacks: []};
    kept.counts.push(row);
  }
  return row;
}

export function settleTownCounts(kept, night, seconds) {
  const due = row => row.night < night || row.night === night && (row.when === 'morning' || seconds >= 540);
  const ready = kept.counts.filter(due);
  kept.counts = kept.counts.filter(row => !due(row));
  const counts = new Map();
  for (const row of ready) {
    const key = row.night + '/' + row.when;
    const count = counts.get(key) ?? {missing: false, stacks: []};
    count.missing ||= row.missing;
    count.stacks.push(...row.stacks);
    counts.set(key, count);
  }
  // Older saves can have several rows for the same morning.
  return [...counts.values()]
    .filter(({missing, stacks}) => missing || stacks.length > 2 || new Set(stacks).size < stacks.length)
    .map(() => ({kind: 'counted-missing'}));
}

export function takeTownFirework(kept, stack, night, visit) {
  if (!kept.fireworks[stack]) return false;
  kept.fireworks[stack]--;
  const row = countRow(kept, 'morning', night + 1, visit);
  row.missing ||= row.stacks.length >= 2 || row.stacks.includes(stack);
  row.stacks.push(stack);
  kept.cargo.push('fireworks');
  return true;
}

export const CAMP_CRATES = Object.freeze(['glasshouse', 'mall-road']);
const CAMP_MARKS = Object.freeze({glasshouse: 'the Glasshouse’s', 'mall-road': 'the Mall Road’s'});
export function townFixtureOwner(id) {
  if (id === 'wrench') return 'ratchet/bell';
  if (id === 'hook') return 'ratchet/hook-crane';
  if (id.startsWith('lead/') || id.startsWith('pin/')) return 'ratchet/buggy-line/buggy-' + id.split('/')[1];
  if (id === 'apron') return 'ratchet/buggy-line/apron-1';
}
export const TOWN_KEPT_FIXTURES = Object.freeze([
  ['apron', 'Take the works apron and tool.', 132, -64.5],
  ['jacket', 'Take the jacket from the washing line.', 34, -53],
  ['bikes', 'Let down the bike tyres.', 148, -35, 0, 5],
  ['fuel', 'Open the fuel tap.', 160, -65, 0, 2],
  ['hook', 'Pull the Hook’s chain pin.', 167, -59, 0, 2],
  ['wrench', 'Take the bell wrench.', 103, -10, 0, 2],
  ...Array.from({length: 6}, (_, i) => ['lead/' + (i + 1), 'Pull the lead on buggy ' + (i + 1) + '.', 122 + i * 5.1, -59, 0, 10]),
  ...Array.from({length: 6}, (_, i) => ['pin/' + (i + 1), 'Pull the pin on buggy ' + (i + 1) + '.', 122 + i * 5.1, -59, 0, 3]),
]);
const FIND_WORDS = Object.freeze({
  map: 'The rings mark Sump’s Gate and the Pocket. Both are on your map.',
  chalk: 'The children drew your tower. Under it they wrote DO NOT RAID. IT BITES.',
  arch: 'Daylight comes round the blocked arch. There is a fourth line.',
  hatch: 'The roof hatch is rusted but unlocked. You can open it from here.',
  doors: 'Three doors open. The third leads to a slide down to the street.',
  ladder: 'The ladder leads up into the loot store.',
});

export function stepWallTownKept(previous = {}, record, notice, visit, context, scheduled, dt) {
  const {world, view} = context, town = view.wallTown;
  const feet = view.onFoot && view.fighter?.position;
  const part = view.partOfDay ?? 'day', night = world.ledger.night;
  const seconds = view.daySeconds ?? view.clockSec ?? 0;
  let next = {...record, kept: structuredClone(record.kept)};
  const kept = next.kept, actions = settleTownCounts(kept, night, seconds);
  next = settleDunkDuty(next, night, actions.length > 0);
  const broomStarted = next.asks.dunkPlace === 'broom' && record.asks.dunkPlace !== 'broom';
  const state = {...previous};
  const requests = [], events = [], effects = [];
  const cue = name => events.push({type: 'homeCue', cue: KEPT_CUES[name]});
  if (broomStarted) events.push({type: 'homeCue', cue: 'open.wash'});
  const say = (id, text) => requests.push({type: 'say', speaker: 'you', lineId: 'ratchet/kept/' + id, text});
  const move = place => requests.push({type: 'threadFootPosition', place, townKept: true});
  const find = (id, words = FIND_WORDS[id]) => {
    if (kept.found.includes(id)) return;
    kept.found.push(id);
    say(id, words);
    cue('find');
  };
  const handAt = (at, radius, owner) => near(feet, at, radius) && townClearLine(view, feet, at, owner);
  const room = town.roomAt(feet);
  const roomId = room?.id.slice(8);
  const chairDuty = townDunkOnDuty(next.asks, night, seconds + (visit.darkSeconds ?? 0));
  const dress = chairDuty ? 'armband' : visit.tag && visit.tag.hung !== false ? 'tag' : notice.dress;
  const availableKept = !chairDuty && kept.found.includes(WALL_ASKS_KEPT.dunkChair) && !kept.keys.includes('loot-store')
    ? {...kept, keys: kept.keys.filter(id => id !== 'armoury')} : kept;
  const people = scheduled.map(row => ({...row, ...(context.townPeople?.find(person => person.id === row.id) ?? {})}));
  const witnesses = () => people.filter(person => townSees(person, feet, {town, grid: view.peopleGrid, part,
    inLamp: people.some(guard => guard.lamp && near(feet, guard.position ?? guard.target, 15))}));
  const seen = kind => {
    witnesses().forEach((person, index) => actions.push({
      kind: index ? 'caught-in-the-act' : kind, person: person.id, memory: 'The one who did it',
    }));
  };

  const choices = [], amounts = [];
  const offer = (id, words, run, hold = 0) => choices.push({id, words, run, hold});
  const ways = (town.ways ?? []).filter(way => KEPT_BUILDINGS.includes(way.building.slice(8)));
  for (const way of ways) {
    const opening = kept.openings[way.id];
    const finder = way.id.endsWith('/roof-hatch');
    const fromInside = room?.id === way.building && handAt(way.inside, 2.8);
    const fromOutside = handAt(way.side === 'roof' ? {...way.at, x: way.at.x + 1.85} : way.outside, 2.8);
    if (finder && fromOutside) find('hatch');
    const onRound = person => {
      const at = person.position ?? person.target;
      return townGuard(person.id) && person.awake && person.lamp && at &&
        Math.abs(at.y - (way.side === 'roof' ? town.floor : way.at.y)) < 2 &&
        Math.hypot(at.x - way.at.x, at.z - way.at.z) <= (way.side === 'roof' ? 8 : 5);
    };
    if (opening === 'open' && people.some(onRound)) {
      kept.openings[way.id] = 'found';
      actions.push({kind: 'kept-open'});
    }
    if (!fromInside && !fromOutside) continue;
    const id = way.id.slice(8), needs = townKeptWay(way, availableKept, dress);
    if (opening) {
      offer('pass/' + id, 'Go through the opening.', () => move(fromInside
        ? way.side === 'roof' ? {...way.at, x: way.at.x + 1.85} : way.outside : way.inside));
      offer('close/' + id, 'Close the opening behind you.', () => {delete kept.openings[way.id]; cue('door');}, 2);
    } else if (needs) offer('open/' + id, 'Use this way to ' + needs.label + '.', () => {
      kept.openings[way.id] = 'open';
      cue(needs.cue);
      move(fromInside ? way.side === 'roof' ? {...way.at, x: way.at.x + 1.85} : way.outside : way.inside);
    }, needs.seconds);
  }

  if (roomId === 'sump-shack' && feet.y < room.floor + 1.5) {
    if (!kept.found.includes('map')) {
      find('map');
      for (const site of ['sumps-gate', 'the-pocket']) effects.push({type: 'find', site});
    }
  }
  if (roomId === 'rattlings-den') find('chalk');
  if (roomId === 'flat-tyre' && feet.y < town.floor - 1) find('arch');
  if (roomId === 'house-of-doors') {
    find('doors');
    if (handAt(local(town, 135, 67, 8), 3, 'ratchet/house-of-doors/spare-keys') && !kept.keys.includes('loot-store'))
      offer('keys', 'Take the spare keys from the wall.', () => {
        kept.keys = [...new Set([...kept.keys, 'armoury', 'loot-store'])];
        cue('lock');
      });
  }
  if (kept.found.includes('doors') && roomId === 'house-of-doors' && handAt(local(town, 144, 68, 8), 3)) {
    offer('slide', 'Slide down to the street.', () => move(local(town, 145, 59)));
  }
  if (handAt(local(town, 36, 27, -4), 2) || handAt(local(town, 66, 28), 2) && roomId === 'loot-store') {
    find('ladder');
    offer('ladder', 'Climb the ladder by the drain.', () => move(feet.y < town.floor - 2
      ? local(town, 66, 28) : local(town, 36, 27, -4)));
  }

  const spinach = context.townSpinach > 0;
  const friend = view.wallTownFootFriend;
  const capacity = (spinach ? 2 : 1) + (friend ? 1 : 0);
  const space = () => next.asks.bonnet !== 'carried' && !kept.cargo.includes('whistler')
    ? Math.max(0, capacity - kept.cargo.length) : 0;
  const canCarry = space() > 0;
  const offerAmount = (id, words, limit, run) => amounts.push({id, words, limit, run});
  const take = (id, words, kind) => {
    if (canCarry && !kept.taken.includes(id)) offer(id, words, () => {
      kept.taken.push(id);
      kept.cargo.push(kind);
      cue('lift');
    });
  };
  if (roomId === 'show-night-box' && canCarry) {
    kept.fireworks.forEach((stock, stack) => {
      if (stock && handAt(local(town, stack < 5 ? 76.5 : 85.5, 46 + stack % 5 * 1.5), 2.7, 'ratchet/show-night-box/firework-stack-' + stack))
        offerAmount('fireworks/' + stack, 'Lift fireworks from stack ' + (stack + 1),
          () => Math.min(space(), kept.fireworks[stack]), amount => {
            for (let unit = 0; unit < amount; unit++) takeTownFirework(kept, stack, night, record.visits);
            cue('lift');
          });
    });
  }
  if (roomId === 'armoury' && kept.rockets && canCarry && handAt(local(town, 49.5, 44), 3))
    offerAmount('rockets', 'Lift crates of rockets', () => Math.min(space(), kept.rockets), amount => {
      kept.rockets -= amount;
      countRow(kept, 'morning', night + 1, record.visits).missing = true;
      for (let unit = 0; unit < amount; unit++) kept.cargo.push('rockets');
      cue('lift');
    });

  if (roomId === 'loot-store') {
    if (handAt(local(town, 65, 30.7), 3, 'ratchet/loot-store/own-tin-panels')) take('panels', 'Lift your tin panels.', 'panels');
    CAMP_CRATES.forEach((camp, index) => {
      if (handAt(local(town, 73, 23.8 + index * 2.6), 2.6))
        take('camp/' + camp, 'Lift the crate with ' + CAMP_MARKS[camp] + ' mark.', camp);
    });
  }
  const atWhistler = handAt(local(town, 138, 71, 11), 5, 'ratchet/house-of-doors/whistler');
  if (atWhistler && canCarry && !kept.cargo.length && !kept.taken.includes('whistler') && (spinach || friend))
    offer('whistler', 'Lower the Whistler on the rope.', () => {
      kept.taken.push('whistler');
      kept.cargo.push('whistler');
      move(local(town, 145, 59));
      cue('lift');
    });

  if (roomId === 'counting-house') {
    const markNoon = () => {countRow(kept, 'noon', night + (seconds >= 540 ? 1 : 0), record.visits).missing = true;};
    const readBook = () => find('book', world.open.home?.mule?.pell === 'home'
      ? 'Mr Pell reads a date, a camp and a payment on every line. The water company paid Sump to raid your fence, too.'
      : 'The book is full of columns you cannot follow. Take it to someone who reads accounts.');
    if (!kept.taken.includes('book') && handAt(local(town, 91.5, 25.5), 2.8, 'ratchet/counting-house/account-book')) {
      if (!kept.found.includes('book')) offer('read-book', 'Read the account book.', readBook);
      offer('take-book', 'Take the account book.', () => {kept.taken.push('book'); markNoon(); readBook(); cue('lift');});
    }
    if (!kept.taken.includes('scrap') && handAt(local(town, 96, 25.7), 2.8, 'ratchet/counting-house/scrap-box'))
      offer('scrap', 'Take sixty scrap from the box.', () => {
        kept.taken.push('scrap');
        markNoon();
        next.trade = {...next.trade, basket: {...next.trade.basket, scrap: (next.trade.basket.scrap ?? 0) + 60}};
        cue('lift');
      });
  }

  for (const [id, label, x, z, rise, hold] of TOWN_KEPT_FIXTURES) {
    if (!handAt(local(town, x, z, rise), 2, townFixtureOwner(id)) || kept.spoiled.includes(id) || kept.dresses.includes(id) ||
        id.startsWith('pin/') && !kept.found.includes(WALL_ASKS_KEPT.tappetPin)) continue;
    offer(id, label, () => {
      if (id === 'apron' || id === 'jacket') {
        kept.dresses.push(id);
        if (id === 'jacket') seen('washing-taken');
        cue('lift');
      } else {
        kept.spoiled.push(id);
        if (/^(lead|pin)\//.test(id)) seen('buggy-spoiled');
        if (id === 'fuel') kept.fuelNight = night;
        cue(id === 'fuel' ? 'tap' : id === 'bikes' ? 'tyres' : 'lead');
      }
    }, hold);
  }
  if (kept.fuelNight !== null && night > kept.fuelNight) {
    kept.fuelNight = null;
    if (!kept.spoiled.includes('fuel-empty')) kept.spoiled.push('fuel-empty');
    events.push({type: 'wallTownWant', goods: 'fuel', amount: 1});
  }

  const drain = handAt(local(town, 36, 79, -4), 2.5);
  const gate = handAt(town.spots['guard-gate'], 4) && day(part) && dress === 'tag';
  const send = amount => {
    const loads = kept.cargo.splice(0, amount);
    for (const kind of loads) kept.left[kind] = (kept.left[kind] ?? 0) + 1;
    cue('setDown');
  };
  if (kept.cargo.length && drain) offerAmount('send', 'Carry loads out through the drain', () => kept.cargo.length, send);
  else if (kept.cargo.length && gate && record.lamps === 1)
    offer('send', 'Take the load through the gate.', () => send(kept.cargo.length));

  const scene = 'ratchet/kept';
  const conversations = WALL_TOWN_PEOPLE.filter(person => nearbyTownAsk(next,
    {...visit, notice: {...notice, worn: dress}}, context, person.id, world.open.home))
    .map(person => ({id: 'talk/' + person.id, words: 'Talk to ' + person.name + '.',
      run: () => events.push({type: 'wallTownTalk', person: person.id})}));
  const hasThings = choices.length > 0 || amounts.some(row => row.limit() > 0);
  choices.unshift(...conversations);
  const selection = view.jobEvents?.find(e => e.type === 'talkChoice' && e.scene === scene);
  if (selection || view.jobEvents?.some(e => ['openTalkClosed', 'openTalkSkipped'].includes(e.type) && e.scene === scene))
    state.menu = false;
  let refresh = false;
  if (selection && previous.menu) {
    const row = amounts.find(row => row.id === selection.id);
    const amount = selection.amount ?? 1;
    if (row && Number.isSafeInteger(amount) && amount > 0 && amount <= row.limit()) row.run(amount);
    refresh = selection.stay === true;
    const option = choices.find(row => row.id === selection.id);
    if (option?.hold) {
      state.work = {id: option.id, elapsed: 0, armed: false};
      say('hold', 'Hold F here for ' + option.hold + ' seconds.');
    } else option?.run();
  }
  if (state.work) {
    const work = choices.find(row => row.id === state.work.id);
    if (!work || view.homeTalking) {
      if (!work) state.work = null;
    } else if (!view.interact) state.work = {...state.work, elapsed: 0, armed: true};
    else if (state.work.armed) {
      state.work = {...state.work, elapsed: state.work.elapsed + dt};
      if (state.work.elapsed >= work.hold) {
        work.run();
        state.work = null;
        say('finished', 'You finished. Look around before you move on.');
      }
    }
  } else if (refresh || !selection && !state.menu && !previous.held && view.interact && !view.homeTalking &&
      !visit.talk && !visit.trade?.menu && !visit.escort && !notice.challenge && hasThings) {
    state.menu = true;
    requests.push({type: 'talk', id: scene, speaker: 'you', scene: {lines: [],
      ...(amounts.length || refresh ? {walking: false,
        amounts: amounts.map(({id, words, limit}) => ({id, words, max: limit(), defaultMax: true}))} : {}),
      choices: [...choices.map(({id, words}) => ({id, words})), {id: 'leave', words: 'Leave.'}],
    }});
  }
  state.held = !!view.interact;
  state.carrying = kept.cargo.length > 0;
  return {record: next, state, actions, requests, events, effects,
    conversations: conversations.map(({id, words}) => ({id, words})),
    ownsUse: !!(state.menu || state.work || previous.work || selection)};
}
