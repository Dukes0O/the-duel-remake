import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {
  backupBeforeMigration,backupCareer,captureCareer,createCareerExport,createIndexedDbBackupStore,
  importCareer,needsCareerMigration,parseCareerExport,restoreCareerBackup,setTownModuleLoaderForTests,
} from '../src/career-backup.js';
import {createProfile,createPlayerRegistry,loadPlayers,savePlayers,PLAYERS_KEY} from '../src/progression.js';
import {loadLeaderboard} from '../src/leaderboard.js';
import {loadGhosts} from '../src/ghost.js';
import {newTownRecord, WALL_TOWN_SAVE_VERSION} from '../src/world/open/wall-town-notice-rule.js';
import {HOME_RECORD_VERSION, newHome, upgradeHome} from '../src/world/open/home-rule.js';
import {checkBackupIdentity,memoryBackupDatabase} from './fixtures/memory-backup-db.mjs';
import {savedOpenRecord} from '../src/world/open/open-save.js';

function memoryStorage(initial={}){
  const values=new Map(Object.entries(initial));
  let failNextWrite=false,failEveryWrite=false;
  return {
    get length(){return values.size;},
    key(index){return [...values.keys()][index]??null;},
    getItem(key){return values.get(key)??null;},
    setItem(key,value){
      if(failNextWrite||failEveryWrite){failNextWrite=false;throw new Error('Quota exceeded');}
      values.set(key,String(value));
    },
    removeItem(key){values.delete(key);},
    failOnce(){failNextWrite=true;},
    failAlways(){failEveryWrite=true;},
    allowWrites(){failEveryWrite=false;},
  };
}
function memoryBackups(){
  const records=new Map();
  return {
    records,
    async save(record, {append = false} = {}) {
      if (append) assert(!records.has(record.id), 'append preserves existing backups');
      records.set(record.id, structuredClone(record));
    },
    async findBackup(matches) {return structuredClone([...records.values()].find(matches));},
    async load(id){return structuredClone(records.get(id));},
  };
}

test('WALL-KEPT-SAVES: real IndexedDB append, cursor and complete identity', async () => {
  await checkBackupIdentity(memoryStorage, (source, store, towns) =>
    backupCareer(source, store, 'migration', undefined, towns, {reuse: true}));
});
test('WALL-KEPT-SAVES: a failed search falls back to a fresh verified backup', async () => {
  for (const failure of [new Error('cursor row unreadable'), new TypeError('bad row')]) {
    const source = memoryStorage({[PLAYERS_KEY]: '{}'}), store = memoryBackups();
    const prior = await backupCareer(source, store);
    store.findBackup = () => {throw failure;};
    const fresh = await backupBeforeMigration(source, store);
    assert.notEqual(fresh.id, prior.id);
    assert.deepEqual(await store.load(prior.id), prior);
    assert.deepEqual(fresh.entries, captureCareer(source));
    assert.equal(store.records.size, 2);
  }
});
test('WALL-KEPT-SAVES: ten unreadable-town starts reuse the same warning and career bytes', async () => {
  const source = memoryStorage({[PLAYERS_KEY]: '{}',
    'the-duel-town-pointer-v1': JSON.stringify({version: 1, ids: ['missing']})});
  const store = memoryBackups(), towns = {towns: async () => {throw new Error('unreadable');}};
  const first = await backupCareer(source, store, 'migration', undefined, towns, {reuse: true});
  for (let start = 1; start < 10; start++) {
    const copy = await backupCareer(source, store, 'migration', undefined, towns, {reuse: true});
    assert.deepEqual(copy, first);
  }
  assert.match(first.townWarning, /town could not be read/i);
  assert.deepEqual(first.entries, captureCareer(source));
  assert.equal(store.records.size, 1);
});

// A prior verified backup can be found after a restart, even if it had another reason.
{
  const {kept, ...town} = newTownRecord();
  const registry = createPlayerRegistry(createProfile());
  registry.players[0].profile.story = {open: {wallTown: {...town, version: 2}}};
  const original = JSON.stringify(registry);
  const source = memoryStorage({[PLAYERS_KEY]: original});
  const store = memoryBackups();
  const existing = await backupCareer(source, store, 'before-import');
  assert.equal((await backupBeforeMigration(source, store)).id, existing.id);
  assert.equal(store.records.size, 1);
  registry.players[0].name = 'Changed career';
  source.setItem(PLAYERS_KEY, JSON.stringify(registry));
  const changed = await backupBeforeMigration(source, store);
  assert.notEqual(changed.id, existing.id);
  assert.equal(store.records.size, 2);
  source.setItem(PLAYERS_KEY, original);
  assert.equal((await backupBeforeMigration(source, store)).id, existing.id);
  assert.deepEqual(await store.load(existing.id), existing);
  assert.deepEqual(await store.load(changed.id), changed);
  assert.equal(store.records.size, 2);
}

