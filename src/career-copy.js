// SAVE-COPY-FILES: after the career is saved, send one complete copy to the game's own server, which writes it to a
// file on this laptop. The request is same-origin and nothing leaves the laptop. It runs only in the built game on
// localhost:5174, never in the Preview, a QA build, a dev server or with memory-only storage.
import {addTownRecords, TOWN_POINTER_KEY} from './career-backup.js';
import {careerTownStore, createBudgetCareerExport} from './career-budget.js';
import {onCareerSaved} from './career-save-signal.js';
import {PLAYERS_KEY, PROFILE_KEY} from './progression.js';
import {LEADERBOARD_KEY} from './leaderboard.js';
import {GHOST_KEY} from './ghost.js';

export const COPY_URL = '/__duel/career-copy';
export const COPY_ORIGIN = 'http://localhost:5174';
export const QUIET_MS = 10_000;
export const COPY_NOTICE = 'The extra copy of your career could not be saved on this laptop. Your game is still saved ' +
  'in Chrome. Closing the game window and starting the game again may fix this. Click to hide this note.';

export function careerCopyAllowed({
  origin = globalThis.location?.origin,
  qa = typeof __DUEL_QA__ !== 'undefined' && __DUEL_QA__ === true,
  dev = Boolean(import.meta.env?.DEV),
  memory = Boolean(globalThis.__duelQaBackupStore || globalThis.__qaMemoryBackupStore),
} = {}) {
  return !qa && !dev && !memory && origin === COPY_ORIGIN;
}

// The four keys a career file needs at least one of. Settings alone are not a career.
export function hasCareerData(storage) {
  return [PLAYERS_KEY, PROFILE_KEY, LEADERBOARD_KEY, GHOST_KEY].some(key => storage.getItem(key) !== null);
}

// Everything a complete export holds: the career entries, the older records and the towns.
export async function createCareerCopy(storage, {townStore, now} = {}) {
  return addTownRecords(createBudgetCareerExport(storage, now), storage, townStore);
}

// The Players menu's career file holds all the laptop copy holds. When a town cannot be read, the career is still given,
// without its towns and with a warning: after a failed save this file may be the only way to get the progress out.
export async function createCareerFile(storage, {townStore, now} = {}) {
  const named = storage.getItem(TOWN_POINTER_KEY) !== null;
  try {
    if (named) townStore ??= await careerTownStore();
    return {text: await createCareerCopy(storage, {townStore, now}), warning: ''};
  } catch (error) {
    if (!named) throw error;
    return {text: createBudgetCareerExport(storage, now), warning: 'The career file was saved, but without its town, ' +
      'because a saved town could not be read. Loading this file leaves the town in the game as it is. Keep the file, ' +
      'and export again to get one that holds the town.'};
  }
}

async function put(url, text, fetchImpl) {
  const response = await fetchImpl(url, {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: text,
    cache: 'no-store', credentials: 'same-origin', redirect: 'error', signal: AbortSignal.timeout(30_000)});
  // An older game server answers anything with its front page, so only its own "saved" counts.
  let answer = null;
  try { answer = await response.json(); } catch {}
  if (!response.ok || answer?.saved !== true) throw new Error('The copy was not saved (' + response.status + ').');
  return answer;
}

export const sendCareerCopy = (text, fetchImpl = globalThis.fetch.bind(globalThis)) => put(COPY_URL, text, fetchImpl);
export const sendLeftover = (text, fetchImpl = globalThis.fetch.bind(globalThis)) =>
  put(COPY_URL + '/leftover', text, fetchImpl);

