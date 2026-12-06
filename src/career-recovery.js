// SAVE-COPY-FILES: the way back when Chrome has lost the career. Nothing here changes a save until the player presses
// a button, and before anything is cleared, what is left in the browser is written to the saves folder.
import {LEGACY_SHARED_BEST_KEY, parseCareerExport} from './career-backup.js';
import {ARCHIVE_POINTER_KEY} from './career-archives.js';
import {ORIGIN_JOURNAL_KEY, ORIGIN_POINTER_KEY, importBudgetCareer, prepareCareerBudget} from './career-budget.js';
import {hasCareerData, sendLeftover} from './career-copy.js';
import {PLAYERS_KEY} from './progression.js';
import {LEADERBOARD_KEY} from './leaderboard.js';
import {GHOST_KEY} from './ghost.js';

const PRIMARY_ID = 'origin-primary-v1';
export const LOST_CODE = 'CAREER_COPY_LOST';
export const CONFIRM_NEW = 'Start a new career? The old career will not come back in the game. ' +
  'What is left of it is saved on this laptop first.';

const isBrowserCareerKey = key => key.startsWith('the-duel-') || key.startsWith('duel_') ||
  key === ORIGIN_JOURNAL_KEY || key === ORIGIN_POINTER_KEY;
const withBigInts = (_key, value) => typeof value === 'bigint' ? {$townBigInt: String(value)} : value;
const exact = value => JSON.stringify(value, withBigInts);

function browserKeys(physical) {
  const keys = [];
  for (let index = 0; index < physical.length; index++) {
    const key = physical.key(index);
    if (isBrowserCareerKey(key)) keys.push(key);
  }
  return keys;
}

async function defaultTownStore() {
  const {createTownStore} = await import('./town/town-store.js');
  return createTownStore();
}

export function playerNames(text) {
  const raw = parseCareerExport(text).entries[PLAYERS_KEY];
  const names = raw ? JSON.parse(raw).players.map(player => player.name) : [];
  if (!names.length) return 'one driver';
  return names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
}

export function copySentence({savedAt, text}, locale) {
  const when = new Date(savedAt).toLocaleString(locale, {dateStyle: 'long', timeStyle: 'short'});
  return 'Chrome lost the saved career. A copy saved on this laptop at ' + when + ' holds ' + playerNames(text) + '.';
}

// Whatever the browser still has. A part that cannot be read stops the recovery, so nothing is cleared unseen.
export async function collectLeftover({physical, store, townStore, now = () => new Date()}) {
  const browser = {};
  for (const key of browserKeys(physical)) browser[key] = physical.getItem(key);
  const snapshot = await store.load(PRIMARY_ID) ?? null;
  const {towns, copies: townCopies} = townStore ? await townStore.everyRecord() : {towns: [], copies: []};
  return JSON.stringify({format: 'the-duel-leftover', version: 1, savedAt: now().toISOString(),
    browser, snapshot, towns, townCopies}, withBigInts);
}

function clearBrowserCareer(physical) {
  for (const key of browserKeys(physical)) physical.removeItem(key);
}

const rows = (entries, key, current, archived) => {
  if (!entries[key]) return 0;
  const value = JSON.parse(entries[key]);
  return (value[current]?.length ?? 0) + (value[archived]?.length ?? 0);
};

// Read the stored career back and compare it with the copy it came from.
function verifyLoaded(archive, saved) {
  const rebuilt = new Set([LEADERBOARD_KEY, GHOST_KEY, ARCHIVE_POINTER_KEY, LEGACY_SHARED_BEST_KEY]);
  const entries = saved?.entries;
  const same = entries && Object.entries(archive.entries)
    .every(([key, value]) => rebuilt.has(key) || entries[key] === value);
  if (!same ||
    rows(entries, LEADERBOARD_KEY, 'entries', 'archivedEntries') !==
      rows(archive.entries, LEADERBOARD_KEY, 'entries', 'archivedEntries') + (archive.archives?.leaderboardRows.length ?? 0) ||
    rows(entries, GHOST_KEY, 'records', 'archivedRecords') !==
      rows(archive.entries, GHOST_KEY, 'records', 'archivedRecords') + (archive.archives?.ghostRows.length ?? 0)) {
    throw new Error('The loaded career could not be verified.');
  }
}

