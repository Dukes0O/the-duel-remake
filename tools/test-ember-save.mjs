// WW-SAVE: memory-only story and world progress.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createProfile, loadPlayers, normalizeProfile, savePlayers} from '../src/progression.js';
import {getProfileWeapons} from '../src/weapon-upgrades.js';
import {emberOf, markEmberRead, markEmberJob, markEmberEnd, emberFeud, emberRuns, emberFeudWord, applyArrivedRun, applyBattleEnding, emberFurnaceDead} from '../src/story/ember-save.js';
import {normalizeWorld, rememberWorldFound, worldOf} from '../src/world/world-save.js';

let checks = 0;
const ok = (value, label) => { assert.ok(value, label); checks++; };
const same = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const has = (value, key) => Object.hasOwn(value ?? {}, key);
const memory = () => { const data = new Map(); return {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key)}; };

// Reads are views: a legacy career gains neither story nor world fields.
const fresh = createProfile();
same(emberOf(fresh), {}, 'an empty ember story reads as empty');
same(worldOf(fresh), {}, 'an empty world reads as empty');
ok(!has(fresh, 'story') && !has(fresh, 'world'), 'reading does not add optional save fields');

// Story marks rise and keep unknown names on normalize and write.
const read = markEmberRead(fresh);
ok(read.ok && read.changed, 'reading the note is saved once');
same(read.profile.story, {version: 1, ember: {read: true}}, 'first write creates only the Everburn entry');
ok(!markEmberRead(read.profile).changed, 'reading twice changes nothing');
let marked = markEmberJob(read.profile, 'hot-delivery');
marked = markEmberJob(marked.profile, 'get-out-and-walk');
marked = markEmberJob(marked.profile, 'run-him-down');
ok(marked.ok && marked.changed, 'job marks are saved by id');
marked = markEmberJob(marked.profile, 'run-him-down');
ok(!marked.changed, 'earning a job twice changes nothing');
const unknown = {...marked.profile, story: {...marked.profile.story, ember: {...marked.profile.story.ember, jobs: ['run-him-down', 'future-job'], mystery: {keep: true}}}};
same(emberOf(unknown).jobs, ['run-him-down', 'future-job'], 'unknown job names survive reading');
same(emberOf({...unknown, story: {...unknown.story, ember: {...unknown.story.ember, read: false}}}).read, false,
  'normalization checks known marks without adding unknowns');
const older = markEmberJob(unknown, 'hot-delivery');
same(older.profile.story.ember.jobs, ['run-him-down', 'future-job', 'hot-delivery'], 'a write never drops later job marks');
let allJobs = read.profile;
for (const id of ['hot-delivery', 'get-out-and-walk', 'run-him-down', 'slow-ride', 'key-under-the-mall', 'the-everburn'])
  allJobs = markEmberJob(allJobs, id).profile;
const ended = markEmberEnd(allJobs);
ok(ended.changed && !markEmberEnd(ended.profile).changed, 'the ending mark is saved once');
same(emberOf({...read.profile, story: {version: 2, ember: {read: true, jobs: ['future']}}}), {},
  'a newer story is not shown by this build');

// A lent weapon belongs to the current job only. It never changes the profile.
const beforeLoan = JSON.stringify(read.profile);
const loaned = markEmberJob(read.profile, 'hot-delivery');
same(JSON.stringify(read.profile), beforeLoan, 'finishing a job with a loaned flamethrower does not mutate the given profile');
ok(!getProfileWeapons(read.profile).unlocked.includes('flamethrower'), 'the loan is not an earned unlock');
ok(loaned.changed, 'finishing job 1 records the story mark');

