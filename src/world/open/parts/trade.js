// RADIO-GOODS and RADIO-WANTS: the radio's loads and price boards in the open land. Eggs packed at Home Ground's
// shed, cans filled at its tank and boxes of parts off a won checkpoint fight's wrecks, carried in the car (one) or on
// the borrowed flatbed (ten), set down and taken up again with a short F tap from the driver's seat. Eggs crack in a
// hard landing or a knock, a big jump splashes the windscreen, water makes the car slower off the line, a drum goes up
// in fire or a blast, and a box of parts draws the Road Rats.
//
// Behind the switch `scablands-radio` (with `story-choices`): world-job.js puts `view.trade` in the view only then. With
// it off the part returns nothing and keeps no state. Loads live only in this state and are never saved. Deals, errands,
// repairs and observations use the open land's existing choice effects. The eggs and litres a home load holds back are
// counted from the record each time; selling consumes them, and the outing's receipt returns owned cargo only once.
//
// What it reads from the job's view: openRoam, onFoot, carPosition, speedKmh, hitKmh, interact, homeGround, homeTalking,
// jobEvents and road (the checkpoint fight's cars), and `trade`:
//   {vehicle      'car', 'flatbed' or null (a machine with no room), the vehicle being driven or left standing
//    heading      that vehicle's heading
//    landedDrop   the drop in metres of a landing on this step, or 0
//    waterDepth   how deep the water under the vehicle is, 0 to 1 (a wash clears the yolk)
//    burning      the car is alight (the flamer's burning effect)
//    blasts       [{id, x, z}] the blasts the land has seen (a rocket's, a bomb's, a mortar's)
//    timberEggs   eggs the Timber Road holds back from the store
//    homeBusy     Home Ground offers the tap for a load of its own here; homeRun: its Timber Road run or a raid is on
//    hail         a passing group can be hailed with the tap; mission: a storyline's mission is running}
// What it leaves for the drawing, the HUD, the flatbed's weight, the car's pull and the checkpoints (they only read it):
//   on, loads, vehicle, driving, pose {x, z, yaw}, prompt, splash {left, seconds, seed} or null, yolk {seed, bursts, vehicle}
//   or null, loadKg (on the flatbed), pull, partsAboard
import {controlKey} from '../../../control-text.js';
import {wordOf, stageOf} from '../open-record.js';
import {TRADE_PLACES, tradePosition} from '../content/trade-places.js';
import {TRADE_TALK, dealLine, errandScene, priceLine} from '../content/talk-trade.js';
import {tradeBoard, tradeWeather, tradeObservation, tradeDeal, tradeErrand, wellMendable, tradeReturnEffects, tradeBoardSolids, tradeOutingId} from '../trade-rule.js';
import {goodwillEffects} from '../goodwill-rule.js';
import {readableHome} from '../home-rule.js';
import {TRADE, TRADE_CUES, TRADE_GOODS, TRADE_WORDS} from '../content/trade-goods.js';
import {applyTap, crackEggs, cracksEggs, drumShove, drumsHit, landYolk, nextMode, partsAboard, ridingIn, splashes,
  tapAction, tradeLoadKg, tradePull, washesOff, wreckBoxes} from '../trade-rule.js';

const words = (key, fill = {}) => TRADE_WORDS[key].replace(/\{(\w+)\}/g, (_, name) =>
  name === 'key' ? controlKey('play', 'interact') : String(fill[name] ?? ''));
const cue = id => ({type: 'homeCue', cue: id});
const say = (key, text) => ({type: 'say', lineId: 'open/trade/' + key, text});
// Seconds stopped before the HUD offers to set a load down, so that a stop at a gate is not a question every time.
const SET_DOWN_AFTER = 1;