// found: a copy is there. none: the folder holds no copy. unavailable: this server keeps no copies.
// error: it keeps them but could not answer, so nobody may assume there is none.
export async function fetchLatestCopy(fetchImpl = globalThis.fetch.bind(globalThis)) {
  try {
    const response = await fetchImpl(COPY_URL + '/latest', {cache: 'no-store', credentials: 'same-origin',
      redirect: 'error', signal: AbortSignal.timeout(30_000)});
    if (!String(response.headers.get('content-type')).includes('application/json')) return {status: 'unavailable'};
    const answer = await response.json();
    if (!response.ok) return {status: 'error'};
    if (answer?.found === false) return {status: 'none'};
    if (answer?.found === true && typeof answer.text === 'string') {
      return {status: 'found', text: answer.text, savedAt: answer.savedAt};
    }
    return {status: 'error'};
  } catch { return {status: 'error'}; }
}

// Waits for saves to be quiet, then sends one copy. It never runs inside a save, and it waits while a race is on.
export function createCareerCopySender({
  build, send, busy = () => false, notify = () => {}, quietMs = QUIET_MS, busyMs = 2000, retryMs = 30_000,
  maxRetryMs = 300_000, failuresBeforeNotice = 3,
  setTimer = (work, delay) => globalThis.setTimeout(work, delay), clearTimer = id => globalThis.clearTimeout(id),
} = {}) {
  let timer = null, sending = false, again = false, failures = 0;
  const schedule = delay => {
    if (timer !== null) clearTimer(timer);
    timer = setTimer(run, delay);
  };
  async function run() {
    timer = null;
    if (sending) { again = true; return; }
    if (busy()) { schedule(busyMs); return; }
    sending = true;
    again = false;
    try {
      const text = await build();
      if (text !== null) await send(text);
      failures = 0;
      notify(false);
    } catch (error) {
      failures++;
      console.warn('Career copy failed: ' + error.message);
      if (failures >= failuresBeforeNotice) notify(true);
    } finally { sending = false; }
    if (again) schedule(quietMs);
    else if (failures) schedule(Math.min(retryMs * 2 ** (failures - 1), maxRetryMs));
  }
  return Object.freeze({
    noteSave() {
      if (sending) again = true;
      else schedule(quietMs);
    },
    get failures() { return failures; },
  });
}

export function showCopyNotice(document, visible) {
  let note = document.querySelector('#career-copy-notice');
  if (!visible) { note?.remove(); return; }
  if (note) return;
  note = document.createElement('aside');
  note.id = 'career-copy-notice';
  note.setAttribute('role', 'status');
  note.textContent = COPY_NOTICE;
  note.style.cssText = 'position:fixed;z-index:9998;left:12px;bottom:12px;max-width:340px;background:#2b2a22;' +
    'color:#f7f1e4;padding:10px 14px;border:1px solid #e3bd87;font:13px/1.4 system-ui;cursor:pointer';
  note.addEventListener('click', () => note.remove());
  document.body.append(note);
}

// True only when the server answers and says it holds no copy at all.
export async function noCopyYet(fetcher = globalThis.fetch) {
  try {
    const response = await fetcher(COPY_URL + '/list', {cache: 'no-store', credentials: 'same-origin', redirect: 'error'});
    if (!response.ok) return false;
    const reply = await response.json();
    return Array.isArray(reply?.copies) && reply.copies.length === 0;
  } catch { return false; }
}

export function startCareerCopies({storage, busy, townStore, document = globalThis.document,
  send = text => sendCareerCopy(text), isEmpty = () => noCopyYet(), ...timing} = {}) {
  // A note the player clicked away stays away until a copy has worked and failed again.
  let shown = false;
  const sender = createCareerCopySender({...timing, busy, send,
    // An empty career is never copied: it must not become the newest file.
    build: async () => hasCareerData(storage) ? createCareerCopy(storage, {townStore}) : null,
    notify: failed => {
      if (failed === shown) return;
      shown = failed;
      showCopyNotice(document, failed);
    }});
  onCareerSaved(() => sender.noteSave());
  // At start a copy is made only when the folder holds none. Merely opening the game in a browser with an older career
  // must never put that career in front of a newer copy; its own next save still counts.
  void isEmpty().then(empty => { if (empty) sender.noteSave(); }, () => {});
  return sender;
}
