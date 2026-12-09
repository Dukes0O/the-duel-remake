import { TERRITORIES } from './wasteland-career.js';
import {MUDDY_HOLLOW_HUBCAP_IDS} from './wasteland-progress.js';
import {normalizeWeapons} from './weapon-upgrades.js';
import {HOME_RECORD_VERSION} from './world/open/home-rule.js';
import {promoteSavedHarm, readablePeopleHarm} from './world/jobs/people-harm.js';
import { PROFILE_KEY, PLAYERS_KEY, loadPlayers, normalizeProfile } from './progression.js';
import { LEADERBOARD_KEY, loadLeaderboard } from './leaderboard.js';
import { GHOST_KEY, GHOST_ENABLED_KEY, loadGhosts } from './ghost.js';
import { ARCHIVE_POINTER_KEY, readCareerArchivePointer, installCareerArchive } from './career-archives.js';
export const TOWN_POINTER_KEY = 'the-duel-town-pointer-v1';
let townModuleLoader = () => import('./town/town-store.js');
let townSaveQueue = Promise.resolve();
function withTownSaveLock(work) {
  const run = () => globalThis.navigator?.locks?.request
    ? globalThis.navigator.locks.request('the-duel-town-pointer', work) : work();
  const pending = townSaveQueue.then(run, run);
  townSaveQueue = pending.catch(() => {});
  return pending;
}
async function townApi(injected, required = true) {
  if (injected) return { store: injected, readTownPointer: storage => {
    const raw = storage?.getItem(TOWN_POINTER_KEY);
    try { const p = JSON.parse(raw); return p?.version === 1 && Array.isArray(p.ids) ? [...new Set(p.ids)] : []; } catch { return []; }
  } };
  if (!required) return null;
  const module = await townModuleLoader();
  return { store: module.createTownStore(), readTownPointer: module.readTownPointer };
}
export function setTownModuleLoaderForTests(loader) { townModuleLoader = loader ?? (() => import('./town/town-store.js')); }

