// Friendly rivals. All targets and purses added by this card live here.
import {SHOW_NIGHTS} from './bowl-show.js';
import {BOWL_RIVALS, bowlRivalLapTarget} from './bowl-rivals.js';
import {challengeBoutLines} from './bowl-lines.js';
import {RIVAL_ROUNDS} from './bowl-jump-events.js';
import {savedLedger} from '../story/ledger-save.js';

export const CHALLENGE_PURSE = Object.freeze({first: 50, later: 15});
const levels = ['easy', 'medium', 'hard'];
const paints = {'old-bess': 0x6f8996, 'rust-rhino': 0x7b3b22, 'tin-lizard': 0x7c876b,
  'big-kettle': 0x2f3431, 'dragon-wagon': 0x5c1b15};

function challenger(id, name, kind, night, event, truck, paint, accent, pattern, rival, targets = null) {
  const show = SHOW_NIGHTS[night - 1], driving = BOWL_RIVALS[rival];
  return Object.freeze({id, name, kind, night, event, eventIndex: show.events.indexOf(event), truck,
    paint, accent, pattern, rival, brain: driving.brain, startDelaySec: driving.startDelaySec,
    freestyle: event === 'freestyle' ? Object.freeze({...show.freestyle, rival: id, name,
      target: Object.freeze(targets ?? show.freestyle.target)}) : null,
    lapTarget: event === 'sideBySide' ? Object.freeze(targets ?? Object.fromEntries(levels.map(level =>
      [level, bowlRivalLapTarget(rival, level)]))) : null,
    // Best Trick uses the existing three rounds, unchanged.
    bestTrick: event === 'bestTrick' ? RIVAL_ROUNDS : null,
    lines: challengeBoutLines(name, truck),
  });
}

export const BOWL_CHALLENGERS = Object.freeze({
  cinder: challenger('cinder', 'Cinder', 'townsfolk', 1, 'freestyle', 'the Hot Pot', 0x24201d, 0xe87322, 'flames', 'old-bess', {easy: 1450, medium: 4500, hard: 9000}),
  lug: challenger('lug', 'Lug', 'opponent', 2, 'sideBySide', 'the Salt Rat', 0x88533b, 0xeee8d9, 'crust', 'rust-rhino', {easy: 26.46, medium: 24, hard: 22}),
  'old-bess': challenger('old-bess', 'Old Bess', 'opponent', 1, 'sideBySide', "her show truck", paints['old-bess'], null, null, 'old-bess'),
  'rust-rhino': challenger('rust-rhino', 'Rust Rhino', 'opponent', 2, 'freestyle', 'its show truck', paints['rust-rhino'], null, null, 'rust-rhino'),
  'tin-lizard': challenger('tin-lizard', 'Tin Lizard', 'opponent', 3, 'freestyle', 'its show truck', paints['tin-lizard'], null, null, 'tin-lizard'),
  'big-kettle': challenger('big-kettle', 'Big Kettle', 'opponent', 4, 'bestTrick', 'its show truck', paints['big-kettle'], null, null, 'big-kettle'),
  'dragon-wagon': challenger('dragon-wagon', 'Dragon Wagon', 'opponent', 5, 'freestyle', 'its show truck', paints['dragon-wagon'], null, null, 'dragon-wagon'),
  slack: challenger('slack', 'Slack', 'townsfolk', 1, 'freestyle', 'the Egg Run', 0xe8e3d6, 0x775139, 'speckles', 'old-bess', {easy: 1450, medium: 4200, hard: 8500}),
  dace: challenger('dace', 'Dace', 'townsfolk', 1, 'sideBySide', 'Patch Job', 0x878b8c, 0xac2923, 'door', 'old-bess', {easy: 25.77, medium: 25, hard: 22}),
  finch: challenger('finch', 'Finch', 'townsfolk', 2, 'freestyle', 'the Lookout', 0x737c80, 0xeee8d9, 'stripe', 'rust-rhino', {easy: 2250, medium: 5000, hard: 10000}),
  'mr-penny': challenger('mr-penny', 'Mr Penny', 'townsfolk', 1, 'sideBySide', 'Work Completed', 0x21334c, 0xeee8d9, 'ruled', 'old-bess', {easy: 25.77, medium: 25, hard: 22}),
});

export function challengeWins(profile, id) {
  if (!savedLedger(profile)) {
    const paid = profile?.bowl?.challengesPaid;
    return new Set((Array.isArray(paid) ? paid : []).filter(key => typeof key === 'string' &&
      key.startsWith(`${id}/night-`) && /^[a-z-]+\/night-\d+$/.test(key))).size;
  }
  const marks = profile?.story?.ledger?.marks ?? [];
  return new Set(marks.filter(mark => typeof mark === 'string' &&
    mark.startsWith(`challenge/${id}/night-`) && /^challenge\/[a-z-]+\/night-\d+\/won$/.test(mark))).size;
}

export function challengeFor(profile, id, level = 'medium') {
  const row = BOWL_CHALLENGERS[id];
  if (!row || !levels.includes(level)) return null;
  const practice = level === 'easy' ? 0 : Math.min(3, challengeWins(profile, id));
  if (practice === 0) return {...row, practice};
  const show = SHOW_NIGHTS[row.night - 1];
  const freestyle = row.freestyle && {...row.freestyle, target: {...row.freestyle.target,
    [level]: Math.min(show.freestyle.target[level], Math.round(row.freestyle.target[level] * (1 + practice * .1)))}};
  const lapTarget = row.lapTarget && {...row.lapTarget,
    [level]: Math.max(bowlRivalLapTarget(row.rival, level), row.lapTarget[level] * (1 - practice * .02))};
  return {...row, practice, freestyle, lapTarget};
}
