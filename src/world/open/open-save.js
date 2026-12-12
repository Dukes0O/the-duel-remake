// OPEN-STATE: optional versioned story record. Work with profile values only.
// App owns the job outcome, player identity and storage write.
import {featureFlags} from '../../feature-flags.js';
import {readableTrade} from './open-record.js';
import {tradeReturnEffects} from './trade-rule.js';
import {applyEffects} from './open-effects.js';
import {savedMissionBoard, writeMissionBoard} from '../../story/mission-board-save.js';
import {registerStory, writeStory} from '../../story/story-save.js';
import {bankOpenHearth, savedLedger} from '../../story/ledger-save.js';
import {rememberWorldFound} from '../world-save.js';
import {GROUND_COLUMNS, GROUND_ROWS, OPEN_RECORD_VERSION, newOpenRecord, readableRoutine} from './open-record.js';
import {ROUTINES} from './content/routines.js';
import {DARK_START} from './day-rule.js';
import {readableHome} from './home-rule.js';
import {promoteSavedHarm, readablePeopleHarm} from '../jobs/people-harm.js';
import {readableTown} from './wall-town-notice-rule.js';
import {EXILE_HEARTH_SAVE, readableTinTownExile, returningAfterAmends, tinTownGateShut} from './tin-town-exile.js';

const MAX_SCRAP = 1_000_000_000; // normalizeWasteland's wallet ceiling
export const OPEN_JOURNAL_LIMIT = 512; // saved rows; progress takes priority over this target
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const isSavePointId = value => typeof value === 'string' && /^[a-z][a-z0-9-]*$/.test(value);
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const learners = new Map(ROUTINES.map(row => [row.id, [...row.learner.people, row.learner.otherwise].map(person => person.id)]));
const unavailable = 'This open land cannot be read by this version of the game.';
const failure = (profile, reason) => ({ok: false, changed: false, profile, reason});

// A saved snapshot has no loose cargo. Refund it in that candidate only; failed saves and retries keep the live world.
export function withReturnedTradeScrap(world, part) {
  if (!part?.on || part.returned) return world;
  const id = part.returnId;
  if (world.ledger.marks.includes(id)) return world;
  const effects = tradeReturnEffects(world, part.loads ?? []);
  return effects.length ? applyEffects(world, {id, effects: [...effects, {type: 'mark', id}]}).world : world;
}

function readable(entry) {
  return (entry?.version === 1 || (entry?.version === OPEN_RECORD_VERSION &&
    (entry.savePointId === null || isSavePointId(entry.savePointId)))) &&
    count(entry.landSeed) && entry.landSeed <= 0xffffffff &&
    Array.isArray(entry.found) && entry.found.every(id => typeof id === 'string') &&
    object(entry.stages) && object(entry.favours) && object(entry.feuds) && object(entry.threads) &&
    object(entry.crossings) && Array.isArray(entry.resting) &&
    object(entry.car) && Number.isFinite(entry.car.dirt) && entry.car.dirt >= 0 && entry.car.dirt <= 1 &&
    (entry.car.armour == null || (Number.isFinite(entry.car.armour) && entry.car.armour >= 0)) &&
    (!Object.hasOwn(entry, 'routines') || (object(entry.routines) &&
      [...learners].every(([id, ids]) => !Object.hasOwn(entry.routines, id) || readableRoutine(entry.routines[id], ids)))) &&
    (!Object.hasOwn(entry, 'day') || (count(entry.day?.night) && entry.day.night > 0 &&
      Number.isFinite(entry.day.seconds) && entry.day.seconds >= 0 && entry.day.seconds <= DARK_START)) &&
    (!Object.hasOwn(entry, 'outingNight') || (count(entry.outingNight) && entry.outingNight > 0)) &&
    // HOME-GROUND-1: the player's own ground, only once he has been given it with the switch on.
    (!Object.hasOwn(entry, 'home') || readableHome(entry.home)) &&
    (!Object.hasOwn(entry, 'wallTown') || readableTown(entry.wallTown)) &&
    (!Object.hasOwn(entry, 'trade') || readableTrade(entry.trade)) &&
    Array.isArray(entry.driven) && entry.driven.every(square => count(square) && square < GROUND_COLUMNS * GROUND_ROWS) &&
    Array.isArray(entry.journal) && entry.journal.every(object);
}

const badHarm = record => object(record) && Object.hasOwn(record, 'peopleHarm') && !readablePeopleHarm(record.peopleHarm);
const badExile = record => object(record) && Object.hasOwn(record, 'tinTownExile') &&
  (!readableTinTownExile(record.tinTownExile) || !readablePeopleHarm(record.peopleHarm) || record.peopleHarm.killings < 2 ||
    record.tinTownExile.amends.some(({personId}) =>
      record.peopleHarm.people[personId]?.kind !== 'resident' || record.peopleHarm.people[personId].health !== 0));