// Job 3 earns the flamethrower through the saved weapon list; job 6 earns Cinder through crew ownership.
let career = read.profile;
for (const id of ['hot-delivery', 'get-out-and-walk', 'run-him-down']) career = markEmberJob(career, id).profile;
ok(getProfileWeapons(career).unlocked.includes('flamethrower'), 'job 3 unlocks the flamethrower through profile weapons');
const afterFlamer = career;
career = markEmberJob(career, 'run-him-down').profile;
same(career, afterFlamer, 'earning the flamethrower twice changes nothing');
for (const id of ['slow-ride', 'key-under-the-mall', 'the-everburn']) career = markEmberJob(career, id).profile;
ok(career.wasteland.crew.unlocked.includes('cinder'), 'job 6 adds Cinder to the existing crew unlock list');
const afterCinder = career;
career = markEmberJob(career, 'the-everburn').profile;
same(career, afterCinder, 'earning Cinder twice changes nothing');
{
  const future = {...read.profile, wasteland: {...read.profile.wasteland, version: 2}};
  const result = markEmberJob(future, 'run-him-down');
  ok(!result.ok && !result.changed, 'a future Wasteland career refuses an older reward write');
  same(result.profile.wasteland.version, 2, 'the future career version is preserved');
}

// RUN-GAS: the feud and the run count. Missing or damaged values read as Raiding and 0; older saves read exactly as before.
{
  same([emberFeud(fresh), emberRuns(fresh)], [2, 0], 'a career with no Everburn story reads Raiding and 0 runs');
  same([emberFeud(allJobs), emberRuns(allJobs)], [2, 0], 'a career with the six jobs won and no feud saved reads Raiding and 0 runs');
  same(emberFeudWord(1), 'Watching', 'feud 1 is Watching');
  same([2, 3, 4].map(emberFeudWord), ['Raiding', 'Hunting', 'War party'], 'feud 2, 3 and 4 are Raiding, Hunting and War party');
  same(emberFeudWord(undefined), 'Raiding', 'a missing feud reads as Raiding');
  const before = JSON.stringify(allJobs);
  ok(!has(emberOf(allJobs), 'feud') && !has(emberOf(allJobs), 'runs'), 'reading an older save adds neither feud nor runs');
  same(JSON.stringify(allJobs), before, 'reading the feud does not change the profile');
  for (const [feud, runs] of [[0, -1], [5, 1.5], ['3', '2'], [null, null], [NaN, Infinity], [2.5, 2 ** 60], [[3], {}]]) {
    const damaged = {...allJobs, story: {...allJobs.story, ember: {...allJobs.story.ember, feud, runs}}};
    same([emberFeud(damaged), emberRuns(damaged)], [2, 0], `damaged feud ${JSON.stringify(feud)} and runs ${JSON.stringify(runs)} read as Raiding and 0`);
    same([emberOf(damaged).feud, emberOf(damaged).runs], [2, 0], 'and are repaired in the entry that is read');
  }
  const kept = {...allJobs, story: {...allJobs.story, ember: {...allJobs.story.ember, feud: 4, runs: 7, mystery: {keep: true}}}};
  same([emberFeud(kept), emberRuns(kept), emberOf(kept).mystery], [4, 7, {keep: true}], 'good values and unknown names are kept');
  same(emberOf({...kept, story: {version: 2, ember: {feud: 4, runs: 7}}}), {}, 'a newer story is not shown by this build');

  // An arrived run moves the feud one step and adds one run.
  let step = applyArrivedRun(allJobs, 'boneyard');
  ok(step.ok && step.changed, 'a Boneyard run arriving is saved');
  same([step.feudBefore, step.feudAfter, step.runs, emberFeud(step.profile), emberRuns(step.profile)], [2, 3, 1, 3, 1],
    'the Boneyard road raises the feud from Raiding to Hunting and counts one run');
  ok(!step.reachedWarParty, 'Hunting is not yet War party');
  step = applyArrivedRun(step.profile, 'boneyard');
  ok(step.reachedWarParty && step.feudAfter === 4, 'the next Boneyard run reaches War party and says so');
  step = applyArrivedRun(step.profile, 'boneyard');
  same([step.feudAfter, step.runs, step.reachedWarParty], [4, 3, false], 'the feud never rises above War party; the run still counts; no second War party line');
  step = applyArrivedRun(step.profile, 'long');
  same([step.feudBefore, step.feudAfter, step.runs], [4, 3, 4], 'the long road lowers the feud one step');
  let low = allJobs;
  for (let index = 0; index < 4; index++) low = applyArrivedRun(low, 'long').profile;
  same([emberFeud(low), emberRuns(low)], [1, 4], 'the feud never falls below Watching');
  same(applyArrivedRun(low, 'boneyard').feudAfter, 2, 'and rises again from Watching');
  const afterRun = applyArrivedRun(allJobs, 'long').profile;
  same(afterRun.story.ember.jobs, allJobs.story.ember.jobs, 'a run leaves the six jobs as they were');
  same(afterRun.story.ember.read, allJobs.story.ember.read, 'a run leaves the note as it was');
  same(JSON.stringify(allJobs), before, 'applying a run does not change the profile it was given');
  const partial = applyArrivedRun(read.profile, 'boneyard');
  // GAS-RUN-OFFER: whether a run may start is decided by the offer (gasRunAvailable, tools/test-gas-run-offer.mjs), not by the writer, so a
  // save with no job marked counts an arrived run the same way (a new save reaches the run with Night 2 banked).
  ok(partial.ok && partial.changed && emberRuns(partial.profile) === 1 && !has(emberOf(partial.profile), 'jobs'), 'an arrived run counts for a save with no job marked, and writes no job mark');
  ok(!applyArrivedRun(allJobs, 'sideways').ok, 'an unknown road is refused');
  const ahead = {...allJobs, story: {version: 2, ember: {feud: 3}}};
  ok(!applyArrivedRun(ahead, 'boneyard').ok, 'a save from a newer build is not written');
  same(applyArrivedRun(ahead, 'boneyard').profile, ahead, 'and is kept exactly');
  // A damaged feud is repaired by the next arrival, from Raiding.
  const repaired = applyArrivedRun({...allJobs, story: {...allJobs.story, ember: {...allJobs.story.ember, feud: 'x', runs: -3}}}, 'boneyard');
  same([repaired.feudBefore, repaired.feudAfter, repaired.runs], [2, 3, 1], 'a damaged save is repaired by the next arrival');
}

