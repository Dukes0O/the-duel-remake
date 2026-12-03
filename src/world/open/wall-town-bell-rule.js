import {gateOf, groundCentre, pieceInLand} from './home-rule.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';
import {CHAIN_OUT, SUMP_OPEN, SUMP_NO_DOOR, SUMP_PUMPKIN, SUMP_QUESTIONS, SUMP_ENDINGS, SPANNER_LIST} from './content/wall-town-bell.js';
import {townHidingLine, townSpannerHasList} from './wall-town-asks-rule.js';

export const TOWN_BELL_SECONDS = 300;
export const TOWN_BELL_CUES = {bell: 'wall.bell', chain: 'wall.gate.chain', taken: 'open.taken'};
const distance = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const point = (town, x, z, rise = 0) => ({x: town.origin.x + x, z: town.origin.z + z, y: town.floor + rise});
const surfacePoint = (town, x, z) => {
  const at = point(town, x, z);
  return town.depthAt ? {...at, y: scablandsActorHeightAt(at.x, at.z, at.y)} : at;
};
const line = (speaker, words) => ({speaker, words});
const option = (id, words) => ({id, words});
const PEN = 'ratchet/pen';
const EXIT = 'ratchet/escape';
export const TOWN_GATE_CHAIN = {x: -45, z: 29, halfWidth: 3.8};
export const townPenPlace = town => surfacePoint(town, 1, -24);
export const townPenChair = town => surfacePoint(town, 3, -25);

export function townGateChainRequest(town, chained) {
  const at = point(town, TOWN_GATE_CHAIN.x, TOWN_GATE_CHAIN.z);
  return {type: 'solids', id: 'ratchet/gate-chain', solids: chained ? [{
    id: 'ratchet/gate-chain', kind: 'gate', shape: 'box', x: at.x, z: at.z,
    base: town.spots?.['guard-gate']?.y ?? at.y, height: 1.12, halfX: .15, halfZ: TOWN_GATE_CHAIN.halfWidth,
  }] : []};
}

export const wallTownDrawingDress = record => record?.bell?.drawingDress ?? null;
export const wallTownPumpkinPassed = view => view.wallTownPumpkinPassed === true;
export const townRansom = scrap => Math.min(30, Math.floor(scrap / 10));

export function townMarketEscort(visit, requests) {
  visit.escort = {id: 'chain', leg: 0};
  requests.push({type: 'say', lineId: 'ratchet/chain-out', speaker: 'chain', text: CHAIN_OUT});
}

export function townSearchStart(route, shout) {
  if (!shout) return 0;
  let closest = Infinity, start = 0;
  for (const [index, stop] of route.entries()) {
    if (!stop.inspect) continue;
    const range = distance(stop.at, shout);
    if (range < closest) {
      closest = range;
      start = index;
    }
  }
  return start;
}

export function townPenOptions(record, words, view, ransomOnly = false) {
  const {bell, kept} = record;
  const options = [option('ransom', SUMP_ENDINGS.ransom[0])];
  if (ransomOnly) return options;
  options.unshift(...Object.entries(SUMP_QUESTIONS).filter(([id]) => !bell.questions.includes(id))
    .map(([id, [question]]) => option('ask/' + id, question)));
  if (bell.knownDoor && bell.questions.includes('tunnel') && view.wallTownTunnelTrade)
    options.push(option('tunnel', SUMP_ENDINGS.tunnel[0]));
  if (townSpannerHasList(record)) options.push(option('list', 'Read Spanner’s list'));
  options.push(option('silence', SUMP_ENDINGS.silence[0]));
  if (['Friendly', 'Sworn'].includes(words['ratchet-market']) && !bell.countedMissing &&
      kept.fireworks.reduce((sum, n) => sum + n, 0) + bell.fireworksBought === 40 && !kept.taken.some(id => ['whistler', 'rockets', 'book', 'scrap'].includes(id)))
    options.push(option('fireworks', SUMP_ENDINGS.fireworks[0]));
  return options;
}