// Home records live at profile.story.open.home; world.open.home is their outing copy.
for (const version of [1, 2, 3, 4, 5, 6, 7]) {
  const home = {version, name: 'Old ground', pieces: [{kind: 'panel', i: 2, j: 0, axis: 'x'}], marks: []};
  if (version >= 2) Object.assign(home, {hens: [{name: 'Clover', breed: 'tin-town-brown', due: 120}],
    boxes: [{i: 2, j: 3, eggs: 7}], eggs: 31, lastSeen: 1000});
  if (version >= 3) Object.assign(home, {builds: [{kind: 'shed', i: 2, j: 8, turn: 0, stage: 2}],
    loads: {coop: 'stack', shed: {i: 2, j: 8}}, flatbed: {x: 1, z: 2, yaw: .3}});
  if (version >= 4) {
    home.builds.push({kind: 'shed', i: 7, j: 8, turn: 0, stage: 4});
    home.crew = {job: {kind: 'shed', i: 2, j: 8}, began: 950, done: 1900};
  }
  if (version >= 5) {
    home.loads.tower = 'bed';
    home.raids = {played: 7200, sittings: 6, nextDue: 8100, testDone: true, won: 2, lost: 1};
    home.pieces[0].down = true;
  }
  if (version >= 6) {
    home.loot = [{kind: 'crate', position: {x: 5920, z: 110, yaw: .4}, worth: 4}];
    home.scrap = 93; home.carters = {began: 950};
  }
  if (version >= 7) {
    home.well = {i: 15, j: 15, depth: 12, water: 12, pump: true}; home.loads.tank = 'stack';
    home.builds.push({kind: 'tank', i: 16, j: 15, turn: 0, stage: 4, litres: 375, filled: 1000});
  }
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}, story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home',
    players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(source), store = memoryBackups();
  assert.equal(needsCareerMigration(source), true, `home v${version} needs a backup`);
  await assert.rejects(backupBeforeMigration(source, {
    save: async () => { throw new Error('backup unavailable'); },
  }), /backup unavailable/);
  assert.deepEqual(captureCareer(source), before, 'a failed backup leaves the old home unchanged');
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, 'an unverified backup leaves the old home unchanged');
  const saved = await backupBeforeMigration(source, store);
  assert.deepEqual((await store.load(saved.id)).entries, before, 'the verified backup keeps every original byte');
  assert.deepEqual(captureCareer(source), before, 'backup detection never upgrades the home');
  const upgraded = upgradeHome(home);
  assert.equal(upgraded.version, HOME_RECORD_VERSION);
  for (const [key, value] of Object.entries(home)) if (key !== 'version') {
    if (key === 'loads') assert.deepEqual(upgraded.loads, {...value, ...(version < 5 ? {tower: 'stack'} : {}), ...(version < 7 ? {tank: 'stack'} : {}), greenhouse: 'stack', hut: 'stack'});
    else assert.deepEqual(upgraded[key], value);
  }
  profile.story.open.home = upgraded;
  source.setItem(PLAYERS_KEY, JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]}));
  assert.equal(needsCareerMigration(source), false, 'a current home alone asks for no repeat migration backup');
}
// HOME-GROUND-9: the actual preceding record has no timber fields and keeps every byte in its verified backup.
{
  const home = {...newHome('Step eight', 1000), version: 13, eggs: 37, darkEggs: 9, scrap: 123,
    raidsOut: {done: 5, quiet: 2, lastLoud: 4}, rats: {raids: 1, eggs: 6, darkEggs: 2}};
  delete home.timber; delete home.timberRuns;
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}, story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home',
    players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(source), store = memoryBackups();
  assert.equal(needsCareerMigration(source), true, 'step 8 requires a verified backup before its timber upgrade');
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, 'unverified backup preserves the complete step 8 career');
  const saved = await backupBeforeMigration(source, store);
  assert.deepEqual((await store.load(saved.id)).entries, before, 'the verified backup keeps every step 8 field');
  const upgraded = upgradeHome(home);
  for (const [key, value] of Object.entries(home)) if (key !== 'version') assert.deepEqual(upgraded[key], value);
  assert.equal(upgraded.timber, 0);
  assert.deepEqual(upgraded.timberRuns, {done: 0, lost: 0, turned: 0});
  assert.deepEqual(captureCareer(source), before, 'building an upgraded record never writes the source career');
}
for (const home of [undefined, newHome('Current'), {...newHome('Future'), version: HOME_RECORD_VERSION + 1}]) {
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}, story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home',
    players: [{id: 'home', name: 'Home', profile}]})});
  assert.equal(needsCareerMigration(source), false, 'absent, current and future homes are not old-home migrations');
}
// HOME-GROUND-5C: a genuine 5B tin and garden must survive the verified backup unchanged.
{
  const home = {...newHome('5B garden', 1000), version: 8, eggs: 31,
    seeds: {spinach: 2, carrots: 4, beans: 6, firePeppers: 1, jumpingBeans: 2},
    foods: {firePeppers: 3, jumpingBeans: 4}, tin: ['jumpingBeans', 'firePeppers', null]};
  delete home.moreSeeds; delete home.folk; delete home.shown; delete home.loads.hut;
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}, story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home',
    players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(source), store = memoryBackups();
  assert.equal(needsCareerMigration(source), true, 'a version 8 garden requires its verified backup');
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, 'an unverified 5B backup leaves all original bytes intact');
  const saved = await backupBeforeMigration(source, store);
  assert.deepEqual((await store.load(saved.id)).entries, before, 'the 5B backup verifies every original byte');
  assert.deepEqual(loadPlayers(source).players[0].profile.story.open.home, home, 'loading 5B does not upgrade or lose food');
  const upgraded = upgradeHome(home);
  for (const key of ['seeds', 'foods']) for (const [id, count] of Object.entries(home[key]))
    assert.equal(upgraded[key][id], count, 'migration keeps every older food and seed count');
  for (const [key, value] of Object.entries(home)) if (!['version', 'seeds', 'foods'].includes(key))
    assert.deepEqual(upgraded[key], key === 'loads' ? {...value, hut: 'stack'} : value, 'migration keeps every other 5B field');
}
// HOME-GROUND-7: a genuine step 6 home is backed up byte for byte before the additive upgrade.
{
  const home = {...newHome('Step six', 1000), version: 10, eggs: 31, scrap: 91,
    ditch: [{i: -1, j: 4}], cellar: {dug: 2}, pond: {i: 12, j: 12, scoops: 2, litres: 0, filled: null}};
  delete home.folk; delete home.shown; delete home.loads.hut;
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}, story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(source), store = memoryBackups();
  assert.equal(needsCareerMigration(source), true, 'step 6 requires the verified migration backup');
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, 'failed verification keeps every step 6 byte');
  const saved = await backupBeforeMigration(source, store);
  assert.deepEqual((await store.load(saved.id)).entries, before, 'the backup contains the original step 6 bytes');
  assert.deepEqual(loadPlayers(source).players[0].profile.story.open.home, home, 'loading step 6 does not upgrade it');
  const upgraded = upgradeHome(home);
  for (const [key, value] of Object.entries(home)) if (key !== 'version')
    assert.deepEqual(upgraded[key], key === 'loads' ? {...value, hut: 'stack'} : value, 'step 7 keeps old field ' + key);
  assert.deepEqual([upgraded.folk, upgraded.shown], [[], false], 'step 7 starts with nobody invited or taught');
}
test('HARM-MISSION-FAILED: protect the exact Preview bytes before promoting Town cast', async () => {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/saves/27-story-save-point.json', import.meta.url), 'utf8'));
  const storage = memoryStorage();
  savePlayers(fixture.storage[PLAYERS_KEY], storage);
  const registry = JSON.parse(storage.getItem(PLAYERS_KEY));
  const profile = registry.players[0].profile;
  profile.raceSettings = {footCamera: 'first-person'};
  const open = profile.story.open;
  open.peopleHarm = {version: 1, people: {
    fathom: {kind: 'resident', health: 0, night: 2},
    kedge: {kind: 'resident', health: 60, night: 3},
  }, killings: 1, warned: true};
  const original = JSON.stringify(registry);
  storage.setItem(PLAYERS_KEY, original);
  const database = memoryBackupDatabase();
  const store = createIndexedDbBackupStore(database.factory);

  assert.equal(needsCareerMigration(storage), true);
  const backup = await backupBeforeMigration(storage, store);
  assert.equal((await store.load(backup.id)).entries[PLAYERS_KEY], original);
  const normalized = savedOpenRecord(loadPlayers(storage).players[0].profile);
  for (let start = 0; start < 3; start++) {
    const reopenedStore = createIndexedDbBackupStore(database.factory);
    assert.deepEqual(await backupBeforeMigration(storage, reopenedStore), backup);
    assert.equal(database.rows.size, 1, 'reopening the same Preview career reuses its verified backup');
    assert.equal(storage.getItem(PLAYERS_KEY), original);
  }
  assert.equal(storage.getItem(PLAYERS_KEY), original, 'loading does not rewrite the protected source');
  assert.deepEqual(normalized.peopleHarm, {version: 1, people: {
    'former-resident/fathom': {kind: 'resident', health: 0, night: 2},
    kedge: {kind: 'main', health: 80, night: 3},
  }, killings: 1, warned: true});

  open.peopleHarm = normalized.peopleHarm;
  storage.setItem(PLAYERS_KEY, JSON.stringify(registry));
  assert.equal(await backupBeforeMigration(storage, store), null, 'the current shape needs no further migration');
  open.peopleHarm = {version: 1, people: {fathom: {kind: 'resident', health: 0, night: 2}}, killings: 0, warned: false};
  storage.setItem(PLAYERS_KEY, JSON.stringify(registry));
  assert.equal(await backupBeforeMigration(storage, store), null, 'an invalid death count is ignored rather than promoted');
  assert.equal(database.rows.size, 1);
});