export const CAREER_FORMAT = 'the-duel-career';
export const LEGACY_SHARED_BEST_KEY = 'duel_redline_best_v4';
export const CAREER_KEYS = Object.freeze([
  PROFILE_KEY, PLAYERS_KEY, LEADERBOARD_KEY, GHOST_KEY, GHOST_ENABLED_KEY,
  ARCHIVE_POINTER_KEY,
  TOWN_POINTER_KEY,
  'duel_route_variant', 'duel_graphics_quality', 'duel_lighting_mood',
  'duel_audio_muted', LEGACY_SHARED_BEST_KEY, 'duel_experimental_v1',
]);
const JSON_KEYS = new Set([PROFILE_KEY, PLAYERS_KEY, LEADERBOARD_KEY, GHOST_KEY, LEGACY_SHARED_BEST_KEY]);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const has = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
export const careerStringify = value => JSON.stringify(value, (_key, item) => typeof item === 'bigint' ? { $townBigInt: String(item) } : item, 2);
const careerParse = text => JSON.parse(text, (_key, item) => item && typeof item === 'object' && Object.keys(item).length === 1 && typeof item.$townBigInt === 'string' ? BigInt(item.$townBigInt) : item);
function sameEntries(left, right) {
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key => has(right, key) && left[key] === right[key]);
}
// Recognizing an earned weapon can add or correct its saved level.
// Compare the real normalizer's result before startup changes any save bytes.
function weaponLevelsNeedMigration(weapons) {
  return !isObject(weapons) || !isObject(weapons.levels) ||
    !sameEntries(weapons.levels, normalizeWeapons(weapons).levels);
}
function peopleHarmNeedsMigration(harm) {
  const promoted = promoteSavedHarm(harm);
  return promoted !== harm && readablePeopleHarm(promoted);
}
function preserved(raw, loaded) {
  if (Array.isArray(raw)) return Array.isArray(loaded) && raw.every(item => loaded.some(saved => preserved(item, saved)));
  if (isObject(raw)) return isObject(loaded) && Object.entries(raw).every(([key, value]) => has(loaded, key) && preserved(value, loaded[key]));
  return Object.is(raw, loaded);
}
function preservedWarlords(raw, loaded) {
  if (!isObject(raw) || !isObject(loaded)) return preserved(raw, loaded);
  return Object.entries(raw).every(([key, value]) => {
    if (key !== 'defeated') return has(loaded, key) && preserved(value, loaded[key]);
    return Array.isArray(value) && value.every(id => typeof id === 'string' &&
      id.length > 0 && id.length <= 80 && loaded[id]?.defeated === true);
  });
}
function preservedWasteland(raw, loaded) {
  if (!isObject(raw) || !isObject(loaded)) return preserved(raw, loaded);
  return Object.entries(raw).every(([key, value]) => key === 'warlords'
    ? preservedWarlords(value, loaded.warlords)
    : has(loaded, key) && preserved(value, loaded[key]));
}
function validateProfile(profile) {
  if (!isObject(profile) || ![1, 2].includes(profile.version)) return false;
  if (Number.isSafeInteger(profile.wasteland?.version) && profile.wasteland.version > 1) return false;
  const normalized = normalizeProfile(profile);
  if (profile.awardedWins && (!Array.isArray(profile.awardedWins) || !profile.awardedWins.every(key => normalized.settledResults.includes(key)))) return false;
  return Object.entries(profile).every(([key, value]) =>
    key === 'version' || key === 'awardedWins' ||
    key === 'weapons' && preserved(value, normalized.wasteland.weapons) ||
    key === 'wasteland' && preservedWasteland(value, normalized.wasteland) ||
    has(normalized, key) && preserved(value, normalized[key]));
}
const isCareerKey = key => CAREER_KEYS.includes(key) || key.startsWith('the-duel-') || key.startsWith('duel_');
function allCareerKeys(storage) {
  const keys = new Set(CAREER_KEYS);
  if (typeof storage.length === 'number' && typeof storage.key === 'function') {
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (typeof key === 'string' && isCareerKey(key)) keys.add(key);
    }
  }
  return [...keys];
}
function storageOrThrow(storage) {
  const target = storage ?? globalThis.localStorage;
  if (!target || !['getItem', 'setItem', 'removeItem'].every(method => typeof target[method] === 'function')) {
    throw new Error('Browser save storage is unavailable.');
  }
  return target;
}
export function captureCareer(storage) {
  const source = storageOrThrow(storage), entries = {};
  for (const key of allCareerKeys(source)) {
    const value = source.getItem(key);
    if (value !== null) entries[key] = value;
  }
  return entries;
}
export function needsCareerMigration(storage) {
  const source = storageOrThrow(storage), raw = source.getItem(PLAYERS_KEY);
  if (raw === null) return [PROFILE_KEY, LEADERBOARD_KEY, GHOST_KEY].some(key => source.getItem(key) !== null);
  try {
    const registry = JSON.parse(raw);
    return registry?.version !== 2 || !Array.isArray(registry.players) || !registry.players.length ||
      registry.players.some(player => !player?.profile?.raceSettings ||
        !['first-person', 'overhead'].includes(player.profile.raceSettings.footCamera) ||
        !isObject(player.profile.wasteland) || player.profile.wasteland.version !== 1 ||
        typeof player.profile.wasteland.discoveredGate !== 'boolean' ||
        !Number.isSafeInteger(player.profile.wasteland.pacificFinishes) ||
        player.profile.wasteland.pacificFinishes < 0 || player.profile.wasteland.pacificFinishes > 10 ||
        !isObject(player.profile.wasteland.muddyHollow) ||
        typeof player.profile.wasteland.muddyHollow.discovered !== 'boolean' ||
        !Array.isArray(player.profile.wasteland.muddyHollow.hubcaps) ||
        new Set(player.profile.wasteland.muddyHollow.hubcaps).size !==
          player.profile.wasteland.muddyHollow.hubcaps.length ||
        player.profile.wasteland.muddyHollow.hubcaps.some(id =>
          !MUDDY_HOLLOW_HUBCAP_IDS.includes(id)) ||
        !Number.isSafeInteger(player.profile.wasteland.muddyHollow.titanHighCountryFinishes) ||
        player.profile.wasteland.muddyHollow.titanHighCountryFinishes < 0 ||
        player.profile.wasteland.muddyHollow.titanHighCountryFinishes > 5 ||
        !Number.isSafeInteger(player.profile.wasteland.scrap) ||
        player.profile.wasteland.scrap < 0 || player.profile.wasteland.scrap > 1_000_000_000 ||
        !isObject(player.profile.wasteland.territories) ||
        Object.keys(TERRITORIES).some(id => {
          const territory = player.profile.wasteland.territories[id];
          return !isObject(territory) || !Number.isSafeInteger(territory.hold) ||
            territory.hold < 0 || territory.hold > 100 || typeof territory.claimed !== 'boolean';
        }) ||
        !isObject(player.profile.wasteland.warlords) ||
        has(player.profile.wasteland.warlords, 'defeated') ||
        Object.keys(TERRITORIES).some(id => {
          const warlord = player.profile.wasteland.warlords[id];
          return !isObject(warlord) || typeof warlord.defeated !== 'boolean' ||
            !Number.isSafeInteger(warlord.wins) || warlord.wins < 0 ||
            warlord.wins > 1_000_000 || !Number.isSafeInteger(warlord.losses) ||
            warlord.losses < 0 || warlord.losses > 1_000_000;
        }) ||
        weaponLevelsNeedMigration(player.profile.wasteland.weapons) ||
        (isObject(player.profile.story?.open?.home) && player.profile.story.open.home.version < HOME_RECORD_VERSION) ||
        (isObject(player.profile.story?.open?.wallTown) && [1, 2, 3, 4].includes(player.profile.story.open.wallTown.version)) ||
        peopleHarmNeedsMigration(player.profile.story?.open?.peopleHarm) ||
        has(player.profile, 'weapons')) ||
      loadPlayers(source).players.some(player => !player.profile.raceSettings);
  } catch { return true; }
}
function validateEntries(entries) {
  if (!isObject(entries)) throw new Error('The career file has no save entries.');
  const keys = Object.keys(entries);
  if (!keys.length || keys.some(key => !isCareerKey(key))) throw new Error('The career file contains unknown or missing save keys.');
  if (![PLAYERS_KEY, PROFILE_KEY, LEADERBOARD_KEY, GHOST_KEY].some(key => has(entries, key))) {
    throw new Error('The career file has no player, record, or ghost data.');
  }
  for (const key of keys) {
    const raw = entries[key];
    if (typeof raw !== 'string') throw new Error('The career file has an invalid value for ' + key + '.');
    if (!JSON_KEYS.has(key)) continue;
    let value;
    try { value = JSON.parse(raw); } catch { throw new Error('The career file has invalid JSON in ' + key + '.'); }
    if (key === PROFILE_KEY && !validateProfile(value)) throw new Error('The legacy profile has invalid or unsupported values.');
    if (key === PLAYERS_KEY) {
      if (!isObject(value) || value.version !== 2 || !Array.isArray(value.players) || !value.players.length ||
        !value.players.every(player => isObject(player) && /^[\w-]{1,80}$/.test(player.id) &&
          typeof player.name === 'string' && !!player.name.trim() &&
          validateProfile(player.profile)) ||
        !value.players.some(player => player.id === value.activePlayerId) ||
        new Set(value.players.map(player => player.id)).size !== value.players.length ||
        new Set(value.players.map(player => player.name.trim().toLowerCase())).size !== value.players.length) {
        throw new Error('The player list is invalid or uses an unsupported version.');
      }
    }
    if (key === LEADERBOARD_KEY && (!isObject(value) || value.version !== 1 ||
      !Array.isArray(value.entries) || !Array.isArray(value.archivedEntries ?? []) ||
      ![...value.entries, ...(value.archivedEntries ?? [])].every(row => isObject(row) &&
        typeof row.playerId === 'string' && typeof row.eventKey === 'string' &&
        typeof row.car === 'string' && Number.isFinite(row.timeSec) && row.timeSec > 0))) {
      throw new Error('The leaderboard format is unsupported.');
    }
    if (key === LEADERBOARD_KEY) {
      const loaded=loadLeaderboard({getItem:requested=>requested===key?raw:null});
      if(loaded.entries.length+loaded.archivedEntries.length!==value.entries.length+(value.archivedEntries?.length??0)){
        throw new Error('The leaderboard contains records this game would discard.');
      }
    }
    if (key === GHOST_KEY && (!isObject(value) || value.version !== 1 ||
      !Array.isArray(value.records) || !Array.isArray(value.archivedRecords ?? []) ||
      ![...value.records, ...(value.archivedRecords ?? [])].every(row => isObject(row) &&
        typeof row.key === 'string' && typeof row.playerId === 'string' &&
        Array.isArray(row.samples) && row.samples.every(sample => Array.isArray(sample) && sample.every(Number.isSafeInteger))))) {
      throw new Error('The ghost format is unsupported.');
    }
    if (key === GHOST_KEY) {
      const loaded=loadGhosts({getItem:requested=>requested===key?raw:null});
      if(loaded.records.length+loaded.archivedRecords.length!==value.records.length+(value.archivedRecords?.length??0)){
        throw new Error('The ghost file contains recordings this game would discard.');
      }
    }
    if (key === LEGACY_SHARED_BEST_KEY && !isObject(value)) throw new Error('The legacy best-time format is invalid.');
  }
  return entries;
}
export function createCareerExport(storage, now = () => new Date()) {
  const entries=captureCareer(storage);
  if(has(entries,ARCHIVE_POINTER_KEY))throw new Error('This career has IndexedDB archives. Use the complete career export.');
  if(has(entries,TOWN_POINTER_KEY))throw new Error('This career has saved towns. Use the complete career export.');
  return JSON.stringify({ format: CAREER_FORMAT, version: 1, exportedAt: now().toISOString(), entries }, null, 2);
}
export async function createCompleteCareerExport(storage, store=createIndexedDbBackupStore(), now=()=>new Date(), townStore){
  const source=storageOrThrow(storage),entries=captureCareer(source),pointer=readCareerArchivePointer(source);
  const towns=await townApi(townStore, has(entries,TOWN_POINTER_KEY));
  const townIds=towns?.readTownPointer(source) ?? [];
  if(!pointer&&!townIds.length)return createCareerExport(source,now);
  if(!pointer){
    const townRecords=await towns.store.towns(townIds);
    if(townRecords.some((record,index)=>!record||record.id!==townIds[index]))throw new Error('A saved town could not be read. No partial export was made.');
    return careerStringify({format:CAREER_FORMAT,version:1,exportedAt:now().toISOString(),entries,townRecords});
  }
  const archives=await store.load(pointer.id);
  if(!archives||archives.id!==pointer.id||!Array.isArray(archives.leaderboardRows)||!Array.isArray(archives.ghostRows)){
    throw new Error('The IndexedDB career archives could not be read. No partial export was made.');
  }
  if(!sameEntries(captureCareer(source),entries))throw new Error('The career changed during export. Retry.');
  if(!townIds.length)return JSON.stringify({format:CAREER_FORMAT,version:2,exportedAt:now().toISOString(),entries,archives},null,2);
  const townRecords=await towns.store.towns(townIds);
  if(townRecords.some((record,index)=>!record||record.id!==townIds[index]))throw new Error('A saved town could not be read. No partial export was made.');
  return careerStringify({format:CAREER_FORMAT,version:2,exportedAt:now().toISOString(),entries,archives,townRecords});
}
// The records of these towns as the game would open them: an unfinished load is settled first, and a damaged record
// gives way to the last good copy. Call it only under the town save lock. A town with nothing saved is undefined.
export async function openedTownRecords(townStore, ids) {
  const records = [];
  for (const id of ids) {
    const {town} = await townStore.load(id);
    const [record] = await townStore.towns([id]);
    records.push(town ? {...(record ?? {id, mayors: town.mayors}), town} : record);
  }
  return records;
}
// Adds the saved towns to a career export that was built without them, as the laptop copy is.
export async function addTownRecords(text, storage, townStore) {
  const archive = careerParse(text);
  if (!has(archive.entries, TOWN_POINTER_KEY)) return text;
  const towns = await townApi(townStore);
  // The same lock a career load holds, so a half-written load is never read, or settled as if it had failed.
  const {withTownSaveLock: whileNoTownIsWritten} = await import('./town/town-store.js');
  return whileNoTownIsWritten(async () => {
    if (storage.getItem(TOWN_POINTER_KEY) !== archive.entries[TOWN_POINTER_KEY]) {
      throw new Error('The career changed during export. Retry.');
    }
    const ids = towns.readTownPointer(storage);
    const records = await openedTownRecords(towns.store, ids);
    // A record that no career load would accept must never go into a file, or it would become the newest laptop copy.
    if (records.some((record, index) => record?.id !== ids[index] || record.town?.id !== ids[index] ||
      !Array.isArray(record.town.mayors))) {
      throw new Error('A saved town could not be read. No partial export was made.');
    }
    return careerStringify({ ...archive, townRecords: records });
  });
}
export function parseCareerExport(text, { allowUnheldTowns = false } = {}) {
  let archive;
  try { archive = careerParse(text); } catch { throw new Error('This is not a valid JSON career file.'); }
  if (!isObject(archive) || archive.format !== CAREER_FORMAT || ![1,2].includes(archive.version) ||
    typeof archive.exportedAt !== 'string' || !Number.isFinite(Date.parse(archive.exportedAt))) {
    throw new Error('This career file format is unsupported.');
  }
  validateEntries(archive.entries);
  const pointer=archive.entries[ARCHIVE_POINTER_KEY];
  if(archive.version===1&&pointer)throw new Error('The career file omits its IndexedDB archives.');
  if(archive.version===2){
    let expected;try{expected=JSON.parse(pointer);}catch{throw new Error('The career archive pointer is invalid.');}
    if(expected?.version!==1||expected.id!==archive.archives?.id||
      archive.archives?.version!==1||!Array.isArray(archive.archives.leaderboardRows)||!Array.isArray(archive.archives.ghostRows)){
      throw new Error('The career file has missing or invalid IndexedDB archives.');
    }
    const probe={getItem:key=>archive.entries[key]??null};
    try{installCareerArchive(probe,archive.archives);}
    catch{throw new Error('The IndexedDB career archives contain records this game would discard.');}
    const board=JSON.parse(archive.entries[LEADERBOARD_KEY]??'{"version":1,"entries":[]}');
    const ghosts=JSON.parse(archive.entries[GHOST_KEY]??'{"version":1,"records":[]}');
    const loadedBoard=loadLeaderboard(probe),loadedGhosts=loadGhosts(probe);
    if(loadedBoard.entries.length+loadedBoard.archivedEntries.length!==
      (board.entries?.length??0)+(board.archivedEntries?.length??0)+archive.archives.leaderboardRows.length||
      loadedGhosts.records.length+loadedGhosts.archivedRecords.length!==
      (ghosts.records?.length??0)+(ghosts.archivedRecords?.length??0)+archive.archives.ghostRows.length){
      throw new Error('The complete career contains duplicate or discarded archive records.');
    }
  }
  // A file a player chooses to import, made before towns were saved, names towns it does not hold. It loads without
  // them, and the towns already in the game stay as they are. A laptop copy is never accepted this way: a copy that
  // names a town it does not hold is a partial copy.
  if(has(archive.entries,TOWN_POINTER_KEY)&&archive.townRecords===undefined){
    if(!allowUnheldTowns)throw new Error('This career file omits its saved towns.');
    const {[TOWN_POINTER_KEY]:_unheld,...kept}=archive.entries;
    archive={...archive,entries:kept};
  }
  if (archive.townRecords !== undefined && (!Array.isArray(archive.townRecords) ||
    archive.townRecords.some(record => record?.id !== record?.town?.id || !Array.isArray(record?.town?.mayors)))) {
    throw new Error('The complete career contains invalid town saves.');
  }
  if (has(archive.entries, TOWN_POINTER_KEY)) {
    let townPointer;
    try { townPointer = JSON.parse(archive.entries[TOWN_POINTER_KEY]); } catch { throw new Error('The complete career has an invalid town pointer.'); }
    const townIds = archive.townRecords?.map(record => record.id) ?? [];
    if (townPointer?.version !== 1 || !Array.isArray(townPointer.ids) ||
      new Set(townPointer.ids).size !== townPointer.ids.length || new Set(townIds).size !== townIds.length ||
      townPointer.ids.length !== townIds.length || townPointer.ids.some(id => !townIds.includes(id))) {
      throw new Error('The complete career is missing one or more saved towns.');
    }
  }
  return archive;
}
// Asks the browser once to keep this site's storage instead of clearing it when space runs low.
// The answer is only a request: a refusal, a missing feature or an error changes nothing.
export async function requestPersistentStorage(manager = globalThis.navigator?.storage) {
  try {
    if (typeof manager?.persist !== 'function') return false;
    if (typeof manager.persisted === 'function' && await manager.persisted()) return true;
    return (await manager.persist()) === true;
  } catch { return false; }
}
function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed.'));
  });
}
export function createIndexedDbBackupStore(factory = globalThis.indexedDB) {
  let opened;
  function open() {
    if (!factory) return Promise.reject(new Error('IndexedDB backup storage is unavailable.'));
    if (!opened) opened = new Promise((resolve, reject) => {
      const request = factory.open('the-duel-career-backups', 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('snapshots')) request.result.createObjectStore('snapshots', { keyPath: 'id' });
      };
      request.onsuccess = () => { const db = request.result; db.onversionchange = () => db.close(); resolve(db); };
      request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB backups.'));
      request.onblocked = () => reject(new Error('IndexedDB backup is blocked by another game tab.'));
    }).catch(error => { opened = null; throw error; });
    return opened;
  }
  return {
    async save(record, {append = false} = {}) {
      const db = await open();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('snapshots', 'readwrite');
        const snapshots = tx.objectStore('snapshots');
        if (append) snapshots.add(record);
        else snapshots.put(record);
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB backup write failed.'));
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB backup write failed.'));
      });
    },
    async findBackup(matches) {
      const db = await open();
      const request = db.transaction('snapshots', 'readonly').objectStore('snapshots').openCursor();
      return new Promise((resolve, reject) => {
        request.onerror = () => reject(request.error ?? new Error('Could not read career backups.'));
        request.onsuccess = () => {
          try {
            const cursor = request.result;
            if (!cursor || matches(cursor.value)) resolve(cursor?.value);
            else cursor.continue();
          } catch (error) { reject(error); }
        };
      });
    },
    async load(id) {
      const db = await open();
      return requestResult(db.transaction('snapshots', 'readonly').objectStore('snapshots').get(id));
    },
  };
}
export async function backupCareer(storage, backupStore = createIndexedDbBackupStore(), reason = 'migration', now = () => new Date(), townStore, {reuse = false} = {}) {
  const source=storageOrThrow(storage),entries = captureCareer(source),pointer=readCareerArchivePointer(source);
  const archives=pointer?await backupStore.load(pointer.id):null;
  if(pointer&&(!archives||archives.id!==pointer.id||!Array.isArray(archives.leaderboardRows)||!Array.isArray(archives.ghostRows))){
    throw new Error('The current IndexedDB career archive cannot be backed up.');
  }
  const id = 'career-' + now().getTime() + '-' + (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
  let townRecords=[],townWarning='';
  if(has(entries,TOWN_POINTER_KEY)) {
    try { const towns=await townApi(townStore);townRecords=await towns.store.towns(towns.readTownPointer(source));
      if(townRecords.some(record=>!record))throw new Error('A town is missing.');
    } catch { townRecords=[];townWarning='The town could not be read. The career was backed up without it.'; }
  }
  const record = { id, reason, createdAt: now().toISOString(), entries, archives, townRecords, townWarning };
  const archiveBytes = JSON.stringify(archives), townBytes = careerStringify(townRecords);
  const matches = saved => saved && isObject(saved.entries) && sameEntries(saved.entries, entries) &&
    JSON.stringify(saved.archives) === archiveBytes && careerStringify(saved.townRecords) === townBytes &&
    saved.townWarning === townWarning;
  // IndexedDB holds both backups and working records. Warnings must also match.
  if (reuse) {
    try {
      const existing = await backupStore.findBackup?.(saved =>
        typeof saved?.id === 'string' && saved.id.startsWith('career-') && matches(saved));
      if (existing) return existing;
    } catch { /* An unreadable old row must not prevent a fresh verified backup. */ }
  }
  await backupStore.save(record, {append: reuse});
  const saved = await backupStore.load(id);
  if (!matches(saved)) throw new Error('The career backup could not be verified.');
  return record;
}
export function backupBeforeOriginBudget(storage, backupStore, townStore) {
  return backupCareer(storage, backupStore, 'before-origin-budget-migration', undefined, townStore, {reuse: true});
}
export async function retireSharedBest(storage, backupStore = createIndexedDbBackupStore()) {
  const source=storageOrThrow(storage),oldValue=source.getItem(LEGACY_SHARED_BEST_KEY);
  if(oldValue===null)return false;
  const backup=await backupCareer(source,backupStore,'before-shared-best-retirement');
  if(backup.entries[LEGACY_SHARED_BEST_KEY]!==oldValue||source.getItem(LEGACY_SHARED_BEST_KEY)!==oldValue){
    throw new Error('The shared best-time data changed during its backup. Reload and try again.');
  }
  source.removeItem(LEGACY_SHARED_BEST_KEY);
  await source.flush?.();
  if(source.getItem(LEGACY_SHARED_BEST_KEY)!==null){
    throw new Error('The shared best-time data could not be retired. Reload and try again.');
  }
  return true;
}
export async function backupBeforeMigration(storage, backupStore) {
  if (!needsCareerMigration(storage)) return null;
  const backup = await backupCareer(storage, backupStore, 'migration', undefined, undefined, {reuse: true});
  if (!sameEntries(captureCareer(storage), backup.entries)) {
    throw new Error('The career changed while the migration backup was being made. Reload and try again.');
  }
  const raw = backup.entries[PLAYERS_KEY];
  if (raw) {
    let registry;
    try { registry = JSON.parse(raw); } catch {}
    if (Array.isArray(registry?.players) && registry.players.some(player => Number.isSafeInteger(player?.profile?.wasteland?.version) &&
      player.profile.wasteland.version > 1)) {
      throw new Error('This career uses a newer Wasteland save format. Keep the verified backup and open it with a newer game build.');
    }
  }
  return backup;
}
function applyEntries(storage, entries) {
  for (const key of allCareerKeys(storage)) storage.removeItem(key);
  for (const [key, value] of Object.entries(entries)) storage.setItem(key, value);
  if (!sameEntries(captureCareer(storage), entries)) throw new Error('Career storage verification failed.');
}
async function importCareerUnlocked(text, { storage, backupStore = createIndexedDbBackupStore(), townStore } = {}) {
  const archive = parseCareerExport(text, { allowUnheldTowns: true }), source = storageOrThrow(storage), prior = captureCareer(source);
  const backup = await backupCareer(source, backupStore, 'before-import');
  if (!sameEntries(captureCareer(source), prior)) {
    throw new Error('The current career changed while its backup was being made. Retry the import.');
  }
  let towns = null;
  try {
    const entries={...archive.entries};
    delete entries[LEGACY_SHARED_BEST_KEY];
    // A file with no town leaves the towns the career names now as they are.
    if(!archive.townRecords?.length){
      const named=source.getItem(TOWN_POINTER_KEY);
      if(named!==null)entries[TOWN_POINTER_KEY]=named;
    }
    let restoreId;
    let importedArchives=null;
    if(archive.version===2){
      importedArchives={...archive.archives,id:'archive-'+Date.now()+'-'+(globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2))};
      await backupStore.save(importedArchives);
      const saved=await backupStore.load(importedArchives.id);
      if(JSON.stringify(saved)!==JSON.stringify(importedArchives))throw new Error('The imported IndexedDB archives could not be verified.');
      entries[ARCHIVE_POINTER_KEY]=JSON.stringify({version:1,id:importedArchives.id});
    }
    if(archive.townRecords?.length){
      towns=await townApi(townStore);
      restoreId = globalThis.crypto?.randomUUID?.() ?? 'restore-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      await towns.store.install(archive.townRecords, { retainRecovery: true, restoreId });
      entries[TOWN_POINTER_KEY]=JSON.stringify({version:1,ids:archive.townRecords.map(record=>record.id),restoreId});
    }
    applyEntries(source,entries);
    installCareerArchive(source,importedArchives);
  }
  catch (error) {
    try {
      applyEntries(source, prior);installCareerArchive(source,backup.archives);
      if(archive.townRecords?.length){towns??=await townApi(townStore);for(const town of archive.townRecords)await towns.store.load(town.id);}
    }
    catch (rollbackError) {
      throw new Error('Import failed and browser storage could not be restored. IndexedDB backup ' + backup.id + ' is available. ' + rollbackError.message, { cause: error });
    }
    throw new Error('Import failed; the previous career was restored. ' + error.message, { cause: error });
  }
  // The career is committed. A marker left behind is harmless: the next load keeps the new town by its restoreId.
  for(const town of archive.townRecords??[]){
    try{await towns.store.finishInstallRecovery(town.id);}catch{/* Resolved on the next load. */}
  }
  return { backupId: backup.id, playerCount: has(archive.entries, PLAYERS_KEY) ? JSON.parse(archive.entries[PLAYERS_KEY]).players.length : 1 };
}
export function importCareer(text, options = {}) {
  return withTownSaveLock(() => importCareerUnlocked(text, options));
}
async function restoreCareerBackupUnlocked(id, { storage, backupStore = createIndexedDbBackupStore(), townStore, onRestoreStep = () => {} } = {}) {
  const record = await backupStore.load(id);
  if (!record || !isObject(record.entries)) throw new Error('Career backup was not found.');
  const source=storageOrThrow(storage);
  const priorEntries=captureCareer(source),priorPointer=readCareerArchivePointer(source);
  const priorArchives=priorPointer?await backupStore.load(priorPointer.id):null;
  if(priorPointer&&(!priorArchives||priorArchives.id!==priorPointer.id))throw new Error('The current IndexedDB career archive cannot be protected before restore.');
  const pointer = source.getItem(TOWN_POINTER_KEY);
  const towns = await townApi(townStore, !!pointer || !!record.townRecords?.length);
  const priorTownRecords=towns ? await towns.store.towns(towns.readTownPointer(source)) : [];
  if(priorTownRecords.some(saved=>!saved))throw new Error('The current towns cannot be protected before restore.');
  if(record.archives){
    await backupStore.save(record.archives);
    const saved=await backupStore.load(record.archives.id);
    if(JSON.stringify(saved)!==JSON.stringify(record.archives))throw new Error('Recovery archive verification failed.');
  }
  try{
    let entries = record.entries;
    let restoreId;
    if(Array.isArray(record.townRecords)&&record.townRecords.length) {
      restoreId = globalThis.crypto?.randomUUID?.() ?? 'restore-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      await onRestoreStep('before-install');
      await towns.store.install(record.townRecords,{retainRecovery:true,restoreId});
      await onRestoreStep('after-install');
      entries = {...record.entries,[TOWN_POINTER_KEY]:JSON.stringify({version:1,ids:record.townRecords.map(town=>town.id),restoreId})};
    }
    applyEntries(source, entries);
    await onRestoreStep('after-apply-entries');
    installCareerArchive(source,record.archives);
  }catch(error){
    if(error?.simulatedCrash) throw error;
    try{
      applyEntries(source,priorEntries);
      installCareerArchive(source,priorArchives);
      const touchedIds=new Set([...(priorTownRecords.map(town=>town.id)),...(record.townRecords??[]).map(town=>town.id)]);
      for(const townId of touchedIds)await towns.store.load(townId);
    }catch(rollbackError){
      throw new Error('Career restore failed and rollback failed. Recovery backup '+id+' remains available. '+rollbackError.message,{cause:error});
    }
    throw new Error('Career restore failed; the previous career was restored. '+error.message,{cause:error});
  }
  // The career is committed, so the restore stands. A marker left behind is harmless:
  // its restoreId matches the career's pointer, and the next load keeps the new town.
  for(const town of record.townRecords??[]){
    try{await towns.store.finishInstallRecovery(town.id);}
    catch(error){if(error?.simulatedCrash)throw error;}
  }
  await onRestoreStep('after-finish-recovery');
  return record;
}
export function restoreCareerBackup(id, options = {}) {
  return withTownSaveLock(() => restoreCareerBackupUnlocked(id, options));
}
