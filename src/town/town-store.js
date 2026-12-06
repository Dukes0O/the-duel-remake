import {announceCareerSave} from '../career-save-signal.js';

export const TOWN_POINTER_KEY = 'the-duel-town-pointer-v1';
const DB_NAME = 'the-duel-towns';
const STORE = 'towns';
const COPIES = 'copies';
const clone = value => typeof structuredClone === 'function'
  ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
// A town keeps whole numbers such as its tick and till as BigInt, which JSON cannot write. The backup
// file writes each one as {"$townBigInt":"<digits>"}, the same tag as serializeTown and the career file.
export const TOWN_FILE_FORMAT = 'the-duel-town';
export const TOWN_FILE_VERSION = 2;
const encodeTownFileValue = (_key, value) => typeof value === 'bigint' ? { $townBigInt: String(value) } : value;
const decodeTownFileValue = (_key, value) => object(value) && Object.keys(value).length === 1 &&
  typeof value.$townBigInt === 'string' && /^-?\d+$/.test(value.$townBigInt) ? BigInt(value.$townBigInt) : value;

export const STALE_TOWN_SAVE_NOTICE = 'An unsaved copy of this town was older than the saved one and was not used.';
export class StaleTownSaveError extends Error {
  constructor() { super(STALE_TOWN_SAVE_NOTICE); }
}

export class TownSavePruningError extends Error {
  constructor(record, cause) {
    super(cause?.message || 'Old town copies could not be removed.', {cause});
    this.record = record;
  }
}

const pendingByBackend = new WeakMap();
const unavailableBackend = {};
function pendingState(backend) {
  if (!pendingByBackend.has(backend)) pendingByBackend.set(backend, {saves: new Map(), notices: new Map(), discarded: new WeakMap()});
  return pendingByBackend.get(backend);
}

function sameTownRecord(left, right) {
  if (!left || !right) return !left && !right;
  // A restore can retain a timestamp, and two saves can share a millisecond.
  return left.savedAt === right.savedAt &&
    JSON.stringify(left, encodeTownFileValue) === JSON.stringify(right, encodeTownFileValue);
}

export function expectTownRecord(retry, current) {
  if (retry && (retry.stale || !sameTownRecord(retry.record, current))) throw new StaleTownSaveError();
}

function newestTownCopies(copies, record) {
  copies.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  if (!valid(record) || copies[1]?.savedAt !== record.savedAt || copies[0]?.savedAt !== record.savedAt) return copies;
  // The primary row identifies the current save when the clocks on two copies tie.
  const current = JSON.stringify(record.town, encodeTownFileValue);
  const index = copies.findIndex(copy => copy.savedAt === record.savedAt && valid(copy) &&
    JSON.stringify(copy.town, encodeTownFileValue) === current);
  if (index > 0) copies.unshift(...copies.splice(index, 1));
  return copies;
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Town storage could not be read.'));
  });
}