// Give old careers the hearth fallback on read. A damaged optional injuries
// field does not displace a readable career or cause a write on load.
function migrateOpenRecord(entry) {
  if (!readable(entry)) return null;
  let current = entry.version === 1 ? {...entry, version: OPEN_RECORD_VERSION, savePointId: null} : entry;
  if (badExile(current)) {
    const {tinTownExile, ...kept} = current;
    current = kept;
  }
  if (!badHarm(current)) return current;
  const {peopleHarm, ...kept} = current;
  const promoted = promoteSavedHarm(peopleHarm);
  return readablePeopleHarm(promoted) ? {...kept, peopleHarm: promoted} : kept;
}

registerStory({
  key: 'open',
  steps: ['begin', 'keeping'],
  stepOf: entry => readable(entry) ? 'keeping' : 'begin',
  writers: {settle: (entry, record) => same(migrateOpenRecord(entry), record) ? null : record},
});

export function savedOpenRecord(profile) {
  return profile?.story?.version === 1 ? migrateOpenRecord(profile.story.open) : null;
}

// Authored jobs bank their own story. Add harm to that same candidate
// profile instead of making a storage write or replaying open settlement.
export function keepPeopleHarmAtStorySave(profile, harm, atStart, seed, {exile, exileAtStart} = {}) {
  if ((!harm || same(harm, atStart)) && (!exile || same(exile, exileAtStart))) return {ok: true, profile};
  const previous = savedOpenRecord(profile);
  if ((Object.hasOwn(profile.story ?? {}, 'open') && !previous) || !readablePeopleHarm(harm) ||
      (exile && badExile({tinTownExile: exile, peopleHarm: harm}))) return failure(profile, unavailable);
  if (!same(previous?.peopleHarm ?? null, atStart ?? null) ||
      !same(previous?.tinTownExile ?? null, exileAtStart ?? null))
    return failure(profile, 'The saved injuries or amends have changed.');
  const record = previous ?? newOpenRecord({seed: savedLedger(profile)?.seed ?? seed});
  return writeStory(profile, 'open', 'settle', {...record, peopleHarm: structuredClone(harm),
    ...(exile ? {tinTownExile: structuredClone(exile)} : {})});
}

const isBeat = beat => typeof beat === 'string' || beat === null;
const isBurn = row => row.type === 'site' && row.after === 'burned';

// The readers use findLast in append order. thread-rule reads the last arrival
// per thread and beat, including arrivals that start a thread. The director
// reads the last start among its roster, so keep the last start per thread and
// its position relative to other starts. site-view reads the last burn per site.
function lastRuleRows(journal) {
  const arrivals = new Map(), starts = new Map(), burns = new Map();
  journal.forEach((row, index) => {
    if (typeof row.key !== 'string') return;
    if (row.type === 'thread') {
      if (isBeat(row.after?.beat)) arrivals.set(JSON.stringify([row.key, row.after.beat]), index);
      if (row.before === null) starts.set(row.key, index);
    }
    if (isBurn(row)) burns.set(row.key, index);
  });
  return new Set([...arrivals.values(), ...starts.values(), ...burns.values()]);
}