// FIELD-BATTLE-ASH: `furnaceDead`, and the two endings of the battle that write the save. Older saves read exactly as before.
{
  const warParty = (ember = {}) => ({...allJobs, story: {...allJobs.story, ember: {...allJobs.story.ember, feud: 4, runs: 6, ...ember}}});
  const snapshot = JSON.stringify(allJobs);
  ok(!emberFurnaceDead(fresh) && !emberFurnaceDead(allJobs), 'a career with no furnaceDead saved reads as false');
  ok(!has(emberOf(allJobs), 'furnaceDead'), 'reading an older save does not add furnaceDead');
  same(JSON.stringify(allJobs), snapshot, 'reading furnaceDead changes nothing');
  ok(emberFurnaceDead(warParty({furnaceDead: true})), 'a saved furnaceDead of true is kept');
  for (const damaged of [false, 1, 'true', null, [], {}, 0]) {
    const profile = warParty({furnaceDead: damaged});
    ok(!emberFurnaceDead(profile) && emberOf(profile).furnaceDead === false, `a damaged furnaceDead ${JSON.stringify(damaged)} reads as false and is repaired to false`);
  }
  same(emberFurnaceDead({...warParty({furnaceDead: true}), story: {version: 2, ember: {furnaceDead: true}}}), false, 'a newer story is not shown by this build');
  const before = JSON.stringify(warParty());
  // The battle won: the furnace is dead for good, the feud falls to Watching, one run is counted.
  const won = applyBattleEnding(warParty(), 'won');
  ok(won.ok && won.changed, 'a battle won is saved');
  same([won.feudBefore, won.feudAfter, won.runs, won.furnaceDead, emberFeud(won.profile), emberRuns(won.profile), emberFurnaceDead(won.profile)],
    [4, 1, 7, true, 1, 7, true], 'a battle won sets furnaceDead, the feud to Watching and adds one run');
  same(won.profile.story.ember.jobs, allJobs.story.ember.jobs, 'a battle won leaves the six jobs as they were');
  same(JSON.stringify(warParty()), before, 'applying a battle does not change the profile it was given');
  // Arrived with the furnace still rolling: one run, the feud stays at War party, the furnace is alive.
  const arrived = applyBattleEnding(warParty(), 'arrived');
  ok(arrived.ok && arrived.changed, 'a battle that ends with the furnace still rolling is saved');
  same([arrived.feudBefore, arrived.feudAfter, arrived.runs, arrived.furnaceDead, emberFeud(arrived.profile), emberFurnaceDead(arrived.profile)],
    [4, 4, 7, false, 4, false], 'arriving with the furnace rolling adds one run, keeps War party and leaves the furnace alive');
  ok(!has(emberOf(arrived.profile), 'furnaceDead'), 'and writes no furnaceDead');
  // What it refuses.
  ok(!applyBattleEnding(warParty(), 'sideways').ok, 'an unknown ending is refused');
  ok(!applyBattleEnding(allJobs, 'won').ok && !applyBattleEnding(read.profile, 'won').ok, 'no battle without War party, with the six jobs marked or not');
  ok(!applyBattleEnding(warParty({feud: 3}), 'won').ok, 'no battle at Hunting');
  ok(!applyBattleEnding(warParty({furnaceDead: true}), 'won').ok && !applyBattleEnding(warParty({furnaceDead: true}), 'arrived').ok, 'no battle once the furnace is dead');
  const ahead = {...allJobs, story: {version: 2, ember: {feud: 4}}};
  ok(!applyBattleEnding(ahead, 'won').ok && applyBattleEnding(ahead, 'won').profile === ahead, 'a save from a newer build is not written');
  // An ordinary run after the win: the feud climbs again, the furnace stays dead.
  const later = applyArrivedRun(won.profile, 'boneyard');
  ok(later.ok && emberFurnaceDead(later.profile) && emberFeud(later.profile) === 2, 'a Boneyard run after the win raises the feud and the furnace stays dead');
}

