import {registerStory, storyIsNewer, storyOf, writeStory} from './story-save.js';
import {replaceLedgerNight, savedLedger} from './ledger-save.js';
import {hasTelling, replayTelling} from './ledger-replay.js';
import {savedOpenRecord, settleOpenWorld} from '../world/open/open-save.js';

const KEY = 'night-5';
// NIGHT-5-COLD-ENDING added 'cold-night' at the end, so an older save's endings keep their order. An older game drops the
// name it does not know when it next writes the entry.
const endings = ['friends', 'alone', 'shared-fire', 'cold-town', 'cold-night'];
export const NIGHT_5_ENDINGS_TOTAL = endings.length;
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
      ledger: {version: 1, ...structuredClone(chapter.atStart.ledger)}, open: structuredClone(chapter.atStart.open),
    };
    const next = {endings: found([...found(entry.endings), chapter.lastNight.ending]),
      choices: choices([...choices(entry.choices), ...choices(chapter.seenChoices)])};
    if (entry.opening && JSON.stringify(next.endings) === JSON.stringify(entry.endings) &&
        JSON.stringify(next.choices) === JSON.stringify(entry.choices)) return null;
    return entry.opening ? next : {version: 1, opening, ...next};
  }},
});

const failure = (profile, reason) => ({ok: false, changed: false, profile, reason});
const stale = 'The saved career or night has changed. Start the night again.';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function unchangedEntry(profile, chapter, ownerId) {
  const atStart = chapter.savedAtStart;
  const ledger = savedLedger(profile);
  if (typeof ownerId !== 'string' || !ownerId || atStart?.ownerId !== ownerId ||
      !ledger || ledger.seed !== chapter.atStart?.ledger?.seed ||
      !same(ledger, atStart.ledger) || !same(savedOpenRecord(profile), atStart.open)) return false;
  if (ledger.night === 5) return true;
  const opening = replayOpening(profile, ledger);
  return !!opening && same(opening.ledger, chapter.atStart.ledger) && same(opening.open, chapter.atStart.open);
}

export function night5Record(profile) {
  if (storyIsNewer(profile)) return null;
  const entry = storyOf(profile)[KEY];
  return entry?.version === 1 ? entry : null;
}

export function night5Count(profile) {
  const entry = night5Record(profile);
  return {endings: found(entry?.endings).length, choices: choices(entry?.choices).length};
}

function replayOpening(profile, current) {
  const opening = night5Record(profile)?.opening;
  if (!(current?.night > 5) || !opening) return null;
  const saved = {story: {version: 1, ledger: opening.ledger, open: opening.open}};
  const ledger = savedLedger(saved), open = savedOpenRecord(saved);
  const currentOpen = savedOpenRecord(profile);
  if (ledger?.night !== 5 || ledger.seed !== current.seed || !open ||
      currentOpen && open.landSeed !== currentOpen.landSeed) return null;
  return {ledger, open};
}

export const night5ReplayAvailable = (profile, ledger = savedLedger(profile)) => !!replayOpening(profile, ledger);

export function night5ReplayWorld(profile, world) {
  const opening = replayOpening(profile, world.ledger);
  return opening ? {...world, ...structuredClone(opening)} : world;
}

export function settleNight5(profile, chapter, {pay = 0, ownerId} = {}) {
  if (!complete(chapter)) return failure(profile, 'Finish the night before keeping it.');
  if (!unchangedEntry(profile, chapter, ownerId)) return failure(profile, stale);
  const kept = savedLedger(profile);
  if (kept?.night > 5) {
    const replay = replayTelling(kept, chapter.ledger, 5);
    if (!replay) return failure(profile, 'That telling cannot be compared.');
    const expected = JSON.stringify(chapter.savedAtStart.ledger);
    return {...discoverNight5Replay(profile, chapter, expected, {ownerId}), replay: {expected, differences: replay.differences}};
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

export function discoverNight5Replay(profile, chapter, expected, {ownerId} = {}) {
  if (!complete(chapter)) return failure(profile, 'Finish the night before keeping it.');
  if (!unchangedEntry(profile, chapter, ownerId)) return failure(profile, stale);
  const kept = savedLedger(profile);
  if (kept.night <= 5 || JSON.stringify(kept) !== expected)
    return failure(profile, 'The saved telling has changed. Play the night again to compare it.');
  return writeStory(profile, KEY, 'discover', chapter);
}

export function keepNight5Replay(profile, chapter, expected, {ownerId} = {}) {
  if (!complete(chapter)) return failure(profile, 'Finish the night before keeping it.');
  if (!unchangedEntry(profile, chapter, ownerId)) return failure(profile, stale);
  const record = night5Record(profile);
  const seen = choices(record?.choices);
  if (!found(record?.endings).includes(chapter.lastNight.ending) || choices(chapter.seenChoices).some(id => !seen.includes(id)))
    return failure(profile, 'Save these discoveries before keeping this telling.');
  return replaceLedgerNight(profile, 5, chapter.ledger, expected);
}
