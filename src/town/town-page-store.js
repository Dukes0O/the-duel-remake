// The town store a helicopter visit saves to (HELI-RUSTWALL): IndexedDB in the game and, in a QA build, memory only. The
// town screen (town-entry.js) hands over its QA memory when it loads, so in a QA page the screen and the visit read and
// write the same towns. Imports no page drawing.
import {createTownStore, expectTownRecord, readTownPointer, saveTown, StaleTownSaveError, withTownSaveLock} from './town-store.js';

let qaMemory = {towns: new Map(), copies: new Map()};
export function usePageTownMemory(memory) { if (memory?.towns instanceof Map && memory?.copies instanceof Map) qaMemory = memory; }
export function pageTownStore() {
  const qa = typeof __DUEL_QA__ !== 'undefined' && __DUEL_QA__ === true;
  return createTownStore({memoryOnly: qa, memory: qa ? qaMemory : undefined});
}
export async function readOwnedTownRecord(store, townId, playerId) {
  const record = await store.townRecordForSave(townId);
  return readTownPointer().includes(townId) && record?.town?.id === townId &&
    Array.isArray(record.town.mayors) && record.town.mayors.includes(playerId) ? record : null;
}

export function loadTownForFlight(town, playerId, departureRecord) {
  return withTownSaveLock(async () => {
    const record = await readOwnedTownRecord(pageTownStore(), town.id, playerId);
    if (!record) throw new Error('Your saved town could not be opened for this flight.');
    if (departureRecord) expectTownRecord({record: departureRecord}, record);
    return {town: departureRecord ? town : structuredClone(record.town), record};
  });
}

// The town can reopen while the flight's final write is still in progress.
let flightSave = Promise.resolve();
export function waitForTownFlightSave() { return flightSave; }

export function saveTownAfterFlight(town, {playerId, record} = {}) {
  if (!playerId || !town?.id || record?.town?.id !== town.id || !record.town.mayors?.includes(playerId)) {
    return Promise.reject(new Error('The town save at take-off could not be checked.'));
  }
  const store = pageTownStore(), retry = {town, record};
  const saving = saveTown(town, {store, reason: 'helicopter visit', retry}).catch(error => {
    if (!(error instanceof StaleTownSaveError)) throw error;
    store.discardStaleTownSave(playerId, town, retry);
    return false;
  });
  flightSave = saving.catch(() => {});
  return saving;
}