// World discoveries are an additive union and keep unknown fields and names.
const worldBase = {...createProfile(), world: {found: ['old-place', 'mystery-find'], later: {keep: 1}}};
const worldNormalized = normalizeWorld(worldBase.world);
same(worldNormalized.found, ['old-place', 'mystery-find'], 'world normalization keeps unknown discoveries');
const found = rememberWorldFound(worldBase, 'tin-town');
same(found.world.found, ['old-place', 'mystery-find', 'tin-town'], 'world finds only grow');
same(rememberWorldFound(found, 'old-place'), found, 'finding the same place twice changes nothing');
same(found.world.later, {keep: 1}, 'unknown world data survives a discovery');
same(normalizeWorld({found: ['tin-town', 'tin-town', 3, 'future-place']}).found,
  ['tin-town', 'future-place'], 'normalization removes invalid and duplicate ids');

// Legacy fixtures have no new keys; a memory-only load/save round-trip preserves them.
{
  const fixtures = readdirSync(new URL('./fixtures/saves/', import.meta.url))
    .filter(name => name.endsWith('.json')).sort();
  for (const name of fixtures) {
    const fixture = JSON.parse(readFileSync(new URL(`./fixtures/saves/${name}`, import.meta.url), 'utf8'));
    const storage = memory();
    const key = 'the-duel-players-v2';
    storage.setItem(key, JSON.stringify(fixture.storage[key]));
    const loaded = loadPlayers(storage);
    const first = loaded.players.map(player => normalizeProfile(player.profile));
    savePlayers(loaded, storage);
    const reloaded = loadPlayers(storage);
    same(reloaded.players.map(player => player.profile), first, `${name} load/save round-trips unchanged`);
  }
}

console.log(`test-ember-save: ${checks} checks passed`);
