import {DARK_START} from './day-rule.js';
import {TOWN_GATE_GAP} from './content/wall-town-way-in.js';
import {gateOf, groundCentre, pieceInLand, crateSpot} from './home-rule.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';
import {CHAIN_OUT, SUMP_OPEN, SUMP_NO_DOOR, SUMP_CHAIN_TAG, SUMP_SHRUG, PEN_DRAIN_LINE, PEN_DRAIN_PROMPT, RANSOM_CAR_NEWS, SUMP_PUMPKIN, SUMP_QUESTIONS, SUMP_ENDINGS, SPANNER_LIST} from './content/wall-town-bell.js';
import {townHidingLine, townSpannerHasList} from './wall-town-asks-rule.js';

export const TOWN_BELL_SECONDS = 300;
export const TOWN_BELL_CUES = {bell: 'wall.bell', chain: 'wall.gate.chain', taken: 'open.taken', grating: 'open.pen.chain'};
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
const SHRUG = 'ratchet/pen/shrug';
export const TOWN_GATE_CHAIN = {x: -45, z: 29, halfWidth: 3.8};
export const townPenPlace = town => surfacePoint(town, 1, -24);
export const townPenChair = town => surfacePoint(town, 3, -25);

export function townGateChainRequest(town, closed) {
  const {x, z, halfWidth} = TOWN_GATE_CHAIN;
  const inset = closed ? 0 : TOWN_GATE_GAP / 2;
  const at = point(town, x, z - inset);
  const base = surfacePoint(town, x, z).y;
  const solid = (id, center, halfZ, height) =>
    ({id, kind: 'gate', shape: 'box', x: at.x, z: center, base, height, halfX: .15, halfZ});
  // The end posts meet the rising banks of the cutting. Keep a full metre
  // between the near bank and the open chain, including in the collision grid.
  const bank = 2.6;
  const solids = [solid('ratchet/gate-chain', at.z, halfWidth - inset, 1.12),
    solid('ratchet/gate-bank-hut', town.origin.z + z + halfWidth + bank, bank, 2),
    solid('ratchet/gate-bank-far', town.origin.z + z - halfWidth - bank, bank, 2)];
  return {type: 'solids', id: 'ratchet/gate-chain', solids};
}

function nearPipe(feet, a, b) {
  const x = Math.max(Math.min(a.x, b.x), Math.min(Math.max(a.x, b.x), feet.x));
  const z = Math.max(Math.min(a.z, b.z), Math.min(Math.max(a.z, b.z), feet.z));
  return Math.hypot(x - feet.x, z - feet.z) <= 1.5;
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
  if (townSpannerHasList(record)) options.push(option('list', "Read Spanner's list."));
  options.push(option('silence', SUMP_ENDINGS.silence[0]));
  if (['Friendly', 'Sworn'].includes(words['ratchet-market']) && !bell.countedMissing &&
      kept.fireworks.reduce((sum, n) => sum + n, 0) + bell.fireworksBought === 40 && !kept.taken.some(id => ['whistler', 'rockets', 'book', 'scrap'].includes(id)))
    options.push(option('fireworks', SUMP_ENDINGS.fireworks[0]));
  return options;
}

