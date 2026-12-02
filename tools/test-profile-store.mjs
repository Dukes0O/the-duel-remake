import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {loadPlayers, activePlayer, PLAYERS_KEY, replacePlayerProfile, savePlayers} from '../src/progression.js';
import {readPlayerRegistry, verifiedSaveOwner, saveSessionProfile, writeOwnedProfile} from '../src/profile-store.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]));
  return {
    writes: 0,
    denied: false,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) {
      this.writes++;
      if (this.denied) throw Error('denied');
      values.set(key, value);
    },
  };
}

function session(storage) {
  const players = loadPlayers(storage);
  const {id: ownerId, profile} = activePlayer(players);
  return {players, ownerId, profile, retrying: false};
}

test('a missing key, an unreadable registry and a validated registry have distinct results', () => {
  const storage = memoryStorage();
  assert.deepEqual(readPlayerRegistry(storage), {status: 'absent'});
  assert.deepEqual(readPlayerRegistry({getItem() { throw Error('denied'); }}), {status: 'invalid'});
  const {players} = session(storage);
  for (const raw of ['', '{', 'null', JSON.stringify({...players, activePlayerId: 'missing'})]) {
    storage.setItem(PLAYERS_KEY, raw);
    assert.deepEqual(readPlayerRegistry(storage), {status: 'invalid'});
  }
  savePlayers(players, storage);
  assert.deepEqual(readPlayerRegistry(storage), {status: 'ready', registry: loadPlayers(storage)});
});

test('a denied write keeps local progress and an invalid retry leaves the durable bytes alone', () => {
  const storage = memoryStorage();
  const local = session(storage);
  local.profile = {...local.profile, credits: 430};
  storage.denied = true;
  const failed = saveSessionProfile(local, storage);
  assert.equal(failed.saved, false);
  assert.equal(activePlayer(failed.players).profile.credits, 430);
  assert.equal(storage.getItem(PLAYERS_KEY), null);
  storage.denied = false;
  storage.setItem(PLAYERS_KEY, 'broken');
  const writes = storage.writes;
  const retry = saveSessionProfile({...local, players: failed.players, retrying: true}, storage);
  assert.equal(retry.saved, false);
  assert.equal(activePlayer(retry.players).profile.credits, 430);
  assert.equal(storage.writes, writes);
  assert.equal(storage.getItem(PLAYERS_KEY), 'broken');
});

test('fresh players survive a normal write and a retry keeps local changes to the owner', () => {
  const storage = memoryStorage();
  const local = session(storage);
  const owner = activePlayer(local.players);
  const other = {...owner, id: 'other', name: 'Other', profile: {...owner.profile, credits: 624}};
  const concurrent = {...local.players, players: [{...owner, name: 'Renamed'}, other]};
  savePlayers(concurrent, storage);
  const normal = saveSessionProfile(local, storage);
  assert.equal(normal.saved, true);
  assert.equal(activePlayer(normal.players).name, 'Renamed');
  assert.deepEqual(loadPlayers(storage).players[1], other);
  const retry = saveSessionProfile({...local, profile: {...local.profile, credits: 331}, retrying: true}, storage);
  assert.equal(retry.saved, true);
  assert.equal(activePlayer(retry.players).name, owner.name);
  assert.equal(activePlayer(loadPlayers(storage)).profile.credits, 331);
  assert.deepEqual(loadPlayers(storage).players[1], other);
});

test('a gas retry needs the same selected owner and snapshot, and clears the record only on success', () => {
  const storage = memoryStorage();
  const local = session(storage);
  savePlayers(local.players, storage);
  const gasOwner = verifiedSaveOwner(local.ownerId, local.profile, storage);
  assert.deepEqual(gasOwner, {ownerId: local.ownerId, snapshot: JSON.stringify(local.profile)});
  const retry = {...local, gasOwner, retrying: true, profile: {...local.profile, credits: 990}};
  const owner = activePlayer(local.players);
  const other = {...owner, id: 'other', name: 'Other'};
  const changed = replacePlayerProfile(local.players, owner.id, {...owner.profile, credits: 120});
  for (const registry of [changed, {...local.players, activePlayerId: other.id, players: [owner, other]}]) {
    savePlayers(registry, storage);
    const writes = storage.writes;
    assert.deepEqual(saveSessionProfile(retry, storage), {players: null, saved: false});
    assert.equal(storage.writes, writes);
  }
  savePlayers(local.players, storage);
  storage.denied = true;
  assert.deepEqual(saveSessionProfile(retry, storage), {players: null, saved: false});
  assert.deepEqual(writeOwnedProfile(local.players, owner.id, retry.profile, storage),
    {players: local.players, saved: false});
  storage.denied = false;
  const result = saveSessionProfile(retry, storage);
  assert.equal(result.clearGasOwner, true);
  assert.equal(result.saved, true);
  assert.equal(activePlayer(loadPlayers(storage)).profile.credits, 990);
});

test('explicitly unavailable storage cannot use the browser default', () => {
  const local = session(memoryStorage());
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let accesses = 0;
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, get() {
    accesses++;
    return memoryStorage();
  }});
  try {
    assert.equal(readPlayerRegistry(null).status, 'invalid');
    assert.equal(saveSessionProfile(local, null).saved, false);
    assert.equal(writeOwnedProfile(local.players, local.ownerId, local.profile, null).saved, false);
    assert.equal(accesses, 0);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('all historical fixtures keep the exact players-key text from the existing serializer', () => {
  const folder = new URL('./fixtures/saves/', import.meta.url);
  for (const name of readdirSync(folder).filter(name => name.endsWith('.json'))) {
    const {storage: initial} = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
    const expected = memoryStorage(initial);
    const actual = memoryStorage(initial);
    const local = session(actual);
    const registry = replacePlayerProfile(loadPlayers(expected), local.ownerId, local.profile);
    assert.equal(savePlayers(registry, expected), true, name);
    assert.equal(saveSessionProfile(local, actual).saved, true, name);
    assert.equal(actual.getItem(PLAYERS_KEY), expected.getItem(PLAYERS_KEY), name);
  }
});
