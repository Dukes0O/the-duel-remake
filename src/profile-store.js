import {
  PLAYERS_KEY, isSavedCarId, loadPlayers, playerName, replacePlayerProfile, savePlayers,
} from './progression.js';

// Reward recovery must use durable evidence, never loadPlayers' synthesized
// fallback. Validate every profile before savePlayers normalizes the registry.
export function validPlayerRegistry(registry) {
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  if (!record(registry) || registry.version !== 2 || !Array.isArray(registry.players) ||
      registry.players.length === 0) return false;
  const ids = new Set(), names = new Set();
  for (const player of registry.players) {
    const profile = player?.profile, name = playerName(player?.name);
    const carsValid = profile?.version === 1 && profile.unlockedCars === undefined ||
      Array.isArray(profile?.unlockedCars) && profile.unlockedCars.every(isSavedCarId);
    const careerValid = profile?.version === 1 && profile.wasteland === undefined ||
      record(profile?.wasteland) && profile.wasteland.version === 1;
    if (!record(player) || typeof player.id !== 'string' || !/^[\w-]{1,80}$/.test(player.id) ||
        ids.has(player.id) || !name || name !== player.name || names.has(name.toLowerCase()) ||
        !record(profile) || ![1, 2].includes(profile.version) ||
        !Number.isSafeInteger(profile.credits) || profile.credits < 0 ||
        !carsValid || !careerValid) return false;
    ids.add(player.id);
    names.add(name.toLowerCase());
  }
  return ids.has(registry.activePlayerId);
}

export function readPlayerRegistry(storage) {
  try {
    if (storage === undefined) storage = globalThis.localStorage;
    if (!storage || typeof storage.getItem !== 'function') return {status: 'invalid'};
    const raw = storage.getItem(PLAYERS_KEY);
    if (raw === null) return {status: 'absent'};
    if (typeof raw !== 'string' || !validPlayerRegistry(JSON.parse(raw))) return {status: 'invalid'};
    return {status: 'ready', registry: loadPlayers({getItem: key => key === PLAYERS_KEY ? raw : null})};
  } catch {
    return {status: 'invalid'};
  }
}

export function matchesSaveOwner(owner, verified) {
  return !!owner && owner.id === verified?.ownerId && JSON.stringify(owner.profile) === verified.snapshot;
}

function selectedOwner(registry, ownerId) {
  if (registry?.activePlayerId !== ownerId) return null;
  return registry.players.find(player => player.id === ownerId);
}

export function verifiedSaveOwner(ownerId, profile, storage) {
  const owner = selectedOwner(readPlayerRegistry(storage).registry, ownerId);
  const record = {ownerId, snapshot: JSON.stringify(profile)};
  return matchesSaveOwner(owner, record) ? record : null;
}

// A retry may use a local profile only while its durable owner is still proven.
export function retryProfileSource(durable, players, profile, pending) {
  if (durable.status === 'ready') {
    const owner = selectedOwner(durable.registry, pending.ownerId);
    if (!owner || (pending.unsaved && JSON.stringify(owner.profile) !== pending.ownerSnapshot)) return null;
    return {registry: durable.registry, profile: pending.unsaved ? profile : owner.profile};
  }
  if (durable.status === 'absent' && pending.registryWasAbsent &&
      players.activePlayerId === pending.ownerId && validPlayerRegistry(players)) {
    return {registry: players, profile};
  }
  return null;
}

function writeRegistry(registry, storage) {
  // Only an omitted storage argument may select the browser default.
  return storage !== null && savePlayers(registry, storage);
}

// A denied settlement write returns the registry from before the proposed change.
export function writeOwnedProfile(registry, ownerId, profile, storage) {
  if (!selectedOwner(registry, ownerId)) return {players: registry, saved: false};
  const candidate = replacePlayerProfile(registry, ownerId, profile);
  const saved = writeRegistry(candidate, storage);
  return {players: saved ? candidate : registry, saved};
}

export function saveSessionProfile({players, ownerId, profile, retrying, gasOwner}, storage) {
  const durable = retrying ? readPlayerRegistry(storage) : null;
  if (retrying && gasOwner?.ownerId === ownerId) {
    const registry = durable.registry;
    if (matchesSaveOwner(selectedOwner(registry, ownerId), gasOwner)) {
      const result = writeOwnedProfile(registry, ownerId, profile, storage);
      if (result.saved) return {...result, clearGasOwner: true};
    }
    // Keep the exact live objects and the retry record for the next attempt.
    return {players: null, saved: false};
  }

  const fresh = retrying || storage === null ? durable?.registry ?? players : loadPlayers(storage);
  const merged = new Map(players.players.map(player => [player.id, player]));
  for (const player of fresh.players) {
    if (!retrying || player.id !== ownerId) merged.set(player.id, player);
  }
  const candidate = replacePlayerProfile({...players, players: [...merged.values()]}, ownerId, profile);
  const saved = durable?.status !== 'invalid' && writeRegistry(candidate, storage);
  return {players: candidate, saved};
}