const dir=new URL('./fixtures/saves/',import.meta.url);
const fixtures=readdirSync(fileURLToPath(dir)).filter(name=>name.endsWith('.json')).sort();
// The exact roster is pinned once, in test-save-fixtures; here every fixture must back up.
assert.ok(fixtures.length>=15,'no historical save fixture is skipped');
for(const name of fixtures){
  const fixture=JSON.parse(readFileSync(new URL(name,dir),'utf8'));
  const source=memoryStorage(Object.fromEntries(Object.entries(fixture.storage).map(([key,value])=>[key,JSON.stringify(value)])));
  source.setItem('duel_graphics_quality','performance');
  source.setItem('duel_future_save_v3','{"untouched":true}');
  const raw=captureCareer(source),text=createCareerExport(source);
  assert.deepEqual(parseCareerExport(text).entries,raw,name+' export kept every byte');
  const prior=memoryStorage({'the-duel-players-v2':JSON.stringify({version:2,activePlayerId:'old',players:[{id:'old',name:'Old',profile:{version:2,credits:99}}]}),'other-app-key':'unrelated'});
  const previous=captureCareer(prior),backups=memoryBackups();
  const result=await importCareer(text,{storage:prior,backupStore:backups});
  assert.deepEqual(captureCareer(prior),raw,name+' import kept every byte');
  assert.equal(prior.getItem('other-app-key'),'unrelated',name+' unrelated origin data');
  assert.deepEqual((await backups.load(result.backupId)).entries,previous,name+' pre-import recovery copy');
  assert.ok(loadPlayers(prior).players.length>=1,name+' players load');
  loadLeaderboard(prior);loadGhosts(prior);
  await restoreCareerBackup(result.backupId,{storage:prior,backupStore:backups});
  assert.deepEqual(captureCareer(prior),previous,name+' recovery restored old data');
}