// Pass memoryOnly:true in tests and previews. It never opens the browser's database.
export function createTownStore({ factory = globalThis.indexedDB, memoryOnly = false, memory = {}, storage = globalThis.localStorage, now = () => new Date(), onInstallStep = () => {} } = {}) {
  const memoryTowns = memory.towns ?? new Map(), memoryCopies = memory.copies ?? new Map();
  const {saves, notices, discarded} = pendingState(memoryOnly ? memoryTowns : factory ?? unavailableBackend);

  function markStaleTownSave(playerId, pending) {
    if (pending?.notice) return pending.notice;
    const notice = notices.get(playerId) ?? {};
    notices.set(playerId, notice);
    if (pending) {
      pending.stale = true;
      pending.notice = notice;
      if (!discarded.has(pending.town)) discarded.set(pending.town, new Map());
      discarded.get(pending.town).set(playerId, pending);
    }
    return notice;
  }

  function recordWritten(id, source, stillCurrent) {
    for (const [playerId, pending] of saves) {
      if (pending.town.id !== id || (stillCurrent && stillCurrent(pending))) continue;
      saves.delete(playerId);
      if (pending.town !== source) markStaleTownSave(playerId, pending);
    }
  }

  let opened;
  function open() {
    if (memoryOnly) return Promise.resolve(null);
    if (!factory) return Promise.reject(new Error('Town storage is unavailable.'));
    if (!opened) opened = new Promise((resolve, reject) => {
      const request = factory.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(COPIES)) db.createObjectStore(COPIES, { keyPath: 'id' });
      };
      request.onsuccess = () => { request.result.onversionchange = () => request.result.close(); resolve(request.result); };
      request.onerror = () => reject(request.error ?? new Error('Town storage could not be opened.'));
      request.onblocked = () => reject(new Error('Town storage is busy in another tab.'));
    }).catch(error => { opened = null; throw error; });
    return opened;
  }
  async function read(storeName, id) {
    if (memoryOnly) return clone((storeName === STORE ? memoryTowns : memoryCopies).get(id));
    const db = await open();
    return requestResult(db.transaction(storeName, 'readonly').objectStore(storeName).get(id));
  }
  async function write(storeName, value) {
    if (memoryOnly) { (storeName === STORE ? memoryTowns : memoryCopies).set(value.id, clone(value)); return; }
    const db = await open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value);
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Town storage could not be saved.'));
    });
  }
  async function writeTownAndCopy(record, copy, retry) {
    if (memoryOnly) {
      const previousTown = memoryTowns.get(record.id), previousCopy = memoryCopies.get(copy.id);
      expectTownRecord(retry, previousTown);
      try { memoryTowns.set(record.id, clone(record)); memoryCopies.set(copy.id, clone(copy)); }
      catch (error) {
        if (previousTown === undefined) memoryTowns.delete(record.id); else memoryTowns.set(record.id, previousTown);
        if (previousCopy === undefined) memoryCopies.delete(copy.id); else memoryCopies.set(copy.id, previousCopy);
        throw error;
      }
      return;
    }
    const db = await open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE, COPIES], 'readwrite');
      const towns = tx.objectStore(STORE);
      let writeError;
      const write = () => { towns.put(record); tx.objectStore(COPIES).put(copy); };
      if (retry) {
        const current = towns.get(record.id);
        current.onsuccess = () => {
          try {
            expectTownRecord(retry, current.result);
            write();
          } catch (error) {
            writeError = error;
            tx.abort();
          }
        };
      } else write();
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(writeError ?? tx.error ?? new Error('Town storage could not be saved.'));
    });
  }
  async function installRecord(record, previous, copies, restoreId) {
    const recoveryId = '@recovery:' + record.id;
    const recovery = { id: recoveryId, townId: record.id, recovery: true, restoreId,
      previous: previous ? clone(previous) : null, copies: copies.map(clone) };
    if (memoryOnly) {
      memoryCopies.set(recoveryId, recovery);
      memoryTowns.set(record.id, clone(record));
      return recoveryId;
    }
    const db = await open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE, COPIES], 'readwrite');
      tx.objectStore(COPIES).put(recovery);
      tx.objectStore(STORE).put(clone(record));
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Town replacement could not be saved.'));
    });
    return recoveryId;
  }
  async function recoverInstall(id) {
    const recoveryId = '@recovery:' + id;
    const marker = await read(COPIES, recoveryId);
    if (!marker?.recovery) return '';
    let pointer;
    try { pointer = JSON.parse(storage?.getItem(TOWN_POINTER_KEY) ?? 'null'); } catch {}
    const committed = !!marker.restoreId && pointer?.restoreId === marker.restoreId && pointer?.ids?.includes(id);
    if (memoryOnly) {
      if (!committed) {
        if (marker.previous) memoryTowns.set(id, clone(marker.previous)); else memoryTowns.delete(id);
        for (const copy of marker.copies) memoryCopies.set(copy.id, clone(copy));
      }
      memoryCopies.delete(recoveryId);
    } else {
      const db = await open();
      await new Promise((resolve, reject) => {
        const tx = db.transaction([STORE, COPIES], 'readwrite');
        const towns = tx.objectStore(STORE), copies = tx.objectStore(COPIES);
        if (!committed) {
          if (marker.previous) towns.put(marker.previous); else towns.delete(id);
          for (const copy of marker.copies) copies.put(copy);
        }
        copies.delete(recoveryId);
        tx.oncomplete = resolve;
        tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Town recovery could not be saved.'));
      });
    }
    recordWritten(id, null, committed ? undefined : pending => sameTownRecord(pending.record, marker.previous));
    return committed ? 'An unfinished town restore was found. The restored town was kept.'
      : 'An unfinished town restore was found. The previous town has been put back.';
  }
  async function allCopies(townId) {
    if (memoryOnly) return [...memoryCopies.values()].filter(row => row.townId === townId && !row.recovery).map(clone);
    const db = await open();
    const rows = await requestResult(db.transaction(COPIES, 'readonly').objectStore(COPIES).getAll());
    return rows.filter(row => row.townId === townId && !row.recovery);
  }
  async function deleteCopies(ids) {
    if (memoryOnly) { ids.forEach(id => memoryCopies.delete(id)); return; }
    const db = await open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(COPIES, 'readwrite'), store = tx.objectStore(COPIES);
      ids.forEach(id => store.delete(id));
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Old town copies could not be removed.'));
    });
  }
  return Object.freeze({
    // SAVE-COPY-FILES: every town record and copy this browser holds, for the leftover file written before a recovery.
    async everyRecord() {
      if (memoryOnly) return {towns: [...memoryTowns.values()].map(clone), copies: [...memoryCopies.values()].map(clone)};
      const db = await open();
      const all = name => requestResult(db.transaction(name, 'readonly').objectStore(name).getAll());
      return {towns: await all(STORE), copies: await all(COPIES)};
    },
    pendingTownSave(playerId) { return saves.get(playerId); },
    townSaveRetry(playerId, town) {
      const pending = saves.get(playerId);
      return pending?.town === town ? pending : discarded.get(town)?.get(playerId);
    },
    keepTownSave(playerId, town, record, reason) {
      if (!playerId) return;
      const pending = {town, record, reason, stale: false};
      saves.set(playerId, pending);
      return pending;
    },
    discardStaleTownSave(playerId, town, retry) {
      const pending = saves.get(playerId);
      if (pending?.town === town) saves.delete(playerId);
      const notice = markStaleTownSave(playerId, retry ?? (pending?.town === town ? pending : undefined));
      return () => {
        if (notices.get(playerId) !== notice) return;
        notices.delete(playerId);
        return STALE_TOWN_SAVE_NOTICE;
      };
    },
    hasStaleTownNotice(playerId) { return notices.has(playerId); },
    clearStaleTownNotice(playerId) { notices.delete(playerId); },
    async townRecordForSave(id) {
      await recoverInstall(id);
      return read(STORE, id);
    },
    async canRetryTownSave(pending) {
      return withTownSaveLock(async () => {
        const id = pending.town.id;
        const current = await this.townRecordForSave(id);
        return !pending.stale && (!pending.record || readTownPointer(storage).includes(id)) &&
          sameTownRecord(pending.record, current);
      });
    },
    async save(town, reason = 'save', retry) {
      if (!object(town) || typeof town.id !== 'string' || !town.id.trim() || !Array.isArray(town.mayors)) {
        throw new Error('A town needs an id and a list of mayors.');
      }
      const savedAt = now().toISOString();
      const record = { id: town.id, version: Number.isSafeInteger(town.version) ? town.version : 1,
        mayors: [...new Set(town.mayors.filter(id => typeof id === 'string' && id.length))], savedAt, town: clone(town) };
      const copy = { id: town.id + ':' + savedAt + ':' + Math.random().toString(36).slice(2), townId: town.id,
        version: record.version, mayors: record.mayors, savedAt, reason, town: clone(town) };
      if (retry) await recoverInstall(town.id);
      await writeTownAndCopy(record, copy, retry);
      recordWritten(town.id, town);
      announceCareerSave();
      try {
        const copies = newestTownCopies(await allCopies(town.id), record);
        const weeks = new Set(), keep = new Set();
        for (const item of copies) {
          const age = Math.max(0, now().getTime() - Date.parse(item.savedAt));
          if (keep.size < 3) { keep.add(item.id); continue; }
          const week = Math.floor(Date.parse(item.savedAt) / 604800000);
          if (age <= 56 * 86400000 && !weeks.has(week)) { weeks.add(week); keep.add(item.id); }
        }
        await deleteCopies(copies.filter(item => !keep.has(item.id)).map(item => item.id));
      } catch (error) {
        throw new TownSavePruningError(record, error);
      }
      return record;
    },
    async load(id, { readOnly = false } = {}) {
      const recoveryMessage = readOnly ? '' : await recoverInstall(id);
      const record = await read(STORE, id);
      const copies = newestTownCopies(await allCopies(id), record);
      if (copies.length && !valid(copies[0])) {
        const goodCopy = copies.slice(1).find(valid);
        if (goodCopy) return { town: clone(goodCopy.town), message: [recoveryMessage, 'The latest town save was damaged. The last good copy has been opened.'].filter(Boolean).join(' ') };
      }
      if (!copies.length && valid(record)) return { town: clone(record.town), message: recoveryMessage };
      if (copies.length && valid(copies[0])) return { town: clone(copies[0].town), message: recoveryMessage };
      const good = copies.find(valid);
      return good ? { town: clone(good.town), message: 'The latest town save was damaged. The last good copy has been opened.' }
        : { town: null, message: 'This town save is damaged and no good copy is available.' };
    },
    async exportTown(id) {
      const loaded = await this.load(id);
      if (!loaded.town) throw new Error(loaded.message || 'Town was not found.');
      return JSON.stringify({ format: TOWN_FILE_FORMAT, version: TOWN_FILE_VERSION, town: loaded.town }, encodeTownFileValue);
    },
    async importTown(text) {
      // Version 1 files are plain JSON with no BigInt tags, so only version 2 files are decoded.
      let file; try { file = JSON.parse(text); } catch { throw new Error('This is not a valid town file.'); }
      if (file?.version === TOWN_FILE_VERSION) file = JSON.parse(text, decodeTownFileValue);
      if (file?.format !== TOWN_FILE_FORMAT || ![1, TOWN_FILE_VERSION].includes(file.version) || !object(file.town) || !valid({ town: file.town })) {
        throw new Error('This town file is invalid or from a newer game.');
      }
      return this.save(file.town, 'file restore');
    },
    async towns(ids) { return Promise.all(ids.map(id => read(STORE, id))); },
    async install(records, { retainRecovery = false, restoreId } = {}) {
      if (!Array.isArray(records) || records.some(record => !valid(record))) throw new Error('The career file has invalid town data.');
      for (const record of records) {
        const recoveryId = '@recovery:' + record.id;
        const pending = await read(COPIES, recoveryId);
        const previous = pending?.recovery ? pending.previous : await read(STORE, record.id);
        const copies = pending?.recovery ? pending.copies : await allCopies(record.id);
        await installRecord(record, previous, copies, restoreId ?? pending?.restoreId);
        await onInstallStep('replacement-written', record.id);
        await deleteCopies(copies.map(copy => copy.id));
        await onInstallStep('copies-removed', record.id);
        if (!retainRecovery) await this.finishInstallRecovery(record.id);
      }
    },
    async finishInstallRecovery(id) {
        const recoveryId = '@recovery:' + id;
        const marker = await read(COPIES, recoveryId);
      if (memoryOnly) memoryCopies.delete(recoveryId);
        else {
          const db = await open();
          await new Promise((resolve, reject) => {
            const tx = db.transaction(COPIES, 'readwrite');
            tx.objectStore(COPIES).delete(recoveryId);
            tx.oncomplete = resolve;
            tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('Town recovery record could not be cleared.'));
          });
        }
      if (marker?.recovery) recordWritten(id);
    },
  });
}

