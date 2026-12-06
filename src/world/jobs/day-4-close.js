// Banking loads the save rules. The step engine imports only day-4-rule and day-4-outing.
import {applyChoice} from '../../story/ledger.js';
import {bankStoryOpenWorld, replaceLedgerNight, savedLedger} from '../../story/ledger-save.js';
import {replayTelling} from '../../story/ledger-replay.js';
import {isHeld} from '../open/holds.js';
import {savedOpenRecord, settleOpenWorld} from '../open/open-save.js';
import {runBankedRoutines} from '../open/routine-run-rule.js';
import {DAY_4, deliverDay4Friend, finishDay4Promises} from './day-4-rule.js';
import {townRaidEffects} from './town-raid-rule.js';

export function prepareDay4Evening(state, {holds = []} = {}) {
  const ready = finishDay4Promises(deliverDay4Friend(state));
  const world = runBankedRoutines(ready.world, {held: isHeld(holds, 'routines')});
  return {...ready, world, ledger: world.ledger};
}

export function applyDay4Raid(state, raid) {
  if (!raid || state.raid || state.completed || raid.night !== DAY_4) return state;
  const {ledger} = applyChoice(state.ledger, {id: 'day-4/raid', effects: townRaidEffects(raid)});
  return {...state, ledger, world: {...state.world, ledger}, raid};
}

export function finishDay4(state, {holds, mesaEnabled = true} = {}) {
  if (state.completed || !state.raid) return state;
  const world = state.wrecked ? {...state.world, open: {...state.world.open, car: {...state.world.open.car, armour: 0}}} : state.world;
  const banked = bankStoryOpenWorld(world, {storyChoices: true, holds, mesaEnabled});
  return {...state, world: banked, ledger: banked.ledger, completed: true};
}

const same = (left, right) => left === right || JSON.stringify(left) === JSON.stringify(right);
const refused = (profile, reason) => ({ok: false, changed: false, profile, reason});

function day4SaveMatches(profile, chapter, kept) {
  const snapshot = chapter.savedAtStart;
  return Boolean(kept && snapshot && chapter.opening.seed === kept.seed && chapter.ledger.seed === kept.seed &&
    same(kept, snapshot.ledger) && same(savedOpenRecord(profile), snapshot.open));
}

export function settleDay4(profile, chapter) {
  if (!chapter.completed) return refused(profile, 'Finish the day before keeping it.');
  const kept = savedLedger(profile);
  if (!day4SaveMatches(profile, chapter, kept)) return refused(profile, 'The saved day has changed.');
  const replay = replayTelling(kept, chapter.ledger, DAY_4);
  if (replay) return {ok: true, changed: false, profile, replay: {expected: JSON.stringify(kept), differences: replay.differences}};
  if (kept.night !== DAY_4) return refused(profile, 'The saved day has changed.');
  return settleOpenWorld(profile, chapter.world, {atStart: chapter.atStart, savedAtStart: chapter.savedAtStart, atBank: true});
}

export function keepDay4Replay(profile, chapter, expected) {
  if (!chapter.completed) return refused(profile, 'Finish the day before keeping it.');
  if (!day4SaveMatches(profile, chapter, savedLedger(profile))) return refused(profile, 'The saved day has changed.');
  return replaceLedgerNight(profile, DAY_4, chapter.ledger, expected);
}