const legacy=JSON.parse(readFileSync(new URL('01-single-profile.json',dir),'utf8'));
const old=memoryStorage({'the-duel-profile-v1':JSON.stringify(legacy.storage['the-duel-profile-v1'])});
const oldRaw=captureCareer(old),backups=memoryBackups();
const backupSource=readFileSync(new URL('../src/career-backup.js',import.meta.url),'utf8');
assert.doesNotMatch(backupSource,/^import .*town\//m,'town code is not statically imported by career backup');
let townLoads=0;
setTownModuleLoaderForTests(async()=>{townLoads++;throw new Error('unexpected town load');});
const oldBackup = await backupCareer(old,backups,'no-town-load');
assert.equal(townLoads,0,'an old career with no town never invokes the town loader');
assert.deepEqual(captureCareer(old),oldRaw,'the old career stays byte for byte unchanged');
assert.equal(needsCareerMigration(old),true);
const migration=await backupBeforeMigration(old,backups);
assert.equal(migration.id, oldBackup.id, 'startup reuses the verified copy even with a different reason');
old.setItem('the-duel-players-v2',JSON.stringify({version:2,activePlayerId:'new',players:[{id:'new',name:'New',profile:{...createProfile(),raceSettings:{footCamera:'first-person'}}}]}));
assert.deepEqual((await backups.load(migration.id)).entries,oldRaw,'migration backup predates write');
assert.equal(needsCareerMigration(old),false);
assert.equal(await backupBeforeMigration(old,backups),null,'no backup for unchanged format');
const townFailureSource=memoryStorage({'the-duel-profile-v1':JSON.stringify(legacy.storage['the-duel-profile-v1']),
  'the-duel-town-pointer-v1':JSON.stringify({version:1,ids:['unreadable-town']})});
const townFailureBytes=captureCareer(townFailureSource),townFailureBackups=memoryBackups();
setTownModuleLoaderForTests(async()=>{townLoads++;return {createTownStore:()=>({towns:async()=>{throw new Error('IndexedDB blocked');}}),
  readTownPointer:()=>['unreadable-town']};});
const townFailureMigration=await backupBeforeMigration(townFailureSource,townFailureBackups);
assert.deepEqual(captureCareer(townFailureSource),townFailureBytes,'town storage failure does not alter migration bytes');
assert.deepEqual((await townFailureBackups.load(townFailureMigration.id)).entries,townFailureBytes,'migration backup preserves exact career bytes');
assert.match(townFailureMigration.townWarning,/town could not be read/i,'backup records a plain town read warning');
assert.equal(townLoads,1,'only the career with a town pointer asks for the town module');
setTownModuleLoaderForTests(undefined);
assert.equal(needsCareerMigration(memoryStorage({'the-duel-leaderboard-v1':'{"version":1,"entries":[]}'})),true,'orphaned records are copied before a new player registry is written');
const legacyWarlordProfile = {...createProfile(), raceSettings: {footCamera: 'first-person'}};
legacyWarlordProfile.wasteland.warlords = {defeated: ['sal', 'future-legacy-warlord']};
const legacyWarlordRegistry = {version: 2, activePlayerId: 'legacy-warlord', players: [{
  id: 'legacy-warlord', name: 'Legacy Warlord', profile: legacyWarlordProfile,
}]};
const legacyWarlordStorage = memoryStorage({
  'the-duel-players-v2': JSON.stringify(legacyWarlordRegistry),
});
const legacyWarlordRaw = captureCareer(legacyWarlordStorage);
const legacyWarlordBackups = memoryBackups();
assert.equal(needsCareerMigration(legacyWarlordStorage), true,
  'the defeated-id array requires a verified backup before per-warlord records are written');
const legacyWarlordBackup = await backupBeforeMigration(
  legacyWarlordStorage, legacyWarlordBackups);
assert.deepEqual((await legacyWarlordBackups.load(legacyWarlordBackup.id)).entries,
  legacyWarlordRaw, 'the verified backup keeps the exact legacy defeated-id bytes');
const legacyWarlordExport = createCareerExport(legacyWarlordStorage);
assert.deepEqual(parseCareerExport(legacyWarlordExport).entries, legacyWarlordRaw,
  'a career export with the old defeated-id array remains valid');
// CAR-01 must back up saves that already have valid discovery fields but lack
// the new currency and territory shape. All storage here is memory-only.
for (const missing of ['scrap', 'territories', 'territory-entry', 'muddyHollow',
  'muddy-hollow-hubcaps', 'muddy-hollow-discovered', 'muddy-hollow-finishes']) {
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}};
  if (missing === 'territory-entry') delete profile.wasteland.territories.sal;
  else if (missing === 'muddy-hollow-hubcaps') delete profile.wasteland.muddyHollow.hubcaps;
  else if (missing === 'muddy-hollow-discovered') delete profile.wasteland.muddyHollow.discovered;
  else if (missing === 'muddy-hollow-finishes') delete profile.wasteland.muddyHollow.titanHighCountryFinishes;
  else delete profile.wasteland[missing];
  const source = memoryStorage({'the-duel-players-v2': JSON.stringify({
    version: 2, activePlayerId: 'phase-one',
    players: [{id: 'phase-one', name: 'Phase One', profile}],
  })});
  const before = captureCareer(source), store = memoryBackups();
  assert.equal(needsCareerMigration(source), true, missing + ' requires backup');
  await assert.rejects(backupBeforeMigration(source, {
    save: async () => { throw new Error('backup unavailable'); },
  }), /backup unavailable/);
  assert.deepEqual(captureCareer(source), before, missing + ' failed backup leaves bytes unchanged');
  await assert.rejects(backupBeforeMigration(source, {
    save: async () => {}, load: async () => null,
  }), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, missing + ' unverified backup leaves bytes unchanged');
  const saved = await backupBeforeMigration(source, store);
  assert.deepEqual((await store.load(saved.id)).entries, before, missing + ' verified original bytes');
}