function valid(record) {
  return object(record) && object(record.town) && typeof record.town.id === 'string' &&
    Array.isArray(record.town.mayors) && record.town.id.length > 0;
}

export function readTownPointer(storage = globalThis.localStorage) {
  const raw = storage?.getItem(TOWN_POINTER_KEY);
  if (raw === null || raw === undefined) return [];
  try {
    const pointer = JSON.parse(raw);
    if (pointer?.version !== 1 || !Array.isArray(pointer.ids) || pointer.ids.some(id => typeof id !== 'string')) return [];
    return [...new Set(pointer.ids)];
  } catch { return []; }
}

let saveQueue = Promise.resolve();
export function withTownSaveLock(work) {
  const run = () => globalThis.navigator?.locks?.request
    ? globalThis.navigator.locks.request('the-duel-town-pointer', work)
    : work();
  const pending = saveQueue.then(run, run);
  saveQueue = pending.catch(() => {});
  return pending;
}

async function saveTownLocked(town, {
  storage = globalThis.localStorage, store = createTownStore(), reason = 'save', retry, keepOnFailure,
} = {}) {
  if (!object(town) || typeof town.id !== 'string' || !town.id.trim() || !Array.isArray(town.mayors)) {
    throw new Error('A town needs an id and a list of mayors.');
  }
  // Claude at the merge of TOWN-KEPT-RECORD: a town is kept only against a record that was read. If the read
  // fails, nothing is kept, so the next try is a plain save and is never refused as an older copy.
  let prior = retry?.record, priorRead = !keepOnFailure;
  try {
    if (keepOnFailure) {
      prior = await store.townRecordForSave(town.id);
      priorRead = true;
      expectTownRecord(retry, prior);
    }
    const priorPointer = storage?.getItem(TOWN_POINTER_KEY) ?? null;
    const ids = new Set(readTownPointer(storage));
    const added = !ids.has(town.id);
    if (retry?.record && added) throw new StaleTownSaveError();
    if (added) {
      ids.add(town.id);
      // Reserve the career link first. If browser storage cannot write it, no town write begins.
      storage?.setItem(TOWN_POINTER_KEY, JSON.stringify({ version: 1, ids: [...ids] }));
    }
    try { return await store.save(town, reason, retry); }
    catch (error) {
      if (added && storage && !(error instanceof TownSavePruningError)) {
        try { if (priorPointer === null) storage.removeItem(TOWN_POINTER_KEY); else storage.setItem(TOWN_POINTER_KEY, priorPointer); }
        catch (rollbackError) {
          throw new Error('Town save failed and its career link could not be restored. The previous town save remains available. ' + rollbackError.message, { cause: error });
        }
      }
      throw error;
    }
  } catch (error) {
    if (keepOnFailure && priorRead && !(error instanceof StaleTownSaveError || error instanceof TownSavePruningError)) {
      const pending = store.keepTownSave(keepOnFailure.playerId, town, prior, keepOnFailure.reason);
      keepOnFailure.onKeep?.(pending);
    }
    throw error;
  }
}

export function saveTown(town, options = {}) { return withTownSaveLock(() => saveTownLocked(town, options)); }

export async function backupTownFile(id, { store = createTownStore(), picker = globalThis.showSaveFilePicker } = {}) {
  const text = await store.exportTown(id);
  if (typeof picker === 'function') {
    const handle = await picker({ suggestedName: 'town-' + id + '.json', types: [{ description: 'Town save', accept: { 'application/json': ['.json'] } }] });
    const writer = await handle.createWritable(); await writer.write(text); await writer.close();
    return 'The town backup was saved.';
  }
  const blob = new Blob([text], { type: 'application/json' });
  if (globalThis.document?.createElement && globalThis.URL?.createObjectURL) {
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob);
    link.download = 'town-' + id + '.json'; link.click(); URL.revokeObjectURL(link.href);
  }
  return blob;
}
