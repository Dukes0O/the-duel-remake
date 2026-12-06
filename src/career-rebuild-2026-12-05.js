// SAVE-COPY-FILES part 2: the browser lost the two careers, and Kyle described them from memory (5 December 2026).
// This rebuilds both once, with the same shape as the 16 November grant: a marker so it runs once, a saved copy of the
// career first, and one write of the player list, so a failure leaves the career as it was. The card
// docs/board/cards/SAVE-COPY-FILES.md maps each item Kyle named to its save field. Nothing here invents a field.
import {settleWarlordResult} from './arena/warlord-settlement.js';
import {ARMOR_KITS, EARNED_ARMOR_KITS} from './armor-kits.js';
import {backupCareer} from './career-backup.js';
import {GRANT_MARKER_KEY} from './career-grant-2026-11-16.js';
import {CIRCUIT_MANIFESTS} from './circuit-manifests.js';
import {CARS, COURSE} from './config.js';
import {COURSE_PRICES, courseUnlockRequirement, normalizeCourseAccess} from './course-access.js';
import {createFeatureFlags} from './feature-flags.js';
import {MEDAL_LEVELS, MEDAL_ROWS} from './medals.js';
import {rankForXp} from './notoriety.js';
import {PLAYERS_KEY, PROFILE_KEY, UPGRADE_TYPES, createProfile, loadPlayers, normalizeProfile, savePlayers}
  from './progression.js';
import {WATER_CHAPTERS} from './story/water-chapters.js';
import {TERRITORIES} from './wasteland-career.js';
import {WARLORDS} from './warlords.js';
import {ARSENAL_WEAPONS, WEAPON_IDS, getSavedProfileWeapons} from './weapon-upgrades.js';

export const REBUILD_MARKER_KEY = 'duel_career_rebuild_2026_12_05';
export const CREDITS = 40_000;
export const SCRAP = 30_000;
// The eight cars a new career can reach without earning them, then the two Kyle named.
export const PRIMARY_CARS = Object.freeze(Object.keys(CARS).filter(car => !CARS[car].unlockRequirement));
export const REBUILT_CARS = Object.freeze([...PRIMARY_CARS, 'ferrari_enzo', 'koenigsegg_jesko']);
// Medal boxes of those ten cars: about half of the 60, the first cars first. For each row, how many cars from the
// start of the list get Easy (bronze), Medium (silver) and Hard (gold).
export const MEDAL_PLAN = Object.freeze({duel: Object.freeze([10, 7, 3]), grandprix: Object.freeze([5, 3, 2])});
// The six finds of the Falcone Sirena: the badge, the steering wheel, the wheel, the bonnet, the door and the car itself.
// Written out here because the Deep's folder admits no other importers (tools/test-deep-look.mjs).
export const SIRENA_PIECES = Object.freeze(['sirena-badge', 'sirena-steering-wheel', 'sirena-wheel', 'sirena-bonnet',
  'sirena-door', 'sirena-car']);
// The helicopter's four lessons and its save version, written out here because only the named hook files may name a
// helicopter file (tools/test-heli-mode.mjs); tools/test-career-rebuild.mjs checks both against the helicopter save.
export const HELI_LESSONS = Object.freeze(['liftoff', 'hover', 'landing', 'carry']);
export const HELI_VERSION = 1;
// The Deep's six animals, in the order Kyle named them and then the next two of the Kelp Coast's own list.
export const ANIMALS = Object.freeze(['crab', 'whale', 'otter', 'silver-school', 'turtle', 'ray']);
// The Water Road's nine fights in order. Two thirds of nine is six.
const FIGHTS = WATER_CHAPTERS.filter(chapter => chapter.warlordId).map(chapter => chapter.warlordId);

export const PLAYERS = Object.freeze([
  Object.freeze({name: 'SpikeyFerns', id: 'player-spikey-ferns', rank: 12, fights: Object.freeze([...FIGHTS]),
    storyDone: true, allWeapons: true, deep: true}),
  Object.freeze({name: 'dukes00', id: 'player-dukes00', rank: 10,
    fights: Object.freeze(FIGHTS.slice(0, Math.round(FIGHTS.length * 2 / 3))), storyDone: false}),
]);