export function stepTownBell(previous, record, context, dt) {
  const {world, view, feet, dress, words, place, part, seen, trigger, caught} = context;
  const town = view.wallTown, night = world.ledger.night;
  const restoring = !previous && !!record.bell.pen;
  const state = {remaining: record.bell.pen?.remaining ?? 0, ...previous};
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
  const sendHome = withCar => {
    const fence = home?.pieces && gateOf(home);
    const at = fence ? pieceInLand(fence) : home?.pieces ? groundCentre(home) : gate;
    move({...at, y: scablandsActorHeightAt(at.x, at.z, at.y ?? town.floor)});
    if (withCar) {
      const parking = fence ? crateSpot(fence, home) : {...at, x: at.x - 3};
      requests.push({type: 'threadCarPosition', place: parking, townKept: true});
      requests.push({type: 'say', speaker: 'you', lineId: 'ratchet/ransom-car', text: RANSOM_CAR_NEWS});
      events.push({type: 'wallTownRansomCarHome'});
    }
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

  const started = !restoring && !state.inPen && !!trigger && state.remaining <= 0;
  if (started || !restoring && state.remaining > 0 && seen && !state.hidden && !state.inPen) {
    state.remaining = TOWN_BELL_SECONDS;
    state.shout = started ? trigger : state.shout;
  } else state.remaining = Math.max(0, state.remaining - dt);
  if (bell.pen) bell.pen.remaining = state.remaining;
  if (started) {
    bell.night = night;
    bell.drawingDress = dress;
    next.lamps = 3;
    cue('bell');
    cue('chain');
    events.push({type: 'wallTownRidersMount'}, {type: 'wallTownFamiliesShut'});
  }
  if (previous?.remaining > 0 && state.remaining === 0) {
    next.lamps = 3;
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
  const penTalk = stage => {
    bell.pen.stage = stage;
    const lines = stage === 'opening'
      ? [...(bell.pen.chainTag ? [SUMP_CHAIN_TAG] : bell.knownDoor ? SUMP_OPEN : [SUMP_NO_DOOR]), ...(bell.pen.pumpkin ? [SUMP_PUMPKIN] : [])].map(sump)
      : stage === 'list' ? SPANNER_LIST.map(words => line('you', words))
        : stage.startsWith('ask/') ? [sump(SUMP_QUESTIONS[stage.slice(4)][1])] : [];
    talk(PEN, lines, penOptions());
  };
  const buyMenu = () => {
    state.buying = true;
    bell.pen.stage = 'buying';
    const max = Math.min(Math.floor((home?.scrap ?? 0) / 6), next.kept.fireworks.reduce((sum, n) => sum + n, 0));
    talk('ratchet/fireworks', [sump(SUMP_ENDINGS.fireworks[1])],
      [...Array.from({length: max}, (_, index) => option(String(index + 1), String(index + 1) + (index ? ' crates' : ' crate'))),
        option('back', 'Back')]);
  };
  const exitPen = ending => {
    bell.pen.stage = 'exit/' + ending;
    state.released = true;
    state.inPen = false;
    state.buying = false;
    if (ending === 'fireworks') move(gate);
    else sendHome(ending === 'ransom');
  };
  const shrug = () => talk(SHRUG, [line('you', SUMP_SHRUG)], []);
  const introduceDrain = () => {
    const friend = bell.pen.helper ?? (view.wallTownFinchAway || state.friends?.includes('finch') ? 'slack' : 'finch');
    requests.push({type: 'say', speaker: friend, lineId: 'ratchet/pen-grating', text: PEN_DRAIN_LINE});
    cue('grating');
    events.push({type: 'wallTownPenHelp', friend});
  };
  const inDrain = feet && feet.y < town.floor - 2 &&
    (nearPipe(feet, point(town, 10, -8), point(town, 36, -8)) ||
      nearPipe(feet, point(town, 36, -8), point(town, 36, 88)));
  const drainPrompt = () => {
    if (inDrain) state.inDrain = true;
    state.prompt = state.inDrain ? undefined : PEN_DRAIN_PROMPT;
  };
  if (restoring) {
    const {stage, ransomOnly, friends} = bell.pen;
    Object.assign(state, {ransomOnly, friends: friends.slice(), creep: stage === 'creep',
      inPen: !stage.startsWith('exit/') && stage !== 'creep'});
    if (stage.startsWith('exit/')) {
      if (stage === 'exit/tunnel') talk(PEN, [sump(SUMP_ENDINGS.tunnel[1])], []);
      exitPen(stage.slice(5));
    } else if (!state.creep) {
      move(pen);
      if (stage === 'creep/wait') shrug();
      else if (stage === 'buying') buyMenu();
      else penTalk(stage);
    } else {
      drainPrompt();
      if (!state.inDrain) introduceDrain();
    }
    // A restored stage is shown before any old input or catch can act on it.
    return {state, record: next, choices, events, requests, started, caught: state.inPen};
  }
  if (state.released) {
    bell.pen = null;
    state.released = false;
  }
  const catchPlayer = () => {
    if (state.inPen) return;
    state.ransomOnly ||= state.creep;
    state.creep = false;
    state.prompt = undefined;
    state.inDrain = false;
    state.waitedForDark = false;
    state.inPen = true;
    bell.questions = [];
    bell.ending = null;
    carry().length = 0;
    next.trade = {...next.trade, basket: {...next.trade.basket, scrap: 0}};
    cue('taken');
    move(pen);
    state.friends = [...new Set((view.wallTownParty ?? view.homeRaidParty ?? []).filter(id => id !== 'slack'))];
    bell.pen = {stage: 'opening', ransomOnly: !!state.ransomOnly, friends: state.friends.slice(), remaining: state.remaining,
      pumpkin: wallTownPumpkinPassed(view), ...(context.chainTag && {chainTag: true})};
    penTalk('opening');
    events.push({type: 'wallTownFriendsTaken', people: state.friends});
  };

  const picked = scene => view.jobEvents?.find(event => event.type === 'talkChoice' && event.scene === scene)?.id;
  if (caught && view.onFoot) catchPlayer();
  if (state.inPen) {
    if (bell.pen.stage === 'creep/wait') {
      const closed = (view.jobEvents ?? []).some(event => event.scene === SHRUG &&
        ['openTalkClosed', 'openTalkSkipped'].includes(event.type));
      if (closed || state.waitedForDark) {
        if (part === 'dark') {
          state.inPen = false;
          state.creep = true;
          bell.pen.stage = 'creep';
          move(surfacePoint(town, 11.8, -28));
          introduceDrain();
          drainPrompt();
        } else {
          state.waitedForDark = true;
          const waitSeconds = Math.max(0, DARK_START - (view.daySeconds ?? view.clockSec ?? 0));
          return {state, record: next, choices, events, requests, started, caught: true, waitSeconds};
        }
      }
      return {state, record: next, choices, events, requests, started, caught: state.inPen};
    }
    if (distance(feet, pen) > 2 && !requests.some(row => row.type === 'threadFootPosition')) move(pen);
    const id = picked(PEN);
    if (penOptions().some(row => row.id === id)) {
      if (id.startsWith('ask/')) {
        const question = id.slice(4);
        bell.questions.push(question);
        penTalk('ask/' + question);
      } else if (id === 'list') {
        penTalk('list');
      } else if (id === 'ransom') {
        spendHome(townRansom(home?.scrap ?? 0));
        bell.ending = id;
        if (bell.knownDoor) events.push({type: 'wallTownTunnelBlocked', door: bell.knownDoor});
        exitPen(id);
      } else if (id === 'tunnel') {
        bell.ending = id;
        events.push({type: 'wallTownTunnelTrade', door: bell.knownDoor});
        talk(PEN, [sump(SUMP_ENDINGS.tunnel[1])], []);
        exitPen(id);
      } else if (id === 'silence') {
        bell.ending = id;
        bell.pen.stage = 'creep/wait';
        bell.pen.helper = view.wallTownFinchAway || state.friends.includes('finch') ? 'slack' : 'finch';
        shrug();
      } else {
        buyMenu();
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
        exitPen('fireworks');
      } else penTalk('menu');
    }
    if (state.inPen && !view.homeTalking && view.interact && !previous?.held && !requests.some(row => row.type === 'talk'))
      penTalk('menu');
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
  if (state.creep) drainPrompt();
  const finishCreep = () => { state.creep = false; state.prompt = undefined; bell.pen = null; };
  const actions = new Map();
  const offer = (id, label, action) => { options.push(option(id, label)); actions.set(id, action); };
  const freePrisoner = () => {
    if (!free) return;
    bell.freed.push(bell.prisoner);
    choices.push({id: 'ratchet/pen/free/' + bell.prisoner, effects: [{type: 'word', person: 'ratchet-rows', by: 1}]});
  };
  if (view.onFoot && (state.remaining > 0 || state.creep || state.shout)) {
    if (near(36, 79) && feet.y < town.floor - 2) offer('drain', 'Go out through the drain.', () => {
      if (state.creep && seen) { state.ransomOnly = true; catchPlayer(); return; }
      if (state.leading) freePrisoner();
      if (next.kept.cargo.length) {
        next.kept = {...next.kept, cargo: [], left: {...next.kept.left}};
        for (const kind of record.kept.cargo) next.kept.left[kind] = (next.kept.left[kind] ?? 0) + 1;
      }
      move(south);
      finishCreep();
    });
    if (!bell.vehicle && near(-39, 29) && (state.remaining === 0 || context.gateGuardAway) && next.kept.cargo.length <= 1) {
      for (const vehicle of ['bike', 'buggy']) offer(vehicle, "Leave on a Rat's " + vehicle + '.', () => {
        bell.vehicle = vehicle;
        next.trade = {...next.trade, rides: {...next.trade.rides, [vehicle]: next.trade.rides[vehicle] + 1}};
        const cargo = carry().pop();
        if (cargo) next.kept.left = {...next.kept.left, [cargo]: (next.kept.left[cargo] ?? 0) + 1};
        move(gate);
        finishCreep();
        events.push({type: 'wallTownVehicleKept', vehicle, at: gate});
      });
    }
    if (place === 'market' && noneCarried && (view.homePowers?.jumpingBeans || next.trade.basket.jumpingBeans > 0))
      offer('wall', 'Jump over the east wall.', () => {
        if (!view.homePowers?.jumpingBeans) next.trade = {...next.trade, basket: {...next.trade.basket, jumpingBeans: next.trade.basket.jumpingBeans - 1}};
        move(surfacePoint(town, 182, -23));
        finishCreep();
      });
    if (sworn && state.remaining > 0) offer('bed', 'Wait under a bed.', () => {
      state.hidden = true;
      state.bed = feet;
      bell.held.push(...carry().splice(0));
      finishCreep();
    });
    if (state.remaining > 0 || state.creep) offer('hands', 'Put your hands in the air.', catchPlayer);
  }
  if (view.onFoot && free && (town.roomAt ? town.roomAt(feet)?.id === 'ratchet/counting-house' : near(88, 29, 6)) && ['day', 'dawn'].includes(part) && bell.prisoner === 'tinker' && (home?.scrap ?? 0) >= 30)
    offer('debt', "Pay the tinker's debt of 30 scrap.", () => {
      spendHome(30); bell.debtPaid = true; freePrisoner();
    });
  if (view.onFoot && free && (town.roomAt ? town.roomAt(feet)?.id === 'ratchet/chain-hut' : near(-34, 35, 4)) && !key) offer('key', 'Take the pen key.', () => {
    next.kept = {...next.kept, keys: [...next.kept.keys, 'pen']};
  });
  if (view.onFoot && near(1, -24, 5)) {
    if (free && key && !state.leading) offer('lead', 'Lead them out.', () => { state.leading = true; });
    if (townSpannerHasList(next))
      offer('list', "Read Spanner's list.", () => talk('ratchet/pen/list', SPANNER_LIST.map(words => line('you', words)), []));
  }
  if (view.onFoot && state.leading && near(36, 79) && !actions.has('drain'))
    offer('drain', 'Lead them through the drain.', () => { freePrisoner(); move(south); });
  const door = view.wallTownOwnDoor;
  if (view.onFoot && typeof door?.id === 'string' && /^[a-z0-9/-]+$/.test(door.id) && door.at && distance(feet, door.at) < 3)
    offer('door', 'Go out through your own door.', () => {
      if (seen) bell.knownDoor = door.id;
      if (state.leading) freePrisoner();
      events.push({type: 'wallTownTunnelExit', door: door.id, known: seen});
      // The tunnel run, pursuit and fight start from these events in later slices.
      events.push({type: 'wallTownRunHook', door: door.id}, {type: 'wallTownChaseHook', door: door.id},
        {type: 'wallTownFightHook', door: door.id});
      if (door.exit) move(door.exit);
      finishCreep();
    });
  const selected = picked(EXIT);
  if (selected && previous?.menu) actions.get(selected)?.();
  state.menu = !selected && previous?.menu && !(view.jobEvents ?? []).some(event =>
    event.scene === EXIT && ['openTalkClosed', 'openTalkSkipped'].includes(event.type));
  const refresh = previous?.menu && (view.jobEvents ?? []).some(event =>
    event.type === 'talkChoice' && event.scene === EXIT && event.stay && event.id === 'leave');
  if (refresh || options.length && !selected && !state.menu && view.interact && !previous?.held && !view.homeTalking && !context.useBusy) {
    state.menu = true;
    talk(EXIT, [], [...options, option('leave', 'Leave.')]);
    const hidingLine = townHidingLine(words[group], state.remaining > 0);
    if (!refresh && hidingLine) requests.push({type: 'say', speaker: 'nan-sprocket', text: hidingLine, lineId: 'ratchet/hiding'});
  }
  state.held = !!view.interact;
  return {state, record: next, choices, events, requests, started, caught: state.inPen};
}
