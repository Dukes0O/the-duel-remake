// RADIO-GOODS: the radio's loads in the open land (docs/board/cards/RADIO-GOODS.md). Eggs packed at Home Ground's
// shed, cans filled at its tank and boxes of parts off a won checkpoint fight's wrecks, carried in the car (one) or on
// the borrowed flatbed (ten), set down and taken up again with a short F tap from the driver's seat. Eggs crack in a
// hard landing or a knock, a big jump splashes the windscreen, water makes the car slower off the line, a drum goes up
// in fire or a blast, and a box of parts draws the Road Rats.
//
// Behind the switch `scablands-radio` (with `story-choices`): world-job.js puts `view.trade` in the view only then. With
// it off the part returns nothing and keeps no state. Its loads live only in this state, which is never saved; it makes
// no choices, so the world and Home Ground's record are never changed. The eggs and litres a load holds back are counted
// from the record each time (trade-rule.js), so at an outing's end everything is where it was.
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

function fresh(blasts) {
  return {on: true, loads: [], serial: 0, down: false, held: null, mode: 'pack', stopped: 0, prompt: '', splash: null, yolk: null,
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
    const next = state.on ? {...state} : fresh(blasts);
    const events = [], requests = [];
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
    const busy = trade.homeBusy || trade.homeRun || trade.hail || trade.mission || view.homeTalking;
    const home = view.homeGround === true && readableHome(world.open.home) ? world.open.home : null;
    const timber = trade.timberEggs ?? 0;
    const action = stopped && !busy && at ? tapAction({loads: next.loads, vehicle: driving, at, home, timber, mode: next.mode}) : null;
    if (!action || !['pack', 'fill', 'back', 'noEggs', 'noWater'].includes(action.kind)) next.mode = 'pack';
    if (tapped && action && ['take', 'pack', 'fill', 'back', 'setDown'].includes(action.kind)) {
      const done = applyTap(next.loads, action, {vehicle: driving, at, heading, serial: next.serial});
      next.loads = done.loads;
      next.serial = done.serial;
      next.mode = nextMode(action, next.loads, driving, home, timber);
      events.push(cue(['back', 'setDown'].includes(action.kind) ? TRADE_CUES.loadOff : TRADE_CUES.loadOn));
      const after = stopped && !busy ? tapAction({loads: next.loads, vehicle: driving, at, home, timber, mode: next.mode}) : null;
      next.prompt = promptFor(after, next.stopped);
    } else next.prompt = promptFor(action, next.stopped);

    next.loadKg = tradeLoadKg(next.loads, 'flatbed');
    next.pull = tradePull(next.loads, current);
    next.partsAboard = partsAboard(next.loads, current);
    return {state: next, events, requests};
  },
};