// `storage` is the running career store when startup got that far (an empty career). Without it Chrome's copy is
// missing: the stale journal is cleared and a fresh store is made before the import.
export async function loadSavedCopy({text, physical, store, writer, storage = null, townStore, send = sendLeftover,
  now} = {}) {
  const archive = parseCareerExport(text);
  if (storage ? hasCareerData(storage) : await store.load(PRIMARY_ID)) {
    throw new Error('A saved career is already here. Nothing was changed.');
  }
  const records = archive.townRecords ?? [];
  const townIds = records.map(record => record.id);
  if (records.length || globalThis.indexedDB) townStore ??= await defaultTownStore();
  writer?.assertActive();
  await send(await collectLeftover({physical, store, townStore, now}));
  writer?.assertActive();
  if (!storage) {
    clearBrowserCareer(physical);
    // This page already holds the writer lock, claimed by the start that found the career missing.
    const held = writer && {claim() {}, assertActive: () => writer.assertActive()};
    storage = (await prepareCareerBudget({physical, store, writer: held})).storage;
  }
  // Towns first: until the career itself is in, the next start offers this copy again.
  if (records.length) {
    await townStore.install(records);
    const saved = await townStore.towns(townIds);
    if (saved.some((record, index) => exact(record) !== exact(records[index]))) {
      throw new Error('The loaded towns could not be verified.');
    }
  }
  await importBudgetCareer(text, {storage, store});
  await storage.flush();
  verifyLoaded(archive, await store.load(PRIMARY_ID));
}

// Only for a career Chrome has lost, with no copy to load.
export async function startNewCareer({physical, store, writer, townStore, send = sendLeftover, now} = {}) {
  if (await store.load(PRIMARY_ID)) throw new Error('A saved career is already here. Nothing was changed.');
  writer?.assertActive();
  if (globalThis.indexedDB) townStore ??= await defaultTownStore();
  await send(await collectLeftover({physical, store, townStore, now}));
  writer?.assertActive();
  clearBrowserCareer(physical);
}

export function showCopyFound(root, {sentence, onLoad, reload = () => globalThis.location.reload()}) {
  root.innerHTML = '<section class="backup-blocked" role="alert"><p class="eyebrow">SAVED CAREER FOUND</p>' +
    '<h1>WE FOUND A COPY.</h1><p id="backup-error"></p>' +
    '<button type="button" id="copy-load">Load this copy</button><p id="copy-status" role="status"></p></section>';
  root.querySelector('#backup-error').textContent = sentence;
  const button = root.querySelector('#copy-load'), status = root.querySelector('#copy-status');
  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Loading the copy.';
    try {
      await onLoad();
      reload();
    } catch (error) {
      console.error(error);
      status.textContent = 'That did not work. Nothing was thrown away. Reload the page and try again.';
    }
  });
}

// Added under the existing recovery screen when the laptop holds no copy.
export function addStartNewCareer(root, {onStart, confirm = text => globalThis.confirm(text),
  reload = () => globalThis.location.reload()}) {
  root.querySelector('.backup-blocked').insertAdjacentHTML('beforeend',
    '<p id="new-career-note">No saved copy was found on this laptop. You can start a new career.</p>' +
    '<button type="button" id="new-career">Start a new career</button><p id="new-career-status" role="status"></p>');
  const button = root.querySelector('#new-career'), status = root.querySelector('#new-career-status');
  button.addEventListener('click', async () => {
    if (!confirm(CONFIRM_NEW)) return;
    button.disabled = true;
    try {
      await onStart();
      reload();
    } catch (error) {
      console.error(error);
      button.disabled = false;
      status.textContent = 'What is left of the old career could not be saved on this laptop, so nothing was ' +
        'changed. Close the game window, start the game again and try once more.';
    }
  });
}

// The server keeps copies but could not say whether it has one. Starting an empty career now could hide it.
export function showCopyCheckFailed(root, {reload = () => globalThis.location.reload()} = {}) {
  root.innerHTML = '<section class="backup-blocked" role="alert"><p class="eyebrow">SAVED CAREER</p>' +
    '<h1>COULD NOT LOOK FOR A COPY.</h1><p id="backup-error">The game could not check this laptop for a saved ' +
    'copy of your career. Close the game window, start the game again, then press the button.</p>' +
    '<button type="button" id="copy-retry">Try again</button></section>';
  root.querySelector('#copy-retry').addEventListener('click', reload);
}