// Only called for banked, older nights. Trade receipts contain an outing,
// night, tick and tap counter; none is read again after that night. Also
// recognise older summaries, whose last numeric component was already removed.
function tradeSummaryPrefix(prefix) {
  if (/^trade\/return\/\d+(?:\/\d+)?$/.test(prefix)) return 'trade/return';
  if (!/^trade\/outing\/\d+\/\d+\/(deal|look|heard|mend|accept|broken|broadcast)\//.test(prefix)) return prefix;
  return prefix.replace(/^trade\/outing\/\d+\/\d+\//, 'trade/outing/')
    .replace(/\/\d+(?=\/|$)/g, '');
}

function summaryGroup(row) {
  if (row.type === 'summary') {
    if (typeof row.choicePrefix === 'string') return {choicePrefix: tradeSummaryPrefix(row.choicePrefix)};
    if ((row.kind === 'thread-arrival' || row.kind === 'thread-start') &&
      typeof row.thread === 'string' && isBeat(row.beat)) return {kind: row.kind, thread: row.thread, beat: row.beat};
    if (row.kind === 'site-burn' && typeof row.site === 'string') return {kind: row.kind, site: row.site};
    return null;
  }
  if (row.type === 'thread') {
    if (typeof row.key !== 'string' || !isBeat(row.after?.beat)) return null;
    return {kind: row.before === null ? 'thread-start' : 'thread-arrival', thread: row.key, beat: row.after.beat};
  }
  if (isBurn(row)) return typeof row.key === 'string' ? {kind: 'site-burn', site: row.key} : null;
  // A service appends /3. A crossing, a recovery and a night carry a growing
  // count anywhere in the id (checkpoint/<cp>/crossing-17/won,
  // checkpoint/night-3/recovery-2/lift), so those counts go wherever they are.
  // Other numbers belong to a name (mall-road-2) and stay.
  return {choicePrefix: tradeSummaryPrefix(row.choiceId).replace(/\/\d+$/, '')
    .replace(/(\/(?:crossing|recovery|night))-\d+(?=\/|$)/g, '$1')};
}

// At a bank or above the ceiling, fold every eligible row in one pass. Keep
// the last banked night and newer rows exact for the current choice-id readers
// in effects, sites, buildings and checkpoints. Unknown rows also survive.
// The recollection page and replay read the separate ledger. Summaries have
// an inclusive night range and no choiceId or night, so they never act as choices.
export function compactOpenJournal(record, bankedNight, {atBank = false} = {}) {
  if (!atBank && record.journal.length <= OPEN_JOURNAL_LIMIT)
    return {record, overflow: 0};
  const audit = new Set(['find', 'site', 'favour', 'scrap', 'town', 'feud', 'trade']);
  const summaries = new Map();
  const latest = lastRuleRows(record.journal);
  const older = night => count(night) && night < bankedNight;
  const ordered = record.journal.map((row, index) => ({row, index})).sort((a, b) =>
    (a.row.fromNight ?? a.row.night ?? Infinity) - (b.row.fromNight ?? b.row.night ?? Infinity) || a.index - b.index);
  const folded = new Set();
  for (const {row, index} of ordered) {
    const summary = row.type === 'summary';
    if (summary) {
      if (!count(row.entries) || !count(row.fromNight) || !older(row.toNight) || row.fromNight > row.toNight) continue;
    } else if (latest.has(index) || !older(row.night) || typeof row.choiceId !== 'string' ||
      !(audit.has(row.type) || row.type === 'thread')) continue;
    const group = summaryGroup(row);
    if (!group) continue;
    const key = JSON.stringify(group);
    const first = summary ? row.fromNight : row.night, last = summary ? row.toNight : row.night;
    const previous = summaries.get(key);
    summaries.set(key, {type: 'summary', ...group,
      fromNight: Math.min(previous?.fromNight ?? first, first), toNight: Math.max(previous?.toNight ?? last, last),
      entries: (previous?.entries ?? 0) + (summary ? row.entries : 1)});
    folded.add(index);
  }
  // The relative order of every exact row matters to findLast rule readers.
  const kept = record.journal.filter((row, index) => !folded.has(index));
  const journal = [...summaries.values(), ...kept];
  const next = same(journal, record.journal) ? record : {...record, journal};
  return {record: next, overflow: Math.max(0, journal.length - OPEN_JOURNAL_LIMIT)};
}

export function openScrapBalance(profile) {
  const amount = profile?.wasteland?.scrap;
  return Number.isFinite(amount) ? Math.max(0, Math.min(Math.floor(amount), MAX_SCRAP)) : 0;
}

export function spendScrap(profile, amount, reason) {
  const price = count(amount) ? amount : 0;
  const balance = openScrapBalance(profile);
  const taken = Math.min(balance, price);
  return {
    profile: taken ? {...profile, wasteland: {...profile.wasteland, scrap: balance - taken}} : profile,
    taken, owed: price - taken, reason,
  };
}

export function settleOpenWorld(profile, world, {atStart = null, savedAtStart = null, atBank = false,
    savePointId} = {}) {
  const open = migrateOpenRecord(world?.open);
  if (!object(profile) || !open || badHarm(world.open) || badExile(world.open) || !count(world.scrap) ||
    (savePointId !== undefined && savePointId !== null && !isSavePointId(savePointId))) return failure(profile, unavailable);
  const story = profile.story;
  const ledgerBefore = savedLedger(profile);
  const recordBefore = savedOpenRecord(profile);
  if (Object.hasOwn(profile, 'story') && (!object(story) || story.version !== 1 ||
    (Object.hasOwn(story, 'ledger') && !ledgerBefore) || (Object.hasOwn(story, 'open') && !recordBefore)))
    return failure(profile, unavailable);

  // Refuse stale ledger or record writes. A separate wallet gain can still
  // survive settlement when the open run can be paid for in full.
  if (savedAtStart && (!same(ledgerBefore, savedAtStart.ledger) || !same(recordBefore, savedAtStart.open)))
    return failure(profile, 'The saved open land has changed.');
  if (world.missionBoard && !same(savedMissionBoard(profile), atStart?.missionBoard ?? null))
    return failure(profile, 'The saved mission board has changed.');
  const delta = world.scrap - (atStart?.scrap ?? openScrapBalance(profile));
  let next = profile;
  if (delta < 0) {
    const spent = spendScrap(profile, -delta, 'open-world');
    if (spent.owed) return failure(profile, 'The scrap carried at the start is no longer available.');
    next = spent.profile;
  } else if (delta > 0) {
    const scrap = Math.min(MAX_SCRAP, openScrapBalance(profile) + delta);
    next = {...profile, wasteland: {...profile.wasteland, scrap}};
  }

  const ledger = {version: 1, ...world.ledger};
  if (!savedLedger({story: {version: 1, ledger}})) return failure(profile, unavailable);
  if (world.missionBoard) {
    const boardWrite = writeMissionBoard(next, world.missionBoard);
    if (!boardWrite.ok) return failure(profile, boardWrite.reason);
    next = boardWrite.profile;
  }
  const found = [...new Set([...(recordBefore?.found ?? []), ...open.found])];
  const bankedNight = ledger.history.reduce((last, row) => row.type === 'night' &&
    row.choiceId === 'bank/' + row.night && count(row.night) && row.night < ledger.night ? Math.max(last, row.night) : last, 0);
  const location = savePointId !== undefined ? savePointId : atBank ? null : recordBefore?.savePointId ?? null;
  const compacted = compactOpenJournal({...recordBefore, ...open, found, savePointId: location}, bankedNight, {atBank});
  const record = compacted.record;
  if (compacted.overflow) console.warn('Open journal target exceeded; all progress is kept.',
    {entries: record.journal.length, target: OPEN_JOURNAL_LIMIT});
  const written = writeStory(next, 'open', 'settle', structuredClone(record));
  if (!written.ok) return failure(profile, written.reason);
  next = written.profile;
  if (!same(ledgerBefore, ledger)) next = {...next, story: {...next.story, ledger: structuredClone(ledger)}};
  for (const site of found) next = rememberWorldFound(next, site);
  // CREW-STORY-JOIN: a freed Jax joins once, without changing the selected crew or earlier unlocks.
  if (record.home?.mule?.freed && next.wasteland?.version === 1) {
    const crew = next.wasteland.crew ?? {}, unlocked = crew.unlocked ?? ['rook'];
    if (!unlocked.includes('jax')) next = {...next, wasteland: {...next.wasteland, crew: {...crew, unlocked: [...unlocked, 'jax']}}};
  }
  return {ok: true, changed: next !== profile, profile: next, reason: ''};
}


// Use the world at a finished-step boundary. The caller installs these marks only after saving the profile.
export function settleOpenSavePoint(profile, world, {pointId, daySeconds, atStart, savedAtStart,
    flags = featureFlags} = {}) {
  const enabled = pointId === EXILE_HEARTH_SAVE ? returningAfterAmends(savedAtStart?.open, world?.open, flags) :
    pointId === 'tin-town-camp' ? tinTownGateShut(world?.open, flags) : flags?.enabled?.('save-points') === true;
  if (!enabled) return failure(profile, 'Save points are not available.');
  const night = world?.ledger?.night;
  if (!isSavePointId(pointId) || !readable(world?.open) || !count(night) || night === 0 ||
    night !== atStart?.ledger?.night || !count(atStart?.scrap) || !object(savedAtStart) ||
    !Number.isFinite(daySeconds) || daySeconds < 0 || daySeconds > DARK_START)
    return failure(profile, 'The save point cannot keep this outing.');

  const open = {...world.open, day: {night, seconds: daySeconds}};
  const savePointId = pointId === EXILE_HEARTH_SAVE ? null : pointId;
  const updated = settleOpenWorld(profile, {...world, open}, {atStart, savedAtStart, savePointId});
  if (!updated.ok) return updated;
  const ledger = savedLedger(updated.profile), record = savedOpenRecord(updated.profile);
  return {...updated, atStart: {...world, ledger, open: record}, savedAtStart: {ledger, open: record}};
}

export function settleOpenHearth(profile, world, {night, storyChoices, featureFlags, holds, view, ...settlement} = {}) {
  const kept = savedLedger(profile);
  if ((kept && kept.night !== night) || !readable(world?.open)) return failure(profile, 'That night cannot be banked.');
  const banked = bankOpenHearth(world, night, {storyChoices, featureFlags, holds, view});
  if (!banked) return failure(profile, 'That night cannot be banked.');
  const camp = tinTownGateShut(banked.open, featureFlags) ? 'tin-town-camp' : undefined;
  return settleOpenWorld(profile, banked, {...settlement, atBank: true, savePointId: camp});
}