// The notoriety a rank starts at (src/notoriety.js: each rank costs 150 more than the last, from 400).
export function xpForRank(rank) {
  let xp = 0;
  for (let r = 1; r < rank; r++) xp += 400 + 150 * (r - 1);
  return xp;
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const union = (...lists) => [...new Set(lists.flatMap(list => Array.isArray(list) ? list : []))];
const maxed = () => Object.fromEntries(Object.keys(UPGRADE_TYPES).map(type => [type, 3]));
const plain = name => String(name).toLowerCase().replace(/\s+/g, '');

// Every course that can be bought in the released game.
export function buyableCourses(flags = createFeatureFlags({storage: null, qa: false, search: ''})) {
  return COURSE.filter(course => {
    const manifest = CIRCUIT_MANIFESTS.find(item => item.id === course.id);
    return !course.practice && Object.hasOwn(COURSE_PRICES, course.id) && !courseUnlockRequirement(course) &&
      (!manifest || manifest.slot !== undefined || flags.enabled(manifest.flag));
  }).map(course => course.id);
}

// A warlord the player has not beaten yet is beaten the game's own way, so the territory claim, the story card and the
// reward (kit, weapon, crew member, title) are saved exactly as a real win saves them.
function beatWarlord(profile, playerId, id) {
  if (profile.wasteland.warlords?.[id]?.defeated === true) return profile;
  const warlord = WARLORDS[id], size = warlord.team?.length ?? 1, convoy = warlord.format === 'convoy-raid';
  const cpus = Array.from({length: size}, (_, index) => `cpu-${index + 1}`);
  const arena = {version: 1, venueId: warlord.venue ?? 'scrapdome', mode: 'warlord', warlordId: id, warlordBossId: 'cpu-1',
    phase: 'over', result: {reason: convoy ? 'charge' : 'three-wrecks', winnerId: 'player', placings: ['player', ...cpus]},
    participants: [{id: 'player', kind: 'player', team: 'a', wrecks: 3, wrecked: 0}, ...cpus.map((cpu, index) =>
      ({id: cpu, kind: 'cpu', team: 'b', wrecks: 0, wrecked: convoy ? Number(index === 0) : 3}))],
    // The Tollkeeper's fight is the convoy: three valves broken and the charge planted.
    ...(convoy ? {format: warlord.format, clockSec: 100, convoy: {rigId: 'cpu-1', valves: [0, 0, 0],
      playerBroken: [true, true, true], playerValvesBroken: 3, finished: true, chargePlanted: true}} : {})};
  const settled = settleWarlordResult(profile, {runId: 'career-rebuild-' + id, ownerPlayerId: playerId,
    activePlayerId: playerId, arena, car: PRIMARY_CARS[0], cpuDifficulty: 'easy', warlordCardsEnabled: true});
  if (!settled.awarded) throw new Error('The game refused the ' + id + ' win.');
  return settled.profile;
}

function withMedals(profile) {
  if (record(profile.medals) && profile.medals.version !== 1) return profile.medals;
  const cars = {...(profile.medals?.cars ?? {})};
  REBUILT_CARS.forEach((car, index) => {
    const entry = {duel: [0, 0, 0], grandprix: [0, 0, 0], ...cars[car]};
    for (const row of MEDAL_ROWS) {
      entry[row] = MEDAL_LEVELS.map((level, at) => Math.max(entry[row][at], index < MEDAL_PLAN[row][at] ? 1 : 0));
    }
    cars[car] = entry;
  });
  return {version: 1, cars};
}

// The player's profile with everything Kyle named. Progress is added, never taken away: credits, scrap and notoriety
// are raised to the figures named, and a higher figure already saved stays.
export function rebuildProfile(current, player, playerId, {courses = buyableCourses()} = {}) {
  const base = normalizeProfile(current);
  if (base.wasteland?.version !== 1) throw new Error('This career needs a newer game build.');
  if (Number.isSafeInteger(base.story?.version) && base.story.version > 1)
    throw new Error('This story needs a newer game build.');
  const unlockedCars = union(base.unlockedCars, REBUILT_CARS);
  let profile = normalizeProfile({...base, unlockedCars,
    upgrades: {...base.upgrades, ...Object.fromEntries(unlockedCars.map(car => [car, maxed()]))},
    courses: normalizeCourseAccess({version: 1, unlocked: union(base.courses?.unlocked, courses)}),
    medals: withMedals(base),
    heli: {version: HELI_VERSION, ...base.heli, lessons: {...base.heli?.lessons,
      ...Object.fromEntries(HELI_LESSONS.map(lesson => [lesson, true]))}},
    wasteland: {...base.wasteland, discoveredGate: true,
      pacificFinishes: Math.max(10, base.wasteland.pacificFinishes || 0),
      // A warlord fight needs its territory held in full.
      territories: Object.fromEntries(Object.entries(base.wasteland.territories).map(([id, territory]) =>
        [id, Object.hasOwn(TERRITORIES, id) && player.fights.includes(id) ? {...territory, hold: 100} : territory]))},
  });
  for (const id of player.fights) profile = beatWarlord(profile, playerId, id);

  const water = profile.story?.water ?? {};
  const jobs = WATER_CHAPTERS.filter(chapter => chapter.job && player.fights.includes(chapter.warlordId))
    .map(chapter => chapter.warlordId);
  const xp = xpForRank(player.rank);
  const kept = Math.max(xp, base.wasteland.xp || 0);
  let wasteland = {...profile.wasteland, xp: kept, rank: rankForXp(kept), scrap: Math.max(SCRAP, base.wasteland.scrap || 0)};
  if (player.allWeapons) {
    const saved = getSavedProfileWeapons(profile);
    const owned = union(saved.unlocked, WEAPON_IDS,
      Object.keys(ARSENAL_WEAPONS).filter(id => !ARSENAL_WEAPONS[id].town));
    wasteland = {...wasteland,
      weapons: {...saved, unlocked: owned, levels: {...saved.levels, ...Object.fromEntries(owned.map(id => [id, 3]))}},
      kits: {...wasteland.kits, ...Object.fromEntries(profile.unlockedCars.map(car => {
        const kit = wasteland.kits?.[car] ?? {};
        return [car, {...kit, owned: union(kit.owned, Object.keys(ARMOR_KITS), Object.keys(EARNED_ARMOR_KITS)),
          equipped: 'warlord'}];
      }))}};
  }
  profile = {...profile, credits: Math.max(CREDITS, base.credits || 0), wasteland,
    story: {...profile.story, version: 1, water: {...water, read: true, jobs: union(water.jobs, jobs),
      notes: Math.max(water.notes || 0, Math.min(7, player.fights.length)),
      ...(player.storyDone ? {end: true} : {})}}};
  if (player.deep) {
    const deep = profile.deep ?? {};
    profile = {...profile, deep: {...deep, kit: true, sonar: true,
      found: union(deep.found, ['kelp-coast']), raised: union(deep.raised, SIRENA_PIECES),
      logged: union(deep.logged, ANIMALS), pacificFinishes: Math.max(10, deep.pacificFinishes || 0)}};
  }
  return normalizeProfile(profile);
}

// The player list as saved, or an error: a list that cannot be read whole is never written over.
function readRegistry(storage) {
  const raw = storage.getItem(PLAYERS_KEY);
  if (raw === null) {
    // No list yet. An old single profile becomes Player 1, as the game itself reads it; otherwise start empty.
    return storage.getItem(PROFILE_KEY) === null ? {version: 2, activePlayerId: PLAYERS[0].id, players: []} :
      loadPlayers(storage);
  }
  const saved = JSON.parse(raw), read = loadPlayers(storage);
  if (saved?.version !== 2 || !Array.isArray(saved.players) || saved.players.length !== read.players.length ||
      !saved.players.every(player => [1, 2].includes(player?.profile?.version))) {
    throw new Error('The player list could not be read whole.');
  }
  return read;
}

export function rebuildRegistry(registry, options) {
  const players = [...registry.players];
  for (const player of PLAYERS) {
    // The player by name (spaces and capitals aside), then by the old id.
    let index = players.findIndex(item => plain(item.name) === plain(player.name));
    if (index < 0) index = players.findIndex(item => item.id === player.id);
    const id = index < 0 ? player.id : players[index].id;
    const next = {id, name: player.name,
      profile: rebuildProfile(index < 0 ? createProfile() : players[index].profile, player, id, options)};
    if (index < 0) players.push(next);
    else players[index] = next;
  }
  const active = players.some(player => player.id === registry.activePlayerId)
    ? registry.activePlayerId : players[0].id;
  return {version: 2, activePlayerId: active, players};
}

export async function rebuildCareers({storage, backupStore, courses} = {}) {
  if (storage.getItem(REBUILD_MARKER_KEY) !== null) return {rebuilt: false, reason: 'done-before'};
  const next = rebuildRegistry(readRegistry(storage), courses ? {courses} : undefined);
  await backupCareer(storage, backupStore, 'before-career-rebuild');
  if (!savePlayers(next, storage)) throw new Error('The rebuilt careers could not be saved.');
  // Both marks, or the rebuild would run again. Running again only raises figures to the same minimums, never lowers them.
  const mark = (key, value) => { try { storage.setItem(key, value); } catch { storage.setItem(key, value); } };
  // The 16 November scrap grant must not be added again on top of the figures set here, so its mark comes first.
  if (storage.getItem(GRANT_MARKER_KEY) === null) mark(GRANT_MARKER_KEY, 'rebuilt');
  mark(REBUILD_MARKER_KEY, 'rebuilt');
  await storage.flush?.();
  return {rebuilt: true, reason: 'rebuilt', names: PLAYERS.map(player => player.name)};
}

export function rebuildNoticeText(result) {
  return `The careers of ${result.names.join(' and ')} were rebuilt. Choose your player in the menu.`;
}
