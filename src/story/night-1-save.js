// Night 1 is optional. Loading never writes it; the app uses the existing
// verified backup and profile transaction for the completed telling.
import {beginLedger, recordLedgerChoice, bankLedgerHearth, savedLedger} from './ledger-save.js';
import {createLedger, applyChoice, bankHearth} from './ledger.js';
import {replayTelling, hasTelling} from './ledger-replay.js';
import {registerStory, writeStory} from './story-save.js';
const complete = chapter => chapter?.completed && chapter.ledger?.night === 2 && hasTelling(chapter.ledger, 1);
registerStory({key: 'night-1', steps: ['begin', 'done'], stepOf: entry => entry.version === 1 ? 'done' : 'begin',
  writers: {finish: (entry, record) => Object.keys(entry).length && entry.version !== 1
    ? 'This night belongs to another version of the game.' : record}});
const recordOf = chapter => ({version: 1, route: chapter.route, pie: chapter.pie === true,
  arrived: chapter.pot.lumps, ledger: structuredClone(chapter.ledger)});
// A skipped Night 1 has the documented four-ember dawn. This baseline is
// transient until the player confirms the comparison, preserving old Night 2.
function withSkippedNight1(kept) {
  if (hasTelling(kept, 1)) return kept;
  let baseline = createLedger({seed: kept.seed, night: 1, embers: 0});
  baseline = applyChoice(baseline, {id: 'night-1/delivery', effects: [{type: 'stock', stock: 'embers', by: 5}]}).ledger;
  baseline = bankHearth(baseline).ledger;
  return {...kept, history: [...baseline.history, ...kept.history]};
}
function failure(profile, reason) {return {ok: false, profile, changed: false, reason};}
export function settleNight1(profile, chapter) {
  if (!complete(chapter)) return failure(profile, 'Finish the night before keeping it.');
  const kept = savedLedger(profile);
  if (kept) {
    const replay = replayTelling(withSkippedNight1(kept), chapter.ledger, 1);
    if (!replay) return failure(profile, 'That telling cannot be compared.');
    return {ok: true, changed: false, profile, replay: {expected: JSON.stringify(kept), differences: replay.differences}};
  }
  let result = beginLedger(profile, chapter.opening);
  if (!result.ok) return {...result, profile};
  for (const choice of chapter.journal) {
    result = recordLedgerChoice(result.profile, 1, choice);
    if (!result.ok) return {...result, profile};
  }
  result = bankLedgerHearth(result.profile, 1);
  if (!result.ok) return {...result, profile};
  const written = writeStory(result.profile, 'night-1', 'finish', recordOf(chapter));
  return written.ok ? written : {...written, profile};
}
export function keepNight1Replay(profile, chapter, expected) {
  if (!complete(chapter)) return failure(profile, 'Finish the night before keeping it.');
  const kept = savedLedger(profile);
  if (!kept || JSON.stringify(kept) !== expected) return failure(profile, 'The saved telling has changed. Play the night again to compare it.');
  const replay = replayTelling(withSkippedNight1(kept), chapter.ledger, 1);
  if (!replay) return failure(profile, 'That telling cannot be compared.');
  const written = writeStory(profile, 'night-1', 'finish', recordOf(chapter));
  if (!written.ok) return written;
  return {...written, profile: {...written.profile, story: {...written.profile.story, ledger: replay.ledger}}};
}