function fresh(blasts, world) {
  const outingId = tradeOutingId(world);
  return {on: true, loads: [], serial: 0, down: false, held: null, mode: 'pack', stopped: 0, prompt: '', splash: null, yolk: null,
    outingId, returnId: outingId.replace('/outing/', '/return/'), choiceCount: 0,
    blastSeen: Math.max(0, ...blasts.map(blast => blast.id)), fights: [], vehicle: null, pose: null,
    loadKg: 0, pull: 1, partsAboard: false};
}

function promptFor(action, stoppedFor) {
  if (!action) return '';
  const good = action.load ? TRADE_GOODS[action.load.good].words : '';
  switch (action.kind) {
    case 'take': return words('take', {good});
    case 'full': return words('full', {good});
    case 'pack': return words('pack');
    case 'fill': return words('fill');
    case 'back': return words('putBack', {good});
    case 'noEggs': return TRADE_WORDS.noEggs;
    case 'noWater': return TRADE_WORDS.noWater;
    case 'setDown': return stoppedFor >= SET_DOWN_AFTER ? words('setDown', {good}) : '';
    default: return '';
  }
}

export const tradePart = {
  id: 'trade',
  step(state, context, dt) {
    const {view, world} = context, trade = view.trade;
    if (!trade || !view.openRoam) return;
    const blasts = trade.blasts ?? [];
    const next = state.on ? {...state} : fresh(blasts, world);
    const events = [], requests = [], choices = [];
    const current = trade.vehicle ?? null;
    const at = view.carPosition && Number.isFinite(view.carPosition.x) ? {x: view.carPosition.x, z: view.carPosition.z} : null;
    const heading = Number.isFinite(trade.heading) ? trade.heading : 0;
    const driving = !view.onFoot && current ? current : null;
    next.vehicle = current;
    next.driving = !!driving;
    next.pose = at && current ? {...at, yaw: heading} : null;

    // A won checkpoint fight leaves a box of parts beside each wreck, once for each fight.
    for (const event of view.jobEvents ?? []) {
      if (event.type !== 'riderFight' || event.outcome !== 'won' || next.fights.includes(event.id) || view.road?.id !== event.id) continue;
      const boxes = wreckBoxes(view.road.cars, event.id, next.serial);
      next.fights = [...next.fights.slice(-7), event.id];
      next.serial += boxes.length;
      next.loads = [...next.loads, ...boxes];
    }

    // A drum in a burning car, or riding or lying near a new blast, goes up: the load is gone, the car is shoved
    // sideways, and nobody is hurt (no armour is taken).
    const fresher = blasts.filter(blast => blast.id > next.blastSeen);
    if (fresher.length) next.blastSeen = Math.max(...fresher.map(blast => blast.id));
    const hit = drumsHit(next.loads, {vehicle: current, at, burning: trade.burning === true, blasts: fresher});
    if (hit.length) {
      next.loads = next.loads.filter(load => !hit.includes(load));
      events.push(cue(TRADE_CUES.drumBurst));
      requests.push(say('burst', TRADE_WORDS.burst));
      if (driving && at && hit.some(load => load.riding)) {
        const blast = fresher.toSorted((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0];
        requests.push({type: 'tradeShove', ...drumShove(at, heading, blast)});
      }
    }

    // Eggs: a big jump bursts them over the vehicle and its windscreen; a hard landing or a knock cracks a quarter of
    // each crate. Water deep enough washes the yolk off.
    if (driving && washesOff(next.yolk, trade.waterDepth)) {
      next.yolk = null;
      requests.push(say('washed', TRADE_WORDS.washed));
    }
    const landedDrop = Number.isFinite(trade.landedDrop) ? trade.landedDrop : 0;
    if (driving && splashes(next.loads, driving, landedDrop)) {
      next.splash = {left: TRADE.splashSeconds, seconds: TRADE.splashSeconds, seed: next.serial * 7919 + (next.fights.length + 1) * 104729 + Math.round(landedDrop * 1000)};
      next.yolk = landYolk(next.yolk, next.splash.seed, driving);
      events.push(cue(TRADE_CUES.splat));
    } else if (next.splash) {
      const left = next.splash.left - dt;
      next.splash = left > 0 ? {...next.splash, left} : null;
    }
    if (driving && cracksEggs({landedDrop, hitKmh: view.hitKmh ?? 0})) {
      const {loads, cracked} = crackEggs(next.loads, driving);
      if (cracked) {
        next.loads = loads;
        events.push(cue(TRADE_CUES.crack));
        const left = ridingIn(loads, driving).filter(load => load.good === 'eggs').reduce((sum, load) => sum + load.eggs, 0);
        requests.push(say('cracked', TRADE_WORDS.cracked.replace('{count}', String(left))));
      }
    }

    // The tap: a press begun in the driver's seat and let go within the tap's time, with the vehicle all but stopped.
    const down = view.interact === true;
    const seated = !!driving;
    if (down && !state.down) next.held = seated ? 0 : null;
    else if (down) next.held = seated && state.held != null ? state.held + dt : null;
    else next.held = null;
    next.down = down;
    const tapped = !down && state.down && seated && state.held != null && state.held + 1e-9 < TRADE.tapSeconds;
    const stopped = seated && Math.abs(view.speedKmh ?? 0) < TRADE.stoppedKmh;
    next.stopped = stopped ? (state.stopped ?? 0) + dt : 0;
    const busy = trade.homeBusy || trade.homeRun || trade.hail || trade.mission || trade.talking || view.homeTalking;
    next.footHeld = down && view.onFoot ? (!state.down ? 0 : state.footHeld == null ? null : state.footHeld + dt) : null;
    const boardTap = tapped || view.onFoot && !down && state.down && state.footHeld != null && state.footHeld < TRADE.tapSeconds;
    const boardHandled = stepBoards(next, context, dt, {at, current, stopped, busy, tapped: boardTap, down}, choices, events, requests);
    const home = view.homeGround === true && readableHome(world.open.home) ? world.open.home : null;
    const timber = trade.timberEggs ?? 0;
    const action = stopped && !busy && !boardHandled && at ? tapAction({loads: next.loads, vehicle: driving, at, home, timber, mode: next.mode}) : null;
    if (!action || !['pack', 'fill', 'back', 'noEggs', 'noWater'].includes(action.kind)) next.mode = 'pack';
    if (tapped && action && ['take', 'pack', 'fill', 'back', 'setDown'].includes(action.kind)) {
      const done = applyTap(next.loads, action, {vehicle: driving, at, heading, serial: next.serial});
      next.loads = done.loads;
      next.serial = done.serial;
      next.mode = nextMode(action, next.loads, driving, home, timber);
      events.push(cue(['back', 'setDown'].includes(action.kind) ? TRADE_CUES.loadOff : TRADE_CUES.loadOn));
      const after = stopped && !busy ? tapAction({loads: next.loads, vehicle: driving, at, home, timber, mode: next.mode}) : null;
      next.prompt = promptFor(after, next.stopped);
    } else if (!boardHandled) next.prompt = promptFor(action, next.stopped);

    next.loadKg = tradeLoadKg(next.loads, 'flatbed');
    next.pull = tradePull(next.loads, current);
    next.partsAboard = partsAboard(next.loads, current);
    return {state: next, events, requests, choices};
  },
};

function stepBoards(next, context, dt, input, choices, events, requests) {
  const {world, view, leave} = context, {at, current, stopped, busy, tapped, down} = input;
  const night = world.ledger.night;
  next.outingId ??= tradeOutingId(world);
  next.returnId ??= next.outingId.replace('/outing/', '/return/');
  const choice = (id, effects) => {
    if (!effects.length) return;
    next.choiceCount = (next.choiceCount ?? 0) + 1;
    choices.push({id: next.outingId + '/' + id + '/' + next.choiceCount, effects});
  };
  const tick = Math.round(context.seconds * 1000);
  if (leave && !next.returned) {
    const effects = tradeReturnEffects(world, next.loads);
    if (effects.length && !world.ledger.marks.includes(next.returnId))
      choices.push({id: next.returnId, effects: [...effects, {type: 'mark', id: next.returnId}]});
    next.loads = []; next.returned = true;
  }
  const signature = JSON.stringify([night, world.open.trade, world.ledger.marks.length, world.ledger.made.length,
    world.ledger.words, world.open.stages, world.open.found, world.open.threads, view.partOfDay]);
  if (signature !== next.boardSignature) {
    const weather = tradeWeather(world);
    next.boards = TRADE_PLACES.map(place => {
      const board = tradeBoard(world, place.id, {partOfDay: view.partOfDay, weather});
      return board && {...board, at: tradePosition(place, world.open.landSeed), stoppedWell: wellMendable(world, place, weather)};
    }).filter(Boolean);
    next.closedBoards = TRADE_PLACES.filter(place => wordOf(world, place.people) === 'Cold' &&
      (!place.site || world.open.found.includes(place.id)) && !['empty', 'burned'].includes(stageOf(world, place.id)))
      .map(place => ({place: place.id, name: place.name, at: tradePosition(place, world.open.landSeed), closed: true}));
    next.boardSignature = signature;
    requests.push({type: 'solids', id: 'trade/boards', solids: tradeBoardSolids([...next.boards, ...next.closedBoards])});
  }
  // Morning reception is one chance per banked day; dusk follows the existing news by a short pause.
  const nearTown = at && Math.hypot(at.x - tradePosition(TRADE_PLACES[1]).x, at.z - tradePosition(TRADE_PLACES[1]).z) <= 4000;
  const morning = Number.isFinite(view.trade.daySeconds) && view.trade.daySeconds < 60 && nearTown;
  const evening = view.partOfDay === 'dusk' && wordOf(world, 'radio-hill') === 'Friendly' ||
    view.partOfDay === 'dusk' && wordOf(world, 'radio-hill') === 'Sworn';
  const edition = morning ? 'morning' : evening && (view.trade.daySeconds ?? 0) >= 965 ? 'evening' : null;
  const broadcastMark = edition && `trade/prices/${night}/${edition}`;
  if (broadcastMark && !view.onFoot && !busy && !world.ledger.marks.includes(broadcastMark)) {
    const rows = next.boards.flatMap(board => board.buys.filter(row => row.step > 0).map(row => ({board, row}))).slice(0, 3);
    next.priceQueue = rows.map(({board, row}) => ({place: board.place, row}));
    if (edition === 'evening' && world.ledger.marks.includes('radio-hill-voice/two-voices'))
      next.priceQueue.push({parrot: true});
    next.priceWait = 0;
    events.push(cue(edition === 'evening' ? 'open.news.evening' : 'open.radio.voice'));
    choice('broadcast/' + night + '/' + edition, [{type: 'mark', id: broadcastMark}]);
  }
  next.priceWait = Math.max(0, (next.priceWait ?? 0) - dt);
  if (next.priceQueue?.length && !next.priceWait && !busy && !view.onFoot && (nearTown || evening)) {
    const [item, ...queue] = next.priceQueue;
    next.priceQueue = queue;
    if (item.parrot) requests.push(say('prices/parrot', TRADE_TALK.parrot));
    else {
      requests.push(say('prices/' + item.place, (evening ? 'Hetty: ' : 'Moss: ') + priceLine(TRADE_PLACES.find(p => p.id === item.place), item.row)));
      const board = next.boards.find(b => b.place === item.place);
      if (board) choice('heard/' + night + '/' + item.place,
        tradeObservation(world, {...board, buys: [item.row]}, {heard: item.row.good}));
    }
    next.priceWait = 6;
  }
  const position = view.onFoot ? view.fighter?.position ?? at : at;
  const board = position && next.boards.find(board => Math.hypot(position.x - board.at.x, position.z - board.at.z) <= 7);
  const closed = position && next.closedBoards.find(board => Math.hypot(position.x - board.at.x, position.z - board.at.z) <= 7);
  if (closed && !busy) {
    next.boardOpen = null; next.mending = 0; next.prompt = "I'm not trading with you today.";
    return true;
  }
  if (!board || busy || !view.onFoot && !stopped) {
    next.boardOpen = null; next.mending = 0;
    return false;
  }
  const place = TRADE_PLACES.find(p => p.id === board.place);
  const carNear = at && Math.hypot(at.x - board.at.x, at.z - board.at.z) <= 12;
  const promise = world.ledger.obligations.find(p => p.type === 'promise' && p.id.startsWith(`trade/errand/${place.id}/`));
  if (promise && night > promise.due) {
    choice('broken/' + promise.id, [{type: 'settle', id: promise.id}, ...goodwillEffects(world, place.people, 'broken')]);
    requests.push(say('broken', place.keeper + ': ' + TRADE_TALK.broken));
  }
  const reply = view.jobEvents?.find(event => event.type === 'talkChoice' && event.id === next.offer?.id + '/accept');
  if (reply && !promise) {
    choice('accept/' + next.offer.id, [{type: 'promise', ...next.offer, dueNights: 2}]);
    next.offer = null;
  }
  const mendLoad = carNear && next.loads.find(load => load.riding === current && load.good === 'parts');
  const atPump = Math.hypot(position.x - board.at.x - 2, position.z - board.at.z) <= 2.8;
  if (view.onFoot && board.stoppedWell && atPump && down && view.siteInput?.wrench !== false && mendLoad) {
    next.mending = (next.mending ?? 0) + dt;
    if (next.mending >= 10) {
      choice('mend/' + place.id + '/' + night, [{type: 'trade', action: 'mended', place: place.id},
        {type: 'scrap', by: 30}, ...goodwillEffects(world, place.people, 'mend')]);
      next.loads = next.loads.filter(load => load !== mendLoad);
      next.mending = 0;
      events.push(cue('radio.trade.sold'));
      requests.push(say('mended', place.keeper + ': ' + TRADE_TALK.mended));
    }
  } else next.mending = 0;
  const key = controlKey('play', 'interact');
  const errand = view.onFoot && !promise ? tradeErrand(world, place.id, board) : null;
  next.prompt = (view.onFoot && board.stoppedWell && (mendLoad || !errand) ? TRADE_TALK.mend : next.boardOpen === board.place ?
    errand ? TRADE_TALK.errand : TRADE_TALK.deal : TRADE_TALK.read).replaceAll('{key}', key);
  if (errand && next.boardOpen === board.place && down && next.footHeld >= TRADE.tapSeconds &&
      !(board.stoppedWell && mendLoad)) {
    next.offer = errand;
    next.boardOpen = null;
    requests.push({type: 'talk', id: errand.id, scene: errandScene(place, errand), speaker: place.person});
  }
  if (tapped) {
    if (next.boardOpen !== board.place) {
      next.boardOpen = board.place;
      events.push(cue('radio.trade.board'));
      if (view.onFoot && board.stoppedWell) requests.push(say('mend-offer/' + place.id,
        place.keeper + ": The pump's stopped. Bring a box of parts and mend it with the wrench. I'll give you thirty scrap, and I'll owe you one."));
    } else if (current && carNear) {
      const deal = tradeDeal(world, place.id, next.loads, current, next.serial,
        {partOfDay: view.partOfDay, timberEggs: view.trade.timberEggs ?? 0});
      next.loads = deal.loads; next.serial = deal.serial;
      choice('deal/' + place.id + '/' + night + '/' + tick, deal.effects);
      requests.push(say('deal/' + place.id, deal.reason ?? dealLine(place, deal)));
      if (deal.effects.length) events.push(cue('radio.trade.sold'));
    } else requests.push(say('car-close', TRADE_TALK.car));
  }
  if (next.boardOpen) choice('look/' + place.id + '/' + night + '/' + tick, tradeObservation(world, board));
  return true;
}
