// The ledger is optional even in a profile which already has other stories.
import {tinTownGateShut} from '../world/open/tin-town-exile.js';
import {applyChoice, bankHearth, createLedger} from './ledger.js';
import {chapterForNight} from './chapters.js';
import {replayTelling} from './ledger-replay.js';
import {registerStory, writeStory} from './story-save.js';
import {threadsAtBankedHearth} from '../world/open/parts/threads.js';
import {runBankedRoutines} from '../world/open/routine-run-rule.js';
import {daySecondsOf, outingAvailable, partOfDay, reserveOuting} from '../world/open/day-rule.js';
import {isHeld} from '../world/open/holds.js';
import {savedOpenRecord} from '../world/open/open-save.js';
import {mesaNeedsSecondOuting, settleMesaAtDusk} from '../world/jobs/day-3-mesa-rule.js';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const count = n => Number.isSafeInteger(n) && n >= 0;
const unavailable = 'This ledger cannot be read by this version of the game.';

function readable(entry) {
  return entry?.version === 1 && count(entry.seed) && entry.seed <= 0xffffffff &&
    count(entry.night) && entry.night > 0 && count(entry.stocks?.embers) && count(entry.stocks?.gas) &&
    object(entry.words) && object(entry.encounters) && typeof entry.feud === 'string' && count(entry.roadWord) &&
    (entry.extraHeatFrom === null || count(entry.extraHeatFrom)) &&
    Array.isArray(entry.marks) && Array.isArray(entry.made) && Array.isArray(entry.obligations) &&
    entry.obligations.every(object) && Array.isArray(entry.history) && entry.history.every(object);
}

// Apply against the current profile. A replayed bank request for the previous
// night cannot move time a second time.
function update(entry, night, operation) {
  if (!readable(entry)) return unavailable;
  if (entry.night !== night) return 'That night has already changed.';
  const {ledger} = operation(entry);
  return ledger === entry ? null : ledger;
}

registerStory({
  key: 'ledger',
  steps: ['begin', 'keeping'],
  stepOf: entry => readable(entry) ? 'keeping' : 'begin',
  writers: {
    begin: (entry, opening) => {
      if (readable(entry)) return null;
      if (Object.keys(entry).length) return unavailable;
      return {version: 1, ...createLedger(opening)};
    },
    choose: (entry, night, choice) => update(entry, night, ledger => applyChoice(ledger, choice)),
    bank: (entry, night) => update(entry, night, bankHearth),
    replay: (entry, night, played, expected, legacyValue) => {
      if (!readable(entry) || JSON.stringify(entry) !== expected) return 'The saved telling has changed. Play the night again to compare it.';
      return replayTelling(entry, played, night, legacyValue)?.ledger ?? 'Finish the night before keeping it.';
    },
  },
});

// Inspect the original container before writeStory normalizes it for reading.
// An unrecognized value may hold data from another build.
function writeLedger(profile, writer, ...args) {
  if (Object.hasOwn(profile ?? {}, 'story')) {
    const story = profile.story;
    if (!object(story) || story.version !== 1 || (Object.hasOwn(story, 'ledger') && !readable(story.ledger))) {
      return {ok: false, changed: false, profile, reason: unavailable};
    }
  }
  return writeStory(profile, 'ledger', writer, ...args);
}

export const beginLedger = (profile, opening) => writeLedger(profile, 'begin', opening);
export const recordLedgerChoice = (profile, night, choice) => writeLedger(profile, 'choose', night, choice);
// A first telling can end at the hearth after the player has already roamed.
export function bankLedgerHearth(profile, night) {
  const result = writeLedger(profile, 'bank', night);
  if (!result.ok || !result.changed) return result;
  const open = savedOpenRecord(result.profile);
  if (!open?.savePointId) return result;
  const story = {...result.profile.story, open: {...open, savePointId: null}};
  return {...result, profile: {...result.profile, story}};
}
export const replaceLedgerNight = (profile, night, played, expected, legacyValue) =>
  writeLedger(profile, 'replay', night, played, expected, legacyValue);
export function savedLedger(profile) {
  if (profile?.story?.version !== 1) return null;
  const entry = profile.story.ledger;
  return readable(entry) ? entry : null;
}

// OPEN-STATE supplies the world to its bank transaction and persists the result. The legacy ledger writer has no open world.
export function directBankedOpenWorld(world, {storyChoices, holds, view} = {}) {
  return storyChoices === true ? threadsAtBankedHearth({world, holds, view}) : world;
}


// A chapter banks its own night. Otherwise the open-world settlement moves
// the ledger and routine record together.
export function bankOpenHearth(world, night, {storyChoices, featureFlags, holds = [], view} = {}) {
  const camp = tinTownGateShut(world.open, featureFlags);
  if ((storyChoices !== true && !camp) || world.ledger.night !== night) return null;
  const current = chapterForNight(world.ledger, featureFlags, storyChoices);
  if (!['dusk', 'dark'].includes(partOfDay(daySecondsOf(world)))) return null;
  if (current && !current.finished) {
    // The camp advances to dawn without banking or skipping an unfinished chapter.
    if (!camp) return null;
    return {...world, open: {...world.open, day: {night, seconds: 0}}};
  }
  return bankStoryOpenWorld(world, {storyChoices, holds, view, mesaEnabled: featureFlags?.enabled('story-day-3') === true});
}

export function bankStoryOpenWorld(world, {storyChoices, holds = [], view, mesaEnabled = false} = {}) {
  const delivered = runBankedRoutines(world, {held: isHeld(holds, 'routines')});
  const {ledger} = bankHearth(mesaEnabled ? settleMesaAtDusk(delivered.ledger) : delivered.ledger);
  const open = {...delivered.open, resting: [], day: {night: ledger.night, seconds: 0}};
  const dawn = {...delivered, ledger, open};
  const worldAtDawn = mesaEnabled && mesaNeedsSecondOuting(ledger) ? reserveOuting(dawn) : dawn;
  return directBankedOpenWorld(worldAtDawn, {storyChoices, holds,
    view: {...view, partOfDay: 'dawn', outingAvailable: outingAvailable(worldAtDawn)}});
}
