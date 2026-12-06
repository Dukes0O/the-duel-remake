import {registerStory, storyOf, writeStory} from './story-save.js';
import {replaceLedgerNight, savedLedger} from './ledger-save.js';
import {hasTelling, replayTelling} from './ledger-replay.js';
import {settleOpenWorld} from '../world/open/open-save.js';

const KEY = 'night-5';
const endings = ['friends', 'alone', 'shared-fire', 'cold-town'];
const choices = words => [...new Set(Array.isArray(words) ? words.filter(word =>
  typeof word === 'string' && /^[a-z0-9/-]{1,60}$/.test(word)) : [])].slice(0, 36);
const found = words => Array.isArray(words) ? endings.filter(ending => words.includes(ending)) : [];
const complete = chapter => chapter?.completed === true && endings.includes(chapter.lastNight?.ending) &&
  chapter.ledger?.night === 6 && hasTelling(chapter.ledger, 5);

registerStory({
  key: KEY, steps: ['begin', 'done'], stepOf: entry => entry.version === 1 ? 'done' : 'begin',
  writers: {discover(entry, chapter) {
    if (Object.keys(entry).length && entry.version !== 1) return 'This night belongs to another version of the game.';
    const opening = entry.opening ?? {
      ledger: structuredClone(chapter.atStart.ledger), open: structuredClone(chapter.atStart.open),
    };
    const next = {version: 1, opening, endings: found([...found(entry.endings), chapter.lastNight.ending]),
      choices: choices([...choices(entry.choices), ...choices(chapter.seenChoices)])};
    if (entry.opening && JSON.stringify(next.endings) === JSON.stringify(entry.endings) &&
        JSON.stringify(next.choices) === JSON.stringify(entry.choices)) return null;
    return next;
  }},
});

const failure = (profile, reason) => ({ok: false, changed: false, profile, reason});

export function night5Record(profile) {
  const entry = storyOf(profile)[KEY];
  return entry?.version === 1 ? entry : null;
}

export function night5Count(profile) {
  const entry = night5Record(profile);
  return {endings: found(entry?.endings).length, choices: choices(entry?.choices).length};
}

export function night5ReplayWorld(profile, world) {
  const opening = night5Record(profile)?.opening;
  if (world.ledger.night <= 5 || !opening || opening.ledger?.night !== 5 ||
      opening.ledger.seed !== world.ledger.seed || !opening.open) return world;
  return {...world, ledger: structuredClone(opening.ledger), open: structuredClone(opening.open)};
}

export function settleNight5(profile, chapter, {pay = 0} = {}) {
  if (!complete(chapter)) return failure(profile, 'Finish the night before keeping it.');
  const kept = savedLedger(profile);
  if (kept?.night > 5) {
    const replay = replayTelling(kept, chapter.ledger, 5);
    if (!replay) return failure(profile, 'That telling cannot be compared.');
    return {ok: true, changed: false, profile,
      replay: {expected: JSON.stringify(kept), differences: replay.differences}};
  }
  if (kept?.night !== 5) return failure(profile, 'The saved night has changed.');
  const settled = settleOpenWorld(profile, chapter.world,
    {atStart: chapter.atStart, savedAtStart: chapter.savedAtStart, atBank: true});
  if (!settled.ok) return {...settled, profile};
  const wrote = writeStory(settled.profile, KEY, 'discover', chapter);
  if (!wrote.ok) return {...wrote, profile};
  const career = wrote.profile.wasteland;
  const award = Number.isSafeInteger(pay) && pay > 0 && career?.version === 1 && career.discoveredGate;
  const earned = award ? Math.min(1_000_000_000, (career.scrap ?? 0) + pay) : null;
  return {...wrote, changed: settled.changed || wrote.changed, profile: award
    ? {...wrote.profile, wasteland: {...career, scrap: earned}} : wrote.profile};
}

export function keepNight5Replay(profile, chapter, expected, {replace = true} = {}) {
  if (!complete(chapter)) return failure(profile, 'Finish the night before keeping it.');
  const kept = savedLedger(profile);
  if (!kept || kept.night <= 5 || JSON.stringify(kept) !== expected)
    return failure(profile, 'The saved telling has changed. Play the night again to compare it.');
  const result = replace ? replaceLedgerNight(profile, 5, chapter.ledger, expected) : {ok: true, profile, changed: false};
  if (!result.ok) return result;
  const wrote = writeStory(result.profile, KEY, 'discover', chapter);
  return wrote.ok ? {...wrote, changed: result.changed || wrote.changed} : {...wrote, profile};
}

