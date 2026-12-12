// One candidate profile, containing the score, purse and ledger together. Storage belongs to the controller.
import {recordBowlScore, recordBowlSecret} from './bowl-save.js';
import {SAVE_EVENT_IDS} from './bowl-night.js';
import {BOWL_EVENT_NAMES, BOWL_CHALLENGE_LINES} from './bowl-lines.js';
import {BOWL_CHALLENGERS, CHALLENGE_PURSE, challengeWins} from './bowl-challengers.js';
import {savedLedger} from '../story/ledger-save.js';
import {savedOpenRecord} from '../world/open/open-save.js';
import {newOpenRecord} from '../world/open/open-record.js';
import {applyEffects} from '../world/open/open-effects.js';

export function challengeBankedNight(profile) {
  const open = savedOpenRecord(profile);
  return open ? open.day?.night ?? savedLedger(profile)?.night ?? 0 : 0;
}

export function settleChallengeBout(profile, result) {
  const none = reason => ({ok: false, changed: false, profile, purse: 0, reason});
  const row = BOWL_CHALLENGERS[result?.challengerId];
  if (!row || result?.complete !== true || typeof result.won !== 'boolean' || result.event !== row.event ||
      !Number.isSafeInteger(result.score) || result.score < 0 || result.bankedNight !== challengeBankedNight(profile))
    return none('Finish this bout before settling it.');
  if (profile?.story != null && (profile.story.version !== 1 ||
      profile.story.ledger != null && !savedLedger(profile) || profile.story.open != null && !savedOpenRecord(profile)) ||
      profile?.wasteland != null && profile.wasteland.version !== 1)
    return none('This saved career cannot be changed by this version of the game.');
  if (profile?.bowl?.challengesPaid != null && !Array.isArray(profile.bowl.challengesPaid))
    return none('This saved career cannot be changed by this version of the game.');
  const recorded = recordBowlScore(profile, SAVE_EVENT_IDS[row.event], result.score);
  if (!recorded.ok) return none(recorded.reason);
  let next = recorded.profile;
  if (!Array.isArray(result.foundTricks ?? [])) return none('Unknown Bowl discoveries.');
  for (const kind of result.foundTricks ?? []) {
    const secret = recordBowlSecret(next, kind);
    if (!secret.ok) return none(secret.reason);
    next = secret.profile;
  }
  const ledger = savedLedger(next), suffix = result.won ? 'won' : 'lost';
  const mark = `challenge/${row.id}/night-${result.bankedNight}/${suffix}`;
  const paidKey = `${row.id}/night-${result.bankedNight}`;
  const alreadyMarked = ledger ? ledger.marks.includes(mark)
    : result.won && (next.bowl?.challengesPaid ?? []).includes(paidKey);
  let purse = 0;
  if (!alreadyMarked) {
    // Menu bouts can precede the story. Only the story may begin its ledger.
    if (ledger) {
      const text = BOWL_CHALLENGE_LINES[result.won ? 'ledgerWon' : 'ledgerLost'](row.name, BOWL_EVENT_NAMES[row.event]);
      const {world} = applyEffects({ledger, open: savedOpenRecord(next) ?? newOpenRecord(), scrap: 0},
        {id: mark, effects: [{type: 'mark', id: mark}, {type: 'tell', sourceMark: mark, text}]});
      next = {...next, story: {...next.story, ledger: world.ledger}};
    }
    if (result.won) {
      const due = challengeWins(profile, row.id) ? CHALLENGE_PURSE.later : CHALLENGE_PURSE.first;
      const before = Number.isSafeInteger(next.wasteland?.scrap) && next.wasteland.scrap >= 0
        ? Math.min(1_000_000_000, next.wasteland.scrap) : 0;
      purse = Math.min(due, 1_000_000_000 - before);
      next = {...next, wasteland: {...next.wasteland, version: 1, scrap: before + purse}};
      // Keep the payment guard and wallet in the same candidate profile, even at the wallet cap.
      if (!ledger) next = {...next, bowl: {...next.bowl,
        challengesPaid: [...(next.bowl?.challengesPaid ?? []), paidKey]}};
    }
  }
  return {ok: true, profile: next, changed: next !== profile, purse, mark,
    alreadyPaid: result.won && alreadyMarked};
}