const malformed=memoryStorage({'the-duel-players-v2':JSON.stringify({version:2,activePlayerId:'broken',players:[{id:'broken',name:'Broken',profile:{version:9,raceSettings:{}}}]})});
assert.equal(needsCareerMigration(malformed),true,'normalization that would rewrite a damaged profile is backed up');
const changing=memoryStorage({'the-duel-profile-v1':JSON.stringify(legacy.storage['the-duel-profile-v1'])});
const changingBackups=memoryBackups();
await assert.rejects(backupBeforeMigration(changing,{
  async save(record){await changingBackups.save(record);changing.setItem('duel_route_variant','route-b');},
  load:id=>changingBackups.load(id),
}),/changed while/);

const current=memoryStorage({'the-duel-players-v2':JSON.stringify({version:2,activePlayerId:'current',players:[{id:'current',name:'Current',profile:{...createProfile(),raceSettings:{}}}]})});
const original=captureCareer(current),file=createCareerExport(memoryStorage({'the-duel-profile-v1':JSON.stringify(legacy.storage['the-duel-profile-v1'])}));
const badCredits=JSON.parse(file);badCredits.entries['the-duel-profile-v1']=JSON.stringify({...legacy.storage['the-duel-profile-v1'],credits:'banana'});
const badNested=JSON.parse(createCareerExport(current)),badRegistry=JSON.parse(badNested.entries['the-duel-players-v2']);
badRegistry.players[0].profile.credits='banana';badNested.entries['the-duel-players-v2']=JSON.stringify(badRegistry);
const badGhost=JSON.parse(createCareerExport(memoryStorage(Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL('07-records-and-ghosts.json',dir),'utf8')).storage).map(([key,value])=>[key,JSON.stringify(value)])))));
const ghosts=JSON.parse(badGhost.entries['the-duel-ghosts-v1']);ghosts.records[0].samples[0][0]='bad';badGhost.entries['the-duel-ghosts-v1']=JSON.stringify(ghosts);
const archiveFixture=JSON.parse(readFileSync(new URL('07-records-and-ghosts.json',dir),'utf8'));
const archiveSource=memoryStorage(Object.fromEntries(Object.entries(archiveFixture.storage).map(([key,value])=>[key,JSON.stringify(value)])));
const badCar=JSON.parse(createCareerExport(archiveSource)),badBoard=JSON.parse(badCar.entries['the-duel-leaderboard-v1']);
badBoard.entries[0].car='unknown-car';badCar.entries['the-duel-leaderboard-v1']=JSON.stringify(badBoard);
const badSampleTime=JSON.parse(createCareerExport(archiveSource)),badSamples=JSON.parse(badSampleTime.entries['the-duel-ghosts-v1']);
badSamples.records[0].samples[1][0]=0;badSampleTime.entries['the-duel-ghosts-v1']=JSON.stringify(badSamples);
for(const bad of ['bad json',JSON.stringify({...JSON.parse(file),version:9}),JSON.stringify({...JSON.parse(file),entries:{'the-duel-players-v2':'{}'}}),JSON.stringify(badCredits),JSON.stringify(badNested),JSON.stringify(badGhost),JSON.stringify(badCar),JSON.stringify(badSampleTime)]){
  await assert.rejects(importCareer(bad,{storage:current,backupStore:memoryBackups()}));
  assert.deepEqual(captureCareer(current),original,'invalid file left current save alone');
}
const reordered=JSON.parse(createCareerExport(memoryStorage({'the-duel-profile-v1':JSON.stringify(legacy.storage['the-duel-profile-v1']),'duel_graphics_quality':'high'})));
reordered.entries=Object.fromEntries(Object.entries(reordered.entries).reverse());
await importCareer(JSON.stringify(reordered),{storage:current,backupStore:memoryBackups()});
assert.deepEqual(captureCareer(current),reordered.entries,'reordered entry keys are valid');
current.removeItem('duel_graphics_quality');
current.removeItem('the-duel-profile-v1');
current.setItem('the-duel-players-v2',original['the-duel-players-v2']);
const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const preflight=main.indexOf('await backupBeforeMigration(undefined,backupStore)');
const budgetGate=main.indexOf('budgetStorage=await prepareCareerBudget(');
const virtualPreflight=main.indexOf('await backupBeforeMigration(budgetStorage.storage,backupStore)');
const appConstruction=main.indexOf('export const app = new App(');
assert.match(main, /backup:\(\)=>backupBeforeOriginBudget\(physical,backupStore\)/,
  'browser startup uses the same origin backup function as the budget check');
