import assert from 'node:assert/strict';
import {captureCareer, createIndexedDbBackupStore, TOWN_POINTER_KEY} from '../../src/career-backup.js';
import {PLAYERS_KEY} from '../../src/progression.js';
import {ARCHIVE_POINTER_KEY} from '../../src/career-archives.js';

// Only the IndexedDB operations used by the real career backup store. No disk access.
export function memoryBackupDatabase() {
  const rows = new Map();
  let cursorError = false;
  const factory = {open() {
    const request = {};
    queueMicrotask(() => {
      request.result = {
        close() {},
        transaction() {
          const tx = {objectStore() {
            const write = (record, append) => {
              queueMicrotask(() => {
                if (append && rows.has(record.id)) {
                  tx.error = new Error('ConstraintError: duplicate id');
                  tx.onabort?.();
                } else {
                  rows.set(record.id, structuredClone(record));
                  tx.oncomplete?.();
                }
              });
            };
            return {
              add: record => write(record, true),
              put: record => write(record, false),
              get(id) {
                const read = {};
                queueMicrotask(() => {read.result = structuredClone(rows.get(id)); read.onsuccess?.();});
                return read;
              },
              openCursor() {
                const read = {}, values = [...rows.values()];
                let index = 0;
                const advance = () => queueMicrotask(() => {
                  if (cursorError) {
                    read.error = new Error('cursor row unreadable'); read.onerror?.(); return;
                  }
                  read.result = index < values.length ? {
                    value: structuredClone(values[index++]), continue: advance,
                  } : null;
                  read.onsuccess?.();
                });
                advance();
                return read;
              },
            };
          }};
          return tx;
        },
      };
      request.onsuccess?.();
    });
    return request;
  }};
  return {factory, rows, failCursor() {cursorError = true;}};
}

export async function checkBackupIdentity(makeStorage, backup) {
  const db = memoryBackupDatabase(), store = createIndexedDbBackupStore(db.factory);
  const source = makeStorage();
  source.setItem(PLAYERS_KEY, '{}');
  source.setItem(TOWN_POINTER_KEY, JSON.stringify({version: 1, ids: ['fixture-town']}));
  source.setItem(ARCHIVE_POINTER_KEY, JSON.stringify({version: 1, id: 'archive-fixture'}));
  const archive = {id: 'archive-fixture', version: 1, leaderboardRows: [], ghostRows: []};
  await store.save(archive);
  let town = {id: 'fixture-town', town: {id: 'fixture-town', mayors: [], marker: 1}};
  const towns = {towns: async () => [structuredClone(town)]};
  const first = await backup(source, store, towns);
  assert.equal((await backup(source, store, towns)).id, first.id, 'real cursor finds the same career');
  const collisionStore = {...store,
    async findBackup() {return undefined;},
    save(record, options) {return store.save({...record, id: first.id, reason: 'collision'}, options);},
  };
  await assert.rejects(backup(source, collisionStore, towns), /duplicate id/,
    'the backup path appends and rejects an existing id');
  assert.deepEqual(await store.load(first.id), first, 'collision preserves original backup');
  let prior = first;
  for (const change of ['town', 'archives', 'entry', 'warning', 'warning-text', 'readable-again']) {
    if (change === 'town') town.town.marker++;
    if (change === 'archives') {archive.ghostRows.push({fixture: true}); await store.save(archive);}
    if (change === 'entry') source.setItem('duel_audio_muted', 'true');
    if (change === 'warning') town = null;
    if (change === 'warning-text') {
      const warned = db.rows.get(prior.id);
      warned.townWarning = 'Different warning';
      prior = structuredClone(warned);
    }
    // An empty readable town list has the same [] bytes as a warned copy.
    if (change === 'readable-again') towns.towns = async () => [];
    const copiesBefore = db.rows.size;
    const fresh = await backup(source, store, towns);
    assert.notEqual(fresh.id, prior.id, change + ' alone gets a fresh copy');
    assert.equal(db.rows.size, copiesBefore + 1, change + ' adds a new row');
    if (change === 'readable-again') assert.equal(fresh.townWarning, '', 'readable towns never reuse a warned copy');
    assert.deepEqual(await store.load(prior.id), prior, change + ' retains prior copy');
    assert.equal((await backup(source, store, towns)).id, fresh.id, change + ' reuses exact match');
    prior = fresh;
  }
  source.setItem('duel_audio_muted', 'false');
  const broken = {id: 'career-unreadable-row', entries: captureCareer(source), archives: {}};
  broken.archives.loop = broken.archives;
  await store.save(broken, {append: true});
  const afterBroken = await backup(source, store, towns);
  assert.notEqual(afterBroken.id, prior.id, 'comparison error adds a fresh copy');
  assert.deepEqual(await store.load(prior.id), prior);
  db.failCursor();
  const fallback = await backup(source, store, towns);
  assert.notEqual(fallback.id, prior.id, 'cursor error adds a fresh copy');
  assert.deepEqual(await store.load(prior.id), prior);
}