export function stepTownBell(previous, record, context, dt) {
  const {world, view, feet, dress, words, place, part, seen, trigger, caught} = context;
  const town = view.wallTown, night = world.ledger.night;
  const state = {remaining: 0, ...previous};
  const requests = [], choices = [], events = [];
  const next = {...record, bell: structuredClone(record.bell)};
  const bell = next.bell;
  const home = world.open.home;
  const move = place => requests.push({type: 'threadFootPosition', place, townKept: true});
  const cue = id => events.push({type: 'homeCue', cue: TOWN_BELL_CUES[id]});
  const talk = (id, lines, options) => requests.push({type: 'talk', id, speaker: id === PEN ? 'sump' : 'you',
    threadPriority: true, scene: {lines, choices: options, autoAdvance: options.length === 0}});
  const south = view.wallTownDrainOutside ?? surfacePoint(town, 36, 112);
  const gate = surfacePoint(town, -58, 29);
  const pen = townPenPlace(town);
  const sendHome = () => {
    const fence = home?.pieces && gateOf(home);
    const at = fence ? pieceInLand(fence) : home?.pieces ? groundCentre(home) : gate;
    move({...at, y: scablandsActorHeightAt(at.x, at.z, at.y ?? town.floor)});
  };
  const spendHome = amount => {
    if (amount && home && home.scrap >= amount)
      choices.push({id: 'ratchet/pen/payment', effects: [{type: 'home', record: {...home, scrap: home.scrap - amount}}]});
  };
  const carry = () => {
    next.kept = {...next.kept, cargo: next.kept.cargo.slice()};
    return next.kept.cargo;
  };
  if (!state.hidden && bell.held.length && context.entered) {
    carry().push(...bell.held);
    bell.held = [];
  }
  const story = world.open.threads?.['burned-camp'];
  const prisoner = ['taken', 'left'].includes(story?.end) && story.cast?.camp === 'glasshouse' ? 'growers' : 'tinker';
  if (!bell.prisoner || bell.freed.includes(bell.prisoner) && !bell.freed.includes(prisoner))
    bell.prisoner = prisoner;

  const started = !state.inPen && !!trigger && state.remaining <= 0;
  if (started || state.remaining > 0 && seen && !state.hidden && !state.inPen) {
    state.remaining = TOWN_BELL_SECONDS;
    state.shout = started ? trigger : state.shout;
  } else state.remaining = Math.max(0, state.remaining - dt);
  if (started) {
    requests.push(townGateChainRequest(town, true));
    bell.night = night;
    bell.drawingDress = dress;
    next.lamps = 3;
    cue('bell');
    cue('chain');
    events.push({type: 'wallTownRidersMount'}, {type: 'wallTownFamiliesShut'});
  }
  if (previous?.remaining > 0 && state.remaining === 0) {
    next.lamps = 3;
    requests.push(townGateChainRequest(town, false));
    events.push({type: 'wallTownBellStopped'});
    if (state.hidden) {
      state.hidden = false;
      move(surfacePoint(town, -54, 29));
    }
  }
  if (state.hidden) {
    move(state.bed);
    return {state, record: next, choices, events, requests, started};
  }

  const sump = words => line('sump', words);
  const penOptions = () => townPenOptions(next, words, view, state.ransomOnly);
  const catchPlayer = () => {
    if (state.inPen) return;
    state.ransomOnly ||= state.creep;
    state.creep = false;
    state.inPen = true;
    bell.questions = [];
    bell.ending = null;
    carry().length = 0;
    next.trade = {...next.trade, basket: {...next.trade.basket, scrap: 0}};
    cue('taken');
    move(pen);
    const opening = bell.knownDoor ? SUMP_OPEN : [SUMP_NO_DOOR];
    talk(PEN, [...opening, ...(wallTownPumpkinPassed(view) ? [SUMP_PUMPKIN] : [])].map(sump), penOptions());
    state.friends = (view.wallTownParty ?? view.homeRaidParty ?? []).filter(id => id !== 'slack');
    events.push({type: 'wallTownFriendsTaken', people: state.friends});
  };

  const picked = scene => view.jobEvents?.find(event => event.type === 'talkChoice' && event.scene === scene)?.id;
  if (caught && view.onFoot) catchPlayer();
  if (state.inPen) {
    if (distance(feet, pen) > 2 && !requests.some(row => row.type === 'threadFootPosition')) move(pen);
    const id = picked(PEN);
    if (penOptions().some(row => row.id === id)) {
      if (id.startsWith('ask/')) {
        const question = id.slice(4);
        bell.questions.push(question);
        talk(PEN, [sump(SUMP_QUESTIONS[question][1])], penOptions());
      } else if (id === 'list') {
        talk(PEN, SPANNER_LIST.map(words => line('you', words)), penOptions());
      } else if (id === 'ransom') {
        spendHome(townRansom(home?.scrap ?? 0));
        bell.ending = id;
        state.inPen = false;
        if (bell.knownDoor) events.push({type: 'wallTownTunnelBlocked', door: bell.knownDoor});
        sendHome();
      } else if (id === 'tunnel') {
        bell.ending = id;
        state.inPen = false;
        events.push({type: 'wallTownTunnelTrade', door: bell.knownDoor});
        talk(PEN, [sump(SUMP_ENDINGS.tunnel[1])], []);
        sendHome();
      } else if (id === 'silence') {
        bell.ending = id;
        state.inPen = false;
        state.creep = true;
        move(surfacePoint(town, 11.8, -28));
        const friend = view.wallTownFinchAway || state.friends.includes('finch') ? 'slack' : 'finch';
        events.push({type: 'wallTownPenHelp', friend});
      } else {
        const max = Math.min(Math.floor((home?.scrap ?? 0) / 6), next.kept.fireworks.reduce((sum, n) => sum + n, 0));
        state.buying = true;
        talk('ratchet/fireworks', [sump(SUMP_ENDINGS.fireworks[1])],
          [...Array.from({length: max}, (_, index) => option(String(index + 1), String(index + 1) + (index ? ' crates' : ' crate'))),
            option('back', 'Back')]);
      }
    } else if (state.buying && picked('ratchet/fireworks')) {
      const count = Number(picked('ratchet/fireworks'));
      state.buying = false;
      if (Number.isSafeInteger(count) && count > 0 && count * 6 <= (home?.scrap ?? 0) &&
          count <= next.kept.fireworks.reduce((sum, n) => sum + n, 0) && penOptions().some(row => row.id === 'fireworks')) {
        spendHome(count * 6);
        const fireworks = next.kept.fireworks.slice();
        let left = count;
        for (let i = 0; i < fireworks.length && left > 0; i++) {
          const sold = Math.min(left, fireworks[i]);
          fireworks[i] -= sold;
          left -= sold;
        }
        next.kept = {...next.kept, fireworks, left: {...next.kept.left, fireworks: (next.kept.left.fireworks ?? 0) + count}};
        bell.fireworksBought += count;
        bell.ending = 'fireworks';
        state.inPen = false;
        move(gate);
      } else talk(PEN, [], penOptions());
    }
    if (state.inPen && !view.homeTalking && view.interact && !previous?.held && !requests.some(row => row.type === 'talk'))
      talk(PEN, [], penOptions());
    state.held = !!view.interact;
    return {state, record: next, choices, events, requests, started, caught};
  }

  const near = (x, z, range = 4) => distance(feet, point(town, x, z)) <= range;
  const group = {'market': 'ratchet-market', 'bar': 'ratchet-market', 'works': 'ratchet-works',
    'rows': 'ratchet-rows', 'gate-yard': 'ratchet-sumps-own'}[place];
  const sworn = words[group] === 'Sworn';
  const free = bell.prisoner && !bell.freed.includes(bell.prisoner);
  const key = bell.debtPaid || next.kept.keys.includes('pen');
  const noneCarried = next.kept.cargo.length === 0 && next.asks.bonnet !== 'carried' && !view.wallTownCarrying && !view.carrying;
  const options = [];
  const actions = new Map();
  const offer = (id, label, action) => { options.push(option(id, label)); actions.set(id, action); };
  const freePrisoner = () => {
    if (!free) return;
    bell.freed.push(bell.prisoner);
    choices.push({id: 'ratchet/pen/free/' + bell.prisoner, effects: [{type: 'word', person: 'ratchet-rows', by: 1}]});
  };
  if (view.onFoot && (state.remaining > 0 || state.creep || state.shout)) {
    if (near(36, 79) && feet.y < town.floor - 2) offer('drain', 'The drain', () => {
      if (state.creep && seen) { state.ransomOnly = true; catchPlayer(); return; }
      if (state.leading) freePrisoner();
      if (next.kept.cargo.length) {
        next.kept = {...next.kept, cargo: [], left: {...next.kept.left}};
        for (const kind of record.kept.cargo) next.kept.left[kind] = (next.kept.left[kind] ?? 0) + 1;
      }
      move(south);
    });
    if (near(-39, 29) && (state.remaining === 0 || context.gateGuardAway) && next.kept.cargo.length <= 1) {
      for (const vehicle of ['bike', 'buggy']) offer(vehicle, 'Leave on a Rat’s ' + vehicle, () => {
        bell.vehicle = vehicle;
        next.trade = {...next.trade, rides: {...next.trade.rides, [vehicle]: next.trade.rides[vehicle] + 1}};
        const cargo = carry().pop();
        if (cargo) next.kept.left = {...next.kept.left, [cargo]: (next.kept.left[cargo] ?? 0) + 1};
        move(gate);
        events.push({type: 'wallTownVehicleKept', vehicle, at: gate});
      });
    }
    if (place === 'market' && noneCarried && (view.homePowers?.jumpingBeans || next.trade.basket.jumpingBeans > 0))
      offer('wall', 'Over the east wall', () => {
        if (!view.homePowers?.jumpingBeans) next.trade = {...next.trade, basket: {...next.trade.basket, jumpingBeans: next.trade.basket.jumpingBeans - 1}};
        move(surfacePoint(town, 182, -23));
      });
    if (sworn && state.remaining > 0) offer('bed', 'Under a bed', () => {
      state.hidden = true;
      state.bed = feet;
      bell.held.push(...carry().splice(0));
    });
    if (state.remaining > 0 || state.creep) offer('hands', 'Hands in the air', catchPlayer);
  }
  if (view.onFoot && free && (town.roomAt ? town.roomAt(feet)?.id === 'ratchet/counting-house' : near(88, 29, 6)) && ['day', 'dawn'].includes(part) && bell.prisoner === 'tinker' && (home?.scrap ?? 0) >= 30)
    offer('debt', 'Pay the tinker’s debt (30 scrap)', () => {
      spendHome(30); bell.debtPaid = true; freePrisoner();
    });
  if (view.onFoot && free && (town.roomAt ? town.roomAt(feet)?.id === 'ratchet/chain-hut' : near(-34, 35, 4)) && !key) offer('key', 'Take the pen key', () => {
    next.kept = {...next.kept, keys: [...next.kept.keys, 'pen']};
  });
  if (view.onFoot && near(1, -24, 5)) {
    if (free && key && !state.leading) offer('lead', 'Lead them out', () => { state.leading = true; });
    if (townSpannerHasList(next))
      offer('list', 'Read Spanner’s list', () => talk('ratchet/pen/list', SPANNER_LIST.map(words => line('you', words)), []));
  }
  if (view.onFoot && state.leading && near(36, 79) && !actions.has('drain'))
    offer('drain', 'Lead them through the drain', () => { freePrisoner(); move(south); });
  const door = view.wallTownOwnDoor;
  if (view.onFoot && typeof door?.id === 'string' && /^[a-z0-9/-]+$/.test(door.id) && door.at && distance(feet, door.at) < 3)
    offer('door', 'Through your door', () => {
      if (seen) bell.knownDoor = door.id;
      if (state.leading) freePrisoner();
      events.push({type: 'wallTownTunnelExit', door: door.id, known: seen});
      // The tunnel run, pursuit and fight start from these events in later slices.
      events.push({type: 'wallTownRunHook', door: door.id}, {type: 'wallTownChaseHook', door: door.id},
        {type: 'wallTownFightHook', door: door.id});
      if (door.exit) move(door.exit);
    });
  const selected = picked(EXIT);
  if (selected && previous?.menu) actions.get(selected)?.();
  state.menu = !selected && previous?.menu && !(view.jobEvents ?? []).some(event =>
    event.scene === EXIT && ['openTalkClosed', 'openTalkSkipped'].includes(event.type));
  if (options.length && !selected && !state.menu && view.interact && !previous?.held && !view.homeTalking) {
    state.menu = true;
    talk(EXIT, [], [...options, option('leave', 'Leave.')]);
    const hidingLine = townHidingLine(words[group], state.remaining > 0);
    if (hidingLine) requests.push({type: 'say', speaker: 'nan-sprocket', text: hidingLine, lineId: 'ratchet/hiding'});
  }
  state.held = !!view.interact;
  return {state, record: next, choices, events, requests, started, caught: state.inPen};
}