assert.ok(preflight>=0&&budgetGate>preflight&&virtualPreflight>budgetGate&&appConstruction>virtualPreflight,
  'browser entry backs up both raw and imported older careers before App can migrate');
await assert.rejects(importCareer(file,{storage:current,backupStore:{save:async()=>{throw new Error('IDB failed');}}}),/IDB failed/);
assert.deepEqual(captureCareer(current),original,'failed backup blocked import');
current.failOnce();
await assert.rejects(importCareer(file,{storage:current,backupStore:memoryBackups()}),/previous career was restored/);
assert.deepEqual(captureCareer(current),original,'quota failure rolled back');
await assert.rejects(backupCareer(current,{save:async()=>{},load:async()=>null}),/could not be verified/);
assert.deepEqual(captureCareer(current),original,'unverified backup did not change the save');
console.log('career backup: eight historical fixtures, migration gate, validation, recovery, and quota rollback passed');


// ARS-01: an older registry could already preserve these future weapon ids.
// Recognizing them now adds their missing level; back up the raw bytes first.
let arsenalBackupChecks = 0;
const arsenalEq = (actual, expected, message) => {
  arsenalBackupChecks++; assert.deepEqual(actual, expected, message);
};
const arsenalOk = (value, message) => {
  arsenalBackupChecks++; assert.ok(value, message);
};
function olderArsenalRegistry(id, level) {
  const registry = createPlayerRegistry({...createProfile(),
    raceSettings: {footCamera: 'first-person'}});
  registry.players[0].name = 'Old Arsenal';
  const profile = registry.players[0].profile;
  profile.futureProfileData = {kept: ['profile', 1]};
  profile.wasteland.futureCareerData = {kept: ['career', 2]};
  const weapons = profile.wasteland.weapons;
  weapons.unlocked.push('oil', id, 'future-cannon');
  weapons.levels.crossbow = 2;
  weapons.levels.oil = 1;
  weapons.levels['future-cannon'] = 2;
  if (level !== undefined) weapons.levels[id] = level;
  weapons.futureWeaponData = {curve: [1, 2]};
  const second = createPlayerRegistry({...createProfile(),
    raceSettings: {footCamera: 'overhead'}}).players[0].profile;
  registry.players.push({id: 'second-player', name: 'Second', profile: second});
  return registry;
}
function olderArsenalStorage(registry) {
  return memoryStorage({[PLAYERS_KEY]: JSON.stringify(registry, null, 2),
    duel_future_save_v3: '{ "untouched": true }'});
}
for (const id of ['harpoon', 'caltrops']) {
  test('ARS-01 backup: ' + id + ' level addition requires migration', () => {
    const source = olderArsenalStorage(olderArsenalRegistry(id));
    const before = captureCareer(source);
    const needs = needsCareerMigration(source);
    arsenalEq(captureCareer(source), before, id + ' migration inspection leaves every source byte unchanged');
    arsenalEq(needs, true, id + ' missing owned level requires backup before registry normalization');
  });
  test('ARS-01 control: actual ' + id + ' registry normalization adds only its missing level', () => {
    const registry = olderArsenalRegistry(id), before = structuredClone(registry);
    const source = olderArsenalStorage(registry), raw = captureCareer(source);
    const loaded = loadPlayers(source);
    arsenalEq(captureCareer(source), raw, id + ' loading alone does not write raw storage');
    arsenalEq(registry, before, id + ' loading leaves the fixture object untouched');
    arsenalEq(loaded.players[0].profile.wasteland.weapons,
      {...before.players[0].profile.wasteland.weapons,
        levels: {...before.players[0].profile.wasteland.weapons.levels, [id]: 0}},
      id + ' actual load keeps ownership, valid levels and unknown weapon fields');
    arsenalEq(loaded.players[1], before.players[1], id + ' another named player is unchanged');
    const directSource = olderArsenalStorage(registry);
    arsenalEq(savePlayers(JSON.parse(directSource.getItem(PLAYERS_KEY)), directSource), true,
      id + ' actual direct raw-registry save normalizes successfully');
    const expected = structuredClone(before);
    expected.players[0].profile.wasteland.weapons.levels[id] = 0;
    arsenalEq(JSON.parse(directSource.getItem(PLAYERS_KEY)), expected,
      id + ' actual direct save preserves both careers, valid levels and unknown fields');
    arsenalEq(registry, before, id + ' direct raw save leaves the fixture object untouched');
  });
  for (const path of ['load then save', 'direct raw save']) {
    test('ARS-01 backup: ' + id + ' exact bytes precede ' + path, async () => {
      const registry = olderArsenalRegistry(id), source = olderArsenalStorage(registry);
      const before = captureCareer(source), store = memoryBackups();
      const backup = await backupBeforeMigration(source, store);
      arsenalEq(captureCareer(source), before, id + ' backup preflight cannot normalize or write the source');
      arsenalOk(backup, id + ' verified migration backup exists before ' + path);
      arsenalEq(backup.reason, 'migration', id + ' backup records the migration reason');
      arsenalEq(store.records.size, 1, id + ' preflight writes one verified recovery record');
      arsenalEq((await store.load(backup.id)).entries, before,
        id + ' verified recovery keeps exact pre-migration bytes including formatting and future keys');
      const toSave = path === 'load then save' ? loadPlayers(source)
        : JSON.parse(source.getItem(PLAYERS_KEY));
      arsenalEq(captureCareer(source), before, id + ' source stays unchanged until the actual save');
      arsenalEq(savePlayers(toSave, source), true, id + ' real registry normalization can now save');
      const saved = JSON.parse(source.getItem(PLAYERS_KEY));
      const expected = structuredClone(registry);
      expected.players[0].profile.wasteland.weapons.levels[id] = 0;
      arsenalEq(saved, expected, id + ' save adds only the missing level and preserves both named careers and unknown fields');
      arsenalEq((await store.load(backup.id)).entries, before, id + ' original backup survives the normalized write');
      arsenalEq(source.getItem('duel_future_save_v3'), before.duel_future_save_v3,
        id + ' registry save does not touch another future career key');
      arsenalEq(needsCareerMigration(source), false, id + ' completed normalization needs no second migration');
      arsenalEq(await backupBeforeMigration(source, store), null, id + ' repeated preflight adds no duplicate backup');
      arsenalEq(store.records.size, 1, id + ' repeated preflight leaves one recovery record');
    });
  }
  for (const failure of ['unavailable', 'unverified']) {
    test('ARS-01 backup: ' + id + ' ' + failure + ' recovery blocks migration', async () => {
      const source = olderArsenalStorage(olderArsenalRegistry(id)), before = captureCareer(source);
      const store = failure === 'unavailable'
        ? {save: async () => {throw new Error('backup unavailable');}}
        : {save: async () => {}, load: async () => null};
      arsenalBackupChecks++;
      await assert.rejects(backupBeforeMigration(source, store),
        failure === 'unavailable' ? /backup unavailable/ : /could not be verified/,
        id + ' missing owned level cannot bypass ' + failure + ' backup');
      arsenalEq(captureCareer(source), before, id + ' failed backup leaves every source byte unchanged');
    });
  }
  test('ARS-01 control: canonical owned ' + id + ' level requires no migration', async () => {
    const registry = olderArsenalRegistry(id, 2), source = olderArsenalStorage(registry);
    const before = captureCareer(source), store = memoryBackups();
    arsenalEq(needsCareerMigration(source), false, id + ' valid owned level is already canonical');
    arsenalEq(await backupBeforeMigration(source, store), null, id + ' unchanged arsenal needs no backup');
    arsenalEq(store.records.size, 0, id + ' no backup record is written for unchanged data');
    arsenalEq(captureCareer(source), before, id + ' canonical preflight leaves every byte unchanged');
    arsenalEq(loadPlayers(source).players[0].profile.wasteland.weapons.levels[id], 2,
      id + ' loading preserves the valid earned level');
  });
}
after(() => console.log('ARS-01 career backup: ' + arsenalBackupChecks + ' acceptance checks reached.'));

// HOME-GROUND-9B: a genuine step 10 record keeps bracing, cargo and every older field.
{
  const home = {...newHome('Step ten', 1000), version: 15, eggs: 31, darkEggs: 8, timber: 17,
    timberRuns: {done: 2, lost: 1, turned: 3}, scrap: 91, bracedPanels: 2};
  delete home.apprentice; delete home.timberTrips;
  const profile = {...createProfile(), story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(source), backups = memoryBackups();
  assert.equal(needsCareerMigration(source), true, 'step 10 requires a backup before adding the apprentice fields');
  await assert.rejects(backupBeforeMigration(source, {save: async () => { throw Error('backup unavailable'); }}), /backup unavailable/);
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, 'failed and unverified backups leave every step 10 byte unchanged');
  const backup = await backupBeforeMigration(source, backups);
  assert.deepEqual((await backups.load(backup.id)).entries, before, 'the verified backup keeps the step 10 bytes');
  assert.deepEqual(loadPlayers(source).players[0].profile.story.open.home, home, 'loading leaves step 10 unchanged');
  const upgraded = upgradeHome(home);
  for (const [key, value] of Object.entries(home)) if (key !== 'version') assert.deepEqual(upgraded[key], value, 'apprentice migration preserves ' + key);
  assert.deepEqual([upgraded.apprentice, upgraded.timberTrips], [null, 0]);
  assert.deepEqual(captureCareer(source), before, 'the enabled upgrade never mutates its source bytes');
}

// HOME-GROUND-7B: the step 7 bytes are verified before any order fields are added.
{
  const home = {...newHome('Step seven', 1000), version: 11, eggs: 31, scrap: 91};
  delete home.orders; delete home.filled; delete home.darkEggs;
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}, story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(source), backups = memoryBackups();
  assert.equal(needsCareerMigration(source), true);
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, 'unverified step 7 backup keeps the original bytes');
  const backup = await backupBeforeMigration(source, backups);
  assert.deepEqual((await backups.load(backup.id)).entries, before, 'step 7 backup is byte for byte');
  assert.deepEqual(loadPlayers(source).players[0].profile.story.open.home, home, 'loading step 7 does not add order fields');
  const upgraded = upgradeHome(home);
  for (const [key, value] of Object.entries(home)) if (key !== 'version') assert.deepEqual(upgraded[key], value);
  assert.deepEqual(upgraded.orders, []);
  assert.deepEqual(upgraded.filled, [null, null, null]);
  assert.equal(upgraded.darkEggs, 0);
}

// HOME-GROUND-8: the verified step 7B backup keeps orders, stores, cargo and every older field.
{
  const home = {...newHome('Step seven B', 1000), version: 12, eggs: 31, darkEggs: 8, scrap: 91,
    orders: [{from: 'moss', wants: 'eggs', count: 4, pays: 6, word: false},
      {from: 'dot', wants: 'scrap', count: 3, pays: 5, word: true},
      {from: 'finch', wants: 'carrots', count: 2, pays: 4, word: false}], filled: [1000, null, null]};
  delete home.rats; delete home.raidsOut;
  const profile = {...createProfile(), raceSettings: {footCamera: 'first-person'}, story: {version: 1, open: {home}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'home', players: [{id: 'home', name: 'Home', profile}]})});
  const before = captureCareer(source), backups = memoryBackups();
  assert.equal(needsCareerMigration(source), true);
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), before, 'an unverified step 7B backup cannot change its bytes');
  const backup = await backupBeforeMigration(source, backups);
  assert.deepEqual((await backups.load(backup.id)).entries, before);
  assert.deepEqual(loadPlayers(source).players[0].profile.story.open.home, home);
  const upgraded = upgradeHome(home);
  for (const [key, value] of Object.entries(home)) if (key !== 'version') assert.deepEqual(upgraded[key], value);
  assert.deepEqual(upgraded.raidsOut, {done: 0, quiet: 0, lastLoud: null});
  assert.deepEqual(upgraded.rats, {raids: 0, eggs: 0, darkEggs: 0});
}

// Every old Ratchet version requires a byte-for-byte backup before entry.
const {migrateTown, newTownTrade} = await import('../src/world/open/wall-town-trade-record.js');
for (let version = 1; version < WALL_TOWN_SAVE_VERSION; version++) {
  const town = {...newTownRecord(), version, lamps: 2, visits: 3, lastSitting: 4,
    lastVisitSitting: 4, trades: 7};
  if (version < 4) delete town.asks;
  if (version < 3) delete town.kept;
  if (version < 2) delete town.trade;
  else town.trade = {...newTownTrade(), basket: {scrap: 29, eggs: 3}};
  const profile = {...createProfile(), raceSettings: {footCamera: 'overhead'}, story: {version: 1, open: {wallTown: town}}};
  const source = memoryStorage({[PLAYERS_KEY]: JSON.stringify({version: 2, activePlayerId: 'town',
    players: [{id: 'town', name: 'Fixture town', profile}]})});
  const bytes = captureCareer(source), store = memoryBackups();
  assert.equal(needsCareerMigration(source), true);
  await assert.rejects(backupBeforeMigration(source, {save: async () => {}, load: async () => null}), /could not be verified/);
  assert.deepEqual(captureCareer(source), bytes);
  const backup = await backupBeforeMigration(source, store);
  assert.deepEqual((await store.load(backup.id)).entries, bytes);
  assert.deepEqual(captureCareer(source), bytes, 'backup does not visit or migrate Ratchet');
  profile.story.open.wallTown = migrateTown(town);
  source.setItem(PLAYERS_KEY, JSON.stringify({version: 2, activePlayerId: 'town', players: [{id: 'town', name: 'Fixture town', profile}]}));
  assert.equal(needsCareerMigration(source), false, 'current town needs no repeat migration backup');
}
