import assert from 'node:assert/strict';
import {peoplePart} from '../src/world/open/parts/people.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {CAST, CAST_BODIES, CAST_STAND_INS, allowsCastBody, bodyIdFor} from '../src/world/cast.js';
import {CREW, VESPER} from '../src/crew.js';
import {OUTPOSTS_WORLD} from '../src/world/neighbours/content/outposts-world.js';
import {PERSONS} from '../src/world/open/register.js';
import {DRY_PUMP_CAST, LIGHTS_CAST, PEOPLE, TOLL_CAST} from '../src/world/open/content/people.js';
import {MARKET_FIGURES} from '../src/world/open/content/market-day-places.js';
import {SAWPIT_PEOPLE} from '../src/world/open/content/home-timber.js';
import {RAIDOUT_FRIENDS} from '../src/world/open/content/home-raidout.js';
import {WALL_TOWN_PEOPLE} from '../src/world/open/content/wall-town-people.js';
import {townNamed} from '../src/world/open/wall-town-notice-rule.js';
import {flagPeople, FLAG_ID} from '../src/world/open/content/somebody-elses-flag-places.js';
import {runawayPeople} from '../src/world/open/content/runaway-places.js';
import {createJobSolidGrid, createSolidGrid} from '../src/world/scablands-solids.js';
import {scablandsActorHeightAt, scablandsGroundEdit, scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {createGroundEdit} from '../src/world/ground-edit.js';
import {armedRetreat} from '../src/world/open/town-armed-rule.js';
import {sweepObstacle} from '../src/collision.js';
import {advanceStoryPeople, attendTo, createStoryPeople, setStoryPersonAction, walkerGroupAt} from '../src/world/jobs/story-people.js';

import {applyPeopleInjuries, harmPersonId, PEOPLE_HARM_RULE, personCondition, readablePeopleHarm} from '../src/world/jobs/people-harm.js';
import {bumpStoryPerson} from '../src/world/jobs/people-car-bump.js';
import {reportPeopleBrand} from '../src/world/jobs/people-harm-runtime.js';
import {createFootFight, FOOT_FIGHT_RULE, stepFootFight} from '../src/world/jobs/foot-fight-rule.js';
import {careSite, isAuthoredAppointment, stepPeopleCare} from '../src/world/jobs/people-harm-care.js';
import {enterNight1, createNight1, night1Job} from '../src/world/jobs/night-1.js';
import {night2Job} from '../src/world/jobs/night-2.js';
import {NIGHT_2_SITES, night2Cast} from '../src/world/jobs/night-2-sites.js';
import {createJob} from '../src/world/jobs/job-engine.js';
import {night5Job} from '../src/world/jobs/night-5.js';
import {newWorld} from '../src/world/open/open-record.js';
import {SACK_BLANKET} from '../src/world/sack-blanket.js';

{
  const cast = [{id: 'tin-cook'}, {id: 'tin-porter'}, {id: 'auntie-solder'}];
  const [cook, porter, auntie] = cast;
  const hit = (person, count, cause = 'blast') => Array.from({length: count}, (_, at) => ({
    personId: person.id, cause, item: cause === 'blow' ? 'bop-gun' : 'rpg',
    damage: cause === 'blow' ? FOOT_FIGHT_RULE.bop.damage : PEOPLE_HARM_RULE.rpgDamage,
    position: {x: 1, y: 0, z: 2}, at,
  }));
  const firstBlow = applyPeopleInjuries(null, cast, hit(cook, 1, 'blow'), 2);
  assert.equal(firstBlow.harm.people[cook.id].health, 86);
  assert.equal(firstBlow.events.length, 1, 'One Bop signal applies one blow.');
  assert.equal(personCondition(firstBlow.harm, cook, 3).health, 100);
  assert.equal(personCondition(firstBlow.harm, cook, 3).bandaged, true);
  assert.equal(personCondition(firstBlow.harm, cook, 4).bandaged, false);
  const wounded = applyPeopleInjuries(null, cast, [...hit(cook, 2), ...hit(auntie, 2)], 2);
  assert.equal(personCondition(wounded.harm, cook, 2).health, 20);
  assert.equal(personCondition(wounded.harm, auntie, 2).health, 40);
  for (const person of [cook,auntie]) {
    const bump={personId:person.id,cause:'bump',item:'car',damage:35,at:0,position:{x:0,y:0,z:0}};
    const bumps=applyPeopleInjuries(wounded.harm,cast,[bump,bump,bump],2);
    assert.equal(personCondition(bumps.harm,person,2).health,1,'car bumps leave a wounded person alive');
    assert(!bumps.events.some(e=>e.type==='personKilled' || e.type==='peopleHarmMissionFailed'));
    const low={...bumps.harm, people:{...bumps.harm.people,[person.id]:{...bumps.harm.people[person.id],health:.5}}};
    assert(readablePeopleHarm(low));
    assert.deepEqual(applyPeopleInjuries(low,cast,[bump],2),{harm:low,exile:null,events:[]},'a valid fractional-health save stays injured without any amends');
  }
  const killed = applyPeopleInjuries(wounded.harm, cast, hit(cook, 2), 2);
  assert.equal(killed.harm.killings, 1);
  assert.equal(killed.events.filter(event => event.type === 'peopleHarmWarning').length, 1);
  assert(personCondition(killed.harm, cook, 20).dead, 'Dawn never revives a resident.');
  const second = applyPeopleInjuries(killed.harm, cast, hit(porter, 3), 2);
  assert.deepEqual(second.events.filter(event => event.killings).map(event => event.type), ['peopleHarmExile']);
  assert.equal(second.harm.killings, 2);
  assert(readablePeopleHarm(second.harm));
  const failed = applyPeopleInjuries(wounded.harm, cast, hit(auntie, 2), 2);
  assert.deepEqual(failed.events.map(event => event.type), ['peopleHarmMissionFailed']);
  assert.equal(failed.harm, wounded.harm, 'A lethal main-character hit is never written as a corpse or a resident killing.');
  assert.equal(harmPersonId({id: 'rescued/finch', figure: 'finch'}), 'finch');
  const needsAppointment = {id: 'fathom', figure: 'walker-1'};
  assert.equal(personCondition(null, needsAppointment, 2).maxHealth, 120);
  const sounding = applyPeopleInjuries(null, [needsAppointment], hit(needsAppointment, 3), 2);
  assert.equal(sounding.events.at(-1).type, 'peopleHarmMissionFailed',
    'The sounding route keeps its required speaker through failure and restart.');
  assert.equal(sounding.harm.killings, 0);
  const captive = {id: 'pen/finch', figure: 'finch'};
  assert.equal(applyPeopleInjuries(null, [captive], hit(captive, 3), 2).events.at(-1).type, 'peopleHarmMissionFailed');
  const grower = {id: 'rescued/grower-5', figure: 'grower-2'};
  const captiveHealth = applyPeopleInjuries(null, [grower], hit(grower, 1), 2).harm;
  assert.equal(personCondition(captiveHealth, {id: 'grower-5'}, 2).health, 80);
  assert.equal(personCondition(captiveHealth, {id: 'grower-2'}, 2).health, 120);
  assert.equal(applyPeopleInjuries(captiveHealth, [grower], hit(grower, 2), 2).events.at(-1).type, 'peopleHarmMissionFailed');
  const guard = {id: 'pen/guard', figure: 'road-rat-lamp'};
  assert.equal(harmPersonId(guard), 'pen/guard');
  const afterGuard = applyPeopleInjuries(null, [guard, cook], [...hit(guard, 3), ...hit(cook, 3)], 2);
  assert.equal(afterGuard.harm.killings, 1);
  assert.deepEqual(afterGuard.events.filter(event => event.killings).map(event => event.type), ['peopleHarmWarning']);
  assert(!Object.hasOwn(afterGuard.harm.people, guard.id), 'The enemy jailer leaves no injury in the friendly ledger.');
  const tinker = {id: 'ratchet/prisoner/0', harmId: 'ratchet/prisoner/tinker', figure: 'walker-3'};
  const taken = applyPeopleInjuries(null, [tinker], hit(tinker, 1), 2).harm;
  const firstGrower = {...tinker, harmId: 'marigold', figure: 'marigold'};
  assert.equal(personCondition(taken, tinker, 2).health, 80, 'Ratchet keeps the required prisoner injured and present.');
  assert.equal(personCondition(taken, firstGrower, 2).health, 120, 'Changing the Ratchet cell occupant does not transfer a wound.');
  assert.equal(harmPersonId({id: 'nan-sprocket', figure: 'auntie-solder'}), 'nan-sprocket');
}

// Use the real hearth and the existing treated fires on both sides of Ratchet.
{
  const grid = {walking: createSolidGrid([]), near: () => []};
  const hearth = NIGHT_2_SITES.hearthApproach.position;
  const offset = (x, z) => {
    const at = {x: hearth.x + x, z: hearth.z + z};
    return {...at, y: scablandsActorHeightAt(at.x, at.z)};
  };
  const start = offset(4, 0), player = offset(6, 0);
  const [cook, auntie] = createStoryPeople([{id: 'tin-cook', position: start},
    {id: 'auntie-solder', position: offset(-6, 0)}]);
  const hurt = person => ({personId: person.id, position: person.position, cause: 'blow', item: 'bop-gun', damage: FOOT_FIGHT_RULE.bop.damage});
  const {harm} = applyPeopleInjuries(null, [cook, auntie], [hurt(cook)], 2);
  let cast = stepPeopleCare([cook, auntie], [], harm, 2, player, .1, {grid});
  assert(cast[0].position.x < start.x && cast[0].task === 'run', 'The resident initially runs away from the player.');
  for (let i = 0; i < 50; i++) cast = stepPeopleCare([cook, auntie], cast, harm, 2, player, .1, {grid});
  assert.equal(cast[0].task, 'sit');
  assert.equal(cast[0].tendedBy, 'auntie-solder');
  assert(cast[0].bandaged);
  assert(cast[1].position.x > auntie.position.x, 'Available Auntie Solder comes over to the resident.');
  assert.equal(careSite(auntie).tendedBy, 'dot');
  const woundedAuntie = {...auntie, position: offset(1, 0)};
  const auntieHarm = applyPeopleInjuries(null, [woundedAuntie], [hurt(woundedAuntie)], 2).harm;
  let atClinic = [woundedAuntie];
  for (let i = 0; i < 60; i++)
    atClinic = stepPeopleCare([woundedAuntie], atClinic, auntieHarm, 2, player, .1, {grid, callDot: true});
  assert.equal(atClinic[0].tendedBy, 'dot');
  assert(atClinic.some(person => person.id === 'dot' && person.position.z < hearth.z + 5),
    'Dot arrives and goes to the wounded Auntie Solder in free roam.');
  const morning = stepPeopleCare([cook, auntie], cast, harm, 3, player, .1, {grid});
  assert.equal(morning[0].health, morning[0].maxHealth);
  assert(morning[0].bandaged && !morning[0].injured);
  const town = {origin: {x: 100, z: 100}, floor: 0};
  assert.equal(careSite({id: 'sprat', position: {x: 72, z: 127}}, town).tendedBy, 'nan-sprocket');
  assert.equal(careSite({id: 'sprat', position: {x: 245, z: 90}}, town).tendedBy, 'ma-clutch');
}

// Audit every authored step and its placed main cast, including Dace's chase and caught poses.
{
  const verifyAppointments = (cast, step) => {
    const main = cast.filter(person => CAST[harmPersonId(person)]?.main);
    const hits = main.map(person => ({personId: person.id, position: person.position, damage: 40, item: 'rpg', cause: 'blast'}));
    const {harm} = applyPeopleInjuries(null, main, hits, 1);
    const after = stepPeopleCare(cast, cast, harm, 1, NIGHT_2_SITES.hearth.position, .1,
      {isAppointment: person => isAuthoredAppointment(person, step)});
    for (const before of main) {
      const actor = after.find(person => person.id === before.id);
      assert(actor?.bandaged, step.id + ' keeps ' + before.id + ' visibly bandaged');
      assert.equal(actor.position, before.position, step.id + ' keeps ' + before.id + ' at the appointment');
      assert.equal(actor.action, before.action, step.id + ' keeps ' + before.id + ' in the authored action');
      assert.equal(actor.path, before.path, step.id + ' keeps ' + before.id + ' on the authored path');
    }
  };
  const night1 = night1Job(1989);
  for (const [stepIndex, step] of night1.steps.entries()) {
    const job = createJob(night1);
    job.stepIndex = stepIndex;
    const world = {job, definition: night1, night1: createNight1(night1)};
    enterNight1(world);
    verifyAppointments(world.storyPeople, step);
  }
  const inferSet = {chase: 'chase', 'walk-to-gate': 'gate', 'walk-watch-post': 'scout', 'light-pump': 'pump'};
  for (const step of night2Job(1989, {washFight: true}).steps)
    verifyAppointments(createStoryPeople(night2Cast(step.set ?? inferSet[step.id], NIGHT_2_SITES.store.position)), step);
}

// A hot swing reaches one person only when the existing fight has not used that swing.
{
  const position = {x: 0, y: 0, z: 0};
  const fighter = {position, yaw: 0};
  const storyPeople = createStoryPeople([{id: 'tin-cook', position: {...position, z: 1}}]);
  const other = {id:'other',kind:'ash-searcher',position:{x:3,y:0,z:0}};
  const burning = stepFootFight(createFootFight([other]), {ashMen:[other],onFoot:true,fighter,
    brandSeconds:10,brandSwing:true,handFlamerHits:[other.id]}, {}, .1);
  assert.equal(burning.state.men.other.health,36);
  const flame = burning.events.find(event => event.type === 'footEnemyHit');
  assert.equal(flame.cause,'hand-flamer');
  for (const event of [{type: 'footEnemyHit'}, {type: 'retreatMissionFighter'}, flame,
    {type:'footEnemyDown',cause:'hand-flamer'}, null]) {
    const world = {peopleHarmOn: true, definition: {}, storyPeople};
    const emitted = [], duel = {state: {stageTimeSec: 4}, emit: signal => emitted.push(signal)};
    reportPeopleBrand(duel, world, fighter, event ? [event] : [], true);
    if (event && !event.cause) assert.equal(emitted.length, 0);
    else assert.deepEqual(emitted.map(signal => [signal.personInjured.personId, signal.personInjured.damage]),
      [['tin-cook', 20]]);
  }
}

// Approved stand-ins are exact pairs. Delete one when its named body lands.
const approvedBorrowers = {
  'auntie-solder-folk': 'agnes nan-sprocket',
  'clinker-folk': 'slack', // Old Smoke has his own body since PEOPLE-REBUILD-LATER-NIGHTS
  'dace-old': 'bram spanner',
  finch: 'tolly',
  'grower-1': 'tappet',
  hetty: 'miss-pell',
  'moss-town': 'nan-tallow',
  'road-rat-lamp': 'lug ratchet-lamp-guard ratchet-stores-guard', // WALL-PEOPLE-POSTS, Claude 8 December 2026
  'road-rat-lookout': 'chain dunk lug parrot',
  sump: 'gasket',
  'tin-child': 'slack sprat', // NIGHT-5-GATE, Claude 5 December 2026; Clinker's boy has his own body since PEOPLE-REBUILD-LATER-NIGHTS
  'tin-cook': 'ma-clutch wick',
  'walker-1-old': 'captain-imre fathom pim',
  'walker-2-old': 'magpie mr-pell sumps-rider the-tollkeeper', // LONG-HAUL-ESCORT-STAKES, Claude 8 December 2026
  'walker-3-old': 'bonnet-bill captain-imre gasket kedge mr-crisp mr-penny',
  'walker-4-old': 'captain-imre mrs-vane',
  'walker-6-old': 'gasket', // Miss Quill has her own body since PEOPLE-REBUILD-LATER-NIGHTS
  'walker-7-old': 'pim tally', // LONG-HAUL-ESCORT-STAKES, Claude 8 December 2026
  'walker-8-old': 'mr-penny old-tam',
  'wim-old': 'jinx', // Bo has his own body since PEOPLE-REBUILD-LATER-NIGHTS
};
const pairs = new Set();
for (const {id, body, where} of CAST_STAND_INS) {
  assert.ok(Object.hasOwn(CAST, id) && Object.hasOwn(CAST_BODIES, body), id + '/' + body);
  assert.ok(where.trim() && CAST[id].body !== body);
  assert.ok(approvedBorrowers[body]?.split(' ').includes(id), id + ' gains an unapproved stand-in ' + body);
  const pair = id + '/' + body;
  assert.ok(!pairs.has(pair), 'Duplicate stand-in ' + pair);
  pairs.add(pair);
}
const {HANGAR_CAST, DOG_CAST} = await import('../src/world/open/content/people.js');
const assigned = new Map();
for (const [id, person] of Object.entries(CAST)) {
  assert.equal(typeof person.main, 'boolean', id);
  const body = CAST_BODIES[person.body];
  // Two walkers share each rebuilt walker body and are told apart by the face and coat shade of their look.
  const identity = body ? JSON.stringify([body.source, body.node, body.look]) : person.body;
  assert.ok(!assigned.has(identity), id + ' owns the same body as ' + assigned.get(identity));
  assert.ok(!body?.donor, id + ' canonically owns a borrowed body');
  assigned.set(identity, id);
}
// Hesp is written for a later day and has no figure yet. OPEN-T-FINDS gave the Spokes theirs.
const writtenOnly = new Set(['hesp']);
for (const id of writtenOnly)
  assert.ok(!Object.hasOwn(CAST, id), id + ' has a figure now and must leave writtenOnly');
for (const id of [...PERSONS.filter(id => !id.startsWith('grower-') && !writtenOnly.has(id)), ...Object.keys(CREW), VESPER.id])
  assert.ok(Object.hasOwn(CAST, id), 'Missing named character ' + id);
for (const id of ['nell', 'odessa', 'wren', 'cinder', 'vesper', 'gasket', 'bern']) assert.equal(CAST[id].sex, 'female', id);

function assertListedAppearance(id, figure) {
  assert.ok(Object.hasOwn(CAST, id), 'Missing cast entry for ' + id);
  const body = bodyIdFor(id, figure);
  assert.ok(CAST_BODIES[body] && allowsCastBody(id, body), id + ' has an unlisted body: ' + body);
}
const flag = {open: {threads: {[FLAG_ID]: {cast: {camp: 'bus-ring'}}}}};
const runaway = haven => ({ledger: {marks: []}, open: {threads: {runaway: {end: 'sent-on', cast: {haven}}}}});
// Ratchet's people include the two guards listed by name; until WALL-PEOPLE-POSTS the game drew nobody in Ratchet
// while either guard was near.
for (const {id, figure} of [
  ...PEOPLE.filter(row => !row.id.startsWith('grower-')), ...DRY_PUMP_CAST, ...TOLL_CAST, ...LIGHTS_CAST,
  ...HANGAR_CAST, ...DOG_CAST, ...SAWPIT_PEOPLE, ...RAIDOUT_FRIENDS, ...WALL_TOWN_PEOPLE.filter(row => townNamed(row.id) || Object.hasOwn(CAST, row.id)),
  ...Object.entries(MARKET_FIGURES).map(([id, figure]) => ({id, figure})),
  ...flagPeople(flag).filter(row => ['miss-pell', 'gasket'].includes(row.id)),
  ...runawayPeople(runaway('bus-ring')), ...runawayPeople(runaway('deck-folk')),
]) assertListedAppearance(id, figure);

const outpostNames = {'Dot': 'dot', 'Miss Quill': 'miss-quill', 'Bo': 'bo', 'Old Tam': 'old-tam',
  'Captain Imre': 'captain-imre', 'Pim': 'pim'};
for (const outpost of OUTPOSTS_WORLD) for (const {who, figure} of outpost.people) {
  if (who === 'One of the Deck Folk' || who.startsWith('A ')) continue;
  assertListedAppearance(outpostNames[who], figure);
}

const flat = () => 0;
const cast = createStoryPeople(walkerGroupAt({x: 0, y: 0, z: 0}, 0, flat));
const [rell, dace, wim] = cast;
assert.equal(cast.length, 11);
assert.ok(new Set(cast.map(p => p.position.z)).size > 6);
assert.ok(rell.height > dace.height && dace.height > wim.height);
assert.ok(rell.radius > dace.radius && dace.radius > wim.radius);

const facing = {yaw: 0, headYaw: 0};
for (let i = 0; i < 60; i++) attendTo(rell, facing, {x: 0, z: -10}, 1 / 60);
assert.ok(Math.abs(facing.yaw - Math.PI) < .001, 'Even an about-turn finishes in one second');
for (let i = 0; i < 60; i++) attendTo(rell, facing, {x: 5, z: rell.position.z}, 1 / 60);
assert.ok(Math.abs(facing.yaw - Math.PI / 2) < .001, 'Speaker tracks the player after the player moves');
for (const action of ['sit', 'sleep', 'stand']) {
  setStoryPersonAction(wim, action);
  assert.equal(wim.action, action);
  const before = {...wim.position};
  advanceStoryPeople(cast, 1, flat);
  assert.deepEqual(wim.position, before);
}

{
  const x=5975, z=112, y=scablandsSurfaceHeightAt(x,z);
  const family=createStoryPeople([{id:'walker-1',cart:true,position:{x,y,z}},
    {id:'wim',action:'sit',seat:'handcart',position:{x,y:y+.2,z:z+2}}]);
  const [adult,child]=family, grid=createJobSolidGrid({near:()=>[]});
  const state={stageTimeSec:1,speedMph:12,arena:{worldJob:{peopleHarmOn:true,storyPeople:family,solidGrid:grid}}};
  grid.setStoryPeople(family);
  const wall=side=>({id:'side-'+side,kind:'wall',shape:'box',x:x+side*1.1,z,base:y,halfX:.1,halfZ:5,height:3});
  const contact=person=>bumpStoryPerson({state,emit:()=>{}},state,grid.storyPeople.find(p=>p.id===person.id),
    {x:person.position.x,y,z:person.position.z-4},{x:person.position.x,y,z:person.position.z+1},
    0,{halfWidth:1,halfLength:2,height:1.5},12);
  const cart={...adult.cart}, seat={...child.position};
  grid.setOpenSolids('side-walls',[wall(-1),wall(1)]);
  assert.equal(contact(adult),false,'a boxed-in person stays clear of both walls');
  assert.deepEqual(adult.position,{x,y,z});
  grid.setOpenSolids('side-walls',[wall(-1)]);
  assert(contact(adult)); assert(adult.position.x>x+1,'the free side is used');
  assert.deepEqual(adult.cart,cart); assert.deepEqual(child.position,seat,'the passenger stays with the parked cart');
  assert(contact(child)); assert.equal(child.action,'stand'); assert.equal(child.seat,undefined);
  assert.deepEqual(adult.cart,cart,'a bump cannot move a solid cart through a wall');
}

const finish = {x: 11, z: 8};
for (const action of ['walk', 'run', 'push-cart']) {
  setStoryPersonAction(dace, action, [{x: 2, z: 3}, finish]);
  assert.equal(dace.action, action);
  advanceStoryPeople(cast, 1 / 60, flat);
  assert.equal(dace.action, action);
  advanceStoryPeople(cast, 60, flat);
  assert.equal(dace.action, 'stand');
  assert.deepEqual(dace.position, {...finish, y: 0});
}
const grid = createJobSolidGrid({near: () => []});
grid.setPeople([{id: 'auntie', position: {x: 8, z: 2}}]);
grid.setStoryPeople(cast);
const obstacle = grid.near(0, 0, 0, 5).find(s => s.id === 'rell');
for (const body of [{halfWidth: 1, halfLength: 2, height: 1.5},
                    {halfWidth: .3, halfLength: .3, height: 1.8}]) {
  const hit = sweepObstacle({x: 0, y: 0, z: -8}, {x: 0, y: 0, z: 8}, obstacle, 0, body);
  assert.ok(hit && hit.t < .5, 'The car and foot sweeps meet Rell before their centre reaches her');
}
grid.setStoryPeople([]);
assert.deepEqual(grid.near(0, 0, 0, 5).map(s => s.id), ['auntie']);
console.log('Story people: group, turning, actions and solid sweeps passed.');

const THREE = await import('three');
const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js');
const {readFile} = await import('node:fs/promises');
const {createStoryPeopleView} = await import('../src/world/story-people-view.js');
async function loadRealAsset(path) {
  const bytes = await readFile(new URL('../public' + path, import.meta.url));
  const loader = new GLTFLoader();
  // Node does not decode embedded JPEGs. Exercise the real geometry and rig.
  loader.register(() => ({name:'TEST_TEXTURE', loadTexture:() => Promise.resolve(new THREE.Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}
// The real view refuses a new borrower even if the figure profile is valid.
const invalidView = createStoryPeopleView(() => assert.fail('An unlisted body reached the asset loader'));
invalidView.update({storyPeople: createStoryPeople([
  {id: 'dot', figure: 'wim', position: {x: 0, y: 0, z: 0}},
])}, {x: 0, z: 2}, 0);
await invalidView.group.userData.ready;
assert.match(invalidView.group.userData.loadError, /dot has an unlisted body: wim/);
invalidView.dispose();
assertListedAppearance('dot', 'dot');
assertListedAppearance('clinker', 'clinker');

const view = createStoryPeopleView(loadRealAsset);
const namedCast = createStoryPeople([...walkerGroupAt({x:0,y:0,z:0}, 0),
  ...['auntie-solder','cinder','clinker'].map((id, i) => ({id, position:{x: 3+i, y:0, z:0}}))]);
const job = {storyPeople: namedCast, storySpeaker:'rell'};
const observer = {x:0, z:6};
view.update(job, observer, 0);
await view.group.userData.ready;
assert.ifError(view.group.userData.loadError);
assert.equal(view.group.children.length, 14);
const rendered = t => { view.update(job, observer, t); view.group.updateMatrixWorld(true); };
const anchor = id => view.group.getObjectByName('story-bubble-' + id).getWorldPosition(new THREE.Vector3());
function countPlacedSpeakerAnchors() {
  let count = 0;
  const point = new THREE.Vector3();
  view.group.traverseVisible(node => {
    if (!node.name.startsWith('story-bubble-')) return;
    const id = node.name.slice('story-bubble-'.length);
    const person = namedCast.find(p => p.id === id);
    node.getWorldPosition(point);
    assert.ok(Math.hypot(point.x - person.position.x, point.z - person.position.z) <= person.radius,
      id + ' must be at its job position before the dialogue camera can see its head');
    count++;
  });
  return count;
}
// An asynchronous load can finish between the camera's lookup and the next scene update.
countPlacedSpeakerAnchors();
rendered(1 / 60);
assert.equal(countPlacedSpeakerAnchors(), namedCast.length);
for (let i = 2; i <= 60; i++) rendered(i / 60);
const standing = anchor('wim');
assert.ok(standing.y > 1.2 && standing.y < 1.4, 'Wim’s own bubble is above her standing head');
assert.ok(anchor('rell').y > anchor('dace').y && anchor('dace').y > standing.y);
const trail = anchor('rell');
observer.x = 3;
for (let i = 61; i <= 120; i++) rendered(i / 60);
assert.ok(trail.distanceTo(anchor('rell')) > .001, 'A speaking head moves on its rig');
setStoryPersonAction(namedCast[2], 'sleep');
for (let i = 121; i <= 240; i++) rendered(i / 60);
assert.ok(anchor('wim').y < standing.y - .19, 'Bubble follows Wim down to the fence');
for (const person of namedCast.slice(0,11)) {
  const group = view.group.getObjectByName('story-person-' + person.id);
  // A rebuilt body with a near and a far level (Wim and the walkers) keeps both and shows one at a time
  // (PEOPLE-REBUILD-NIGHT-2, FAR_LEVEL_METRES); every person is drawn once.
  const skins = [], levels = [];
  group.traverse(n => { if (n.isSkinnedMesh) levels.push(n); });
  group.traverseVisible(n => { if (n.isSkinnedMesh) skins.push(n); });
  assert.equal(skins.length, 1, 'one skinned draw for ' + person.id);
  if (person.id === 'wim') assert.equal(levels.length, 2, 'Wim keeps her near and far levels');
  assert.equal(skins[0].geometry.groups.length, 0);
  assert.ok(skins[0].skeleton.bones.length >= 17);
  const neutral=skins[0].skeleton.bones.findIndex(b=>b.name==='neutral_bone');
  if (neutral>=0) {
    const {skinIndex:joint,skinWeight:weight}=skins[0].geometry.attributes;
    for (let i=0;i<joint.count;i++) for (let slot=0;slot<4;slot++)
      assert.ok(joint.getComponent(i,slot)!==neutral || weight.getComponent(i,slot)<.001,
        person.id+' has a garment vertex left behind by the moving fighter rig');
  }
}
for (const id of ['auntie-solder','clinker']) {
  const actor = view.group.getObjectByName('story-person-' + id);
  const here = actor.getWorldPosition(new THREE.Vector3());
  let clothing = 0;
  actor.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const bounds = new THREE.Box3().setFromObject(node, true);
    assert.ok(bounds.min.x > here.x-.65 && bounds.max.x < here.x+.65,
      id + ' wears each bound garment at her or his position');
    clothing++;
  });
  assert.equal(clothing, 1, id + ' draws its own dressed body once');
}
const runner = namedCast[1];
setStoryPersonAction(runner, 'run', [{x:3, z:20}]);
let aloft = 0, landed = 0;
for (let i = 0; i < 20; i++) {
  runner.distance = runner.height * 1.42 * i / 20;
  rendered(4 + i / 60);
  const group = view.group.getObjectByName('story-person-dace');
  // A run has moments with both feet off the ground (PEOPLE-MOTION-STORY): the boot that carries the weight stands on
  // the ground, and between steps both are in the air. Until 8 December 2026 every running frame had a boot on the
  // ground, and this check asked for that. Now no boot ever goes into the ground, and the runner comes back down onto
  // a boot within every step (one step is 0.7 H here, 10 frames).
  const low = new THREE.Box3().setFromObject(group,true).min.y;
  assert.ok(low > -.015, 'No running boot goes into the ground');
  aloft = low < .015 ? 0 : aloft + 1;
  if (!aloft) landed++;
  assert.ok(aloft < 10, 'The runner comes back down onto a boot within every step');
}
assert.ok(landed >= 5, 'A running boot carries the weight on the ground in every step');
// Each rigid pair of handles fits the hands on its own carter, including
// the tallest and narrowest bodies. Check flesh on the actual exported rig.
for (const id of ['walker-1','walker-3','walker-6','walker-8']) {
  const person = namedCast.find(p=>p.id===id);
  setStoryPersonAction(person,'push-cart',[{x:0,z:20}]);
  for (let i=0;i<70;i++) rendered(5+i/60);
  const actor = view.group.getObjectByName('story-person-'+id);
  // The near body, whose hands the grips were fitted to; a rebuilt walker also carries a lighter far body.
  let skin = null;
  actor.traverse(node => { if (!skin && node.isSkinnedMesh && node.userData?.lod !== 'far' && !node.name.includes('-far')) skin = node; });
  const cart = view.group.getObjectByName('story-handcart-'+id);
  const {spread,height,back} = cart.userData.grip;
  const indices=skin.geometry.attributes.skinIndex, weights=skin.geometry.attributes.skinWeight;
  const palm = skin.skeleton.bones.map((b,i)=>/hand/.test(b.name)?i:-1).filter(i=>i>=0);
  const samples=[];
  for (let i=0;i<indices.count;i++) {
    if ([0,1,2,3].some(slot=>weights.getComponent(i,slot)>.35 && palm.includes(indices.getComponent(i,slot)))) samples.push(i);
  }
  const point = new THREE.Vector3(), closest = new THREE.Vector3();
  for (let phase=0;phase<12;phase++) {
    person.distance=person.height*.86*phase/12;
    rendered(7+phase/60);
    for (const hand of [-1,1]) {
      const grip=new THREE.Line3(new THREE.Vector3(hand*spread,height,back),new THREE.Vector3(hand*spread,height+.01,back-.11));
      let minimum=Infinity;
      for (const vertex of samples) {
        skin.getVertexPosition(vertex,point).applyMatrix4(skin.matrixWorld);
        cart.worldToLocal(point);
        minimum=Math.min(minimum,point.distanceTo(grip.closestPointToPoint(point,true,closest)));
      }
      assert.ok(minimum<.045,id+' keeps a hand on the iron grip throughout its stride');
    }
  }
}
if (process.argv.includes('--measure')) {
  const twelve = createStoryPeople([...walkerGroupAt({x:0,y:0,z:0},0),
    {id:'auntie-solder',position:{x:3,y:0,z:-1}}]);
  const timingJob = {storyPeople:twelve,storySpeaker:'rell'};
  view.update(timingJob,{x:0,z:20.4},0);
  await view.group.userData.ready;
  assert.ifError(view.group.userData.loadError);
  const samples = [];
  const viewer = {x:0,z:20.4};
  for (let i = 0; i < 700; i++) {
    const start = performance.now();
    view.update(timingJob,viewer,i/60);
    view.group.updateMatrixWorld(true);
    if (i>=100) samples.push(performance.now()-start);
  }
  samples.sort((a,b)=>a-b);
  console.log('Cloud CPU only, twelve visible people with four carts at 20 m, warmed 600-frame pose and scene transforms: '+
    'median '+samples[300].toFixed(3)+' ms, p95 '+samples[569].toFixed(3)+' ms (drawing and GPU time excluded).');
}
view.update({}, observer, 5);
assert.equal(view.group.children.length, 0);
assert.equal(view.group.getObjectByName('story-bubble-wim'), undefined);
view.dispose();
console.log('Story people: every actual figure loads, and the photographed Walkers use one draw and a moving crown each.');

const {Duel} = await import('../src/game.js');
const {placeActor} = await import('../src/arena/arena-event.js');
const {createFighter, stepFighter} = await import('../src/onfoot.js');
const {roadPointFrom, ROAD_NET} = await import('../src/world/scablands-road.js');
const {LAND} = await import('../src/world/scablands-names.js');
const site = roadPointFrom(ROAD_NET.road('east-road'),LAND.yard.x,LAND.yard.z,500);
const stop = {x:site.x,y:scablandsSurfaceHeightAt(site.x,site.z),z:site.z};
const duel = new Duel({seed:19,featureFlags:{'hidden-road':true,'scablands-runs':true}});
duel.state.wastelandGateDiscovered = true;
const demo = {id:'test-stop-at-the-gate', storyPeople:[{id:'rell',position:stop}],
  steps:[{kind:'reach',place:{id:'end',position:{...stop,z:stop.z+500}}}]};
assert.equal(duel.startArenaEvent({venueId:'scablands',mode:'world-job',car:'falcone_f42',opponents:[],seed:19,job:demo}), true);
const near = (offset) => duel.course.nearest(stop.x,stop.z+offset);
const before = near(-10), beyond = near(10);
placeActor(duel,duel.state,{...beyond,headingError:-duel.course.at(beyond.s).heading},25);
duel.state.prevS = before.s;
duel.state.prevLateral = before.lateral;
duel._staticContacts(duel.state,true);
const stopped = duel.course.worldAt(duel.state.s,duel.state.lateral);
assert.ok(stopped.z < stop.z - 1 && stopped.z > stop.z - 5, 'Actual player car stopped short of Rell');
const walker = createFighter(duel.course,duel.state,{...near(-2),yaw:0});
for (let i=0;i<160;i++) stepFighter(duel.course,duel.state,walker,{forward:true},1/120);
assert.ok(walker.z < stop.z -.35 && walker.z > stop.z - 1.4, 'Actual player walker stopped at the figure');
assert.deepEqual(duel.state.arena.worldJob.storyPeople[0].position,stop);
console.log('Story people: with people harm off, the game car and a fighter on foot both stop short in the real world job.');

const tinTasks = {
  odessa:['weld','inspect','carry'], moss:['scrub','carry-bucket','sit'],
  'tin-cook':['cook','haul-sack','sit','sleep'], 'tin-porter':['cook','haul-sack','sit','sleep'],
  'tin-child':['cook','haul-sack','sit','sleep'],
};
const {STORY_FIGURES} = await import('../src/world/jobs/story-people.js');
const townView = createStoryPeopleView(loadRealAsset);
const residents = createStoryPeople(Object.keys(tinTasks).map((id,x) => ({id,position:{x,y:0,z:0}})));
// Tin Town's residents work in the open world. Moss works there on his rebuilt body, with the tools the people view
// builds for it (PEOPLE-REBUILD-NIGHT-2).
const townJob = {storyPeople:residents, open:{}};
const bodyNames = {odessa:'odessa-near', moss:'skin-moss-b'};
townView.update(townJob, observer, 0);
await townView.group.userData.ready;
assert.ifError(townView.group.userData.loadError);
let clock = 0;
for (const person of residents) {
  const {height,pace} = STORY_FIGURES[person.id];
  assert.ok(height >= 1 && height <= 2 && pace >= .8 && pace <= 1.7);
  const actor = townView.group.getObjectByName('story-person-'+person.id);
  const bodyName = bodyNames[person.id] ?? 'skin-'+person.id;
  assert.ok(actor.getObjectByName(bodyName)?.isSkinnedMesh, person.id+' works in her own bound costume');
  const arm = actor.getObjectByName('upper_armR') ?? actor.getObjectByName('upper_arm.R');
  const rotations = new Set();
  for (const task of ['stand', ...tinTasks[person.id]]) {
    setStoryPersonAction(person,task);
    townView.update(townJob,observer,++clock);
    if (task === 'sleep') {
      for (let frame = 0; frame < 45; frame++) townView.update(townJob,observer,clock += 1/60);
      actor.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(actor.getObjectByName(bodyName), true);
      const extent = bounds.getSize(new THREE.Vector3());
      assert.ok(Math.max(extent.x,extent.z) > extent.y*1.5, person.id+' rests on one side');
      assert.ok(Math.abs(bounds.min.y) < .04, person.id+' rests on the ground, lowest vertex '+bounds.min.y);
    }
    rotations.add(arm.quaternion.toArray().map(n=>n.toFixed(3)).join());
    if (!['stand','inspect','sit','sleep'].includes(task)) {
      const props = [];
      actor.traverseVisible(node => { if (node.name.startsWith(person.id+'_'+task+'_')) props.push(node); });
      assert.ok(props.length, person.id+' holds the tool for '+task);
    }
  }
  assert.equal(rotations.size, tinTasks[person.id].length+1, person.id+' has distinct working poses');
}
{
  // Moss's tools on his rebuilt body: the deck brush's shaft runs through his right palm and its head lies on the
  // floor, the pail hangs clear of his long coat, and with either shown he stays within 8,000 triangles.
  const moss = residents.find(person => person.id === 'moss');
  const actor = townView.group.getObjectByName('story-person-moss');
  const skin = actor.getObjectByName('skin-moss-b');
  const local = (node, point = new THREE.Vector3()) => actor.worldToLocal(node.localToWorld(point));
  const palm = () => {
    const {position, skinIndex, skinWeight} = skin.geometry.attributes, sum = new THREE.Vector3(), p = new THREE.Vector3();
    const hand = skin.skeleton.bones.findIndex(bone => bone.name === 'handR');
    let count = 0;
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== hand || skinWeight.getX(i) < .8) continue;
      sum.add(actor.worldToLocal(skin.getVertexPosition(i, p).applyMatrix4(skin.matrixWorld))); count++;
    }
    return sum.divideScalar(count);
  };
  const shown = () => { let n = 0; actor.traverseVisible(mesh => { if (mesh.isMesh)
    n += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3; }); return n; };
  setStoryPersonAction(moss, 'scrub');
  for (let frame = 0; frame < 40; frame++) townView.update(townJob, observer, clock += 1/60);
  actor.updateMatrixWorld(true);
  const shaft = actor.getObjectByName('moss_scrub_shaft');
  const line = new THREE.Line3(local(shaft), local(shaft, new THREE.Vector3(0, 1.45, 0)));
  const grip = palm();
  assert.ok(grip.distanceTo(line.closestPointToPoint(grip, true, new THREE.Vector3())) < .03,
    'Moss’s brush shaft runs through his right palm');
  const head = new THREE.Box3().setFromObject(actor.getObjectByName('moss_scrub_head'), true);
  assert.ok(Math.abs(head.min.y - actor.getWorldPosition(new THREE.Vector3()).y) < .02, 'his brush’s head lies on the floor');
  assert.ok(shown() <= 8000, 'Moss with his brush stays within 8,000 triangles');
  setStoryPersonAction(moss, 'carry-bucket');
  for (let frame = 0; frame < 40; frame++) townView.update(townJob, observer, clock += 1/60);
  actor.updateMatrixWorld(true);
  const tin = actor.getObjectByName('moss_carry-bucket_tin'), points = tin.geometry.attributes.position;
  let inner = Infinity, low = Infinity, high = -Infinity;
  for (let i = 0; i < points.count; i++) {
    const p = local(tin, new THREE.Vector3().fromBufferAttribute(points, i));
    inner = Math.min(inner, p.x); low = Math.min(low, p.y); high = Math.max(high, p.y);
  }
  const {skinIndex, skinWeight, position} = skin.geometry.attributes, p = new THREE.Vector3();
  let coat = -Infinity;
  for (let i = 0; i < position.count; i++) {
    let slot = 0;
    for (let n = 1; n < 4; n++) if (skinWeight.getComponent(i, n) > skinWeight.getComponent(i, slot)) slot = n;
    if (/arm|hand/i.test(skin.skeleton.bones[skinIndex.getComponent(i, slot)].name)) continue;
    actor.worldToLocal(skin.getVertexPosition(i, p).applyMatrix4(skin.matrixWorld));
    if (p.y > low && p.y < high && p.x > 0) coat = Math.max(coat, p.x);
  }
  assert.ok(inner > coat, 'his pail hangs clear of his coat: its inner side at ' + inner.toFixed(3) + ' m, his coat at ' + coat.toFixed(3) + ' m');
  assert.ok(shown() <= 8000, 'Moss with his pail stays within 8,000 triangles');
}
townView.dispose();
// The shared Walker rig (Wim), the shed workers, and the separately drawn site
// casts all sleep in the open land. Check both legs; one grounded toe can hide a raised boot.
const {TOWN_PEOPLE} = await import('../src/world/open/content/people-town.js');
const {FORGE_PEOPLE} = await import('../src/world/open/content/people-forge.js');
const {SITES_PEOPLE} = await import('../src/world/open/content/people-sites.js');
const darkPosts = [...TOWN_PEOPLE, ...FORGE_PEOPLE, ...SITES_PEOPLE]
  .filter(({routine:{dark}}) => (dark.task ?? dark.action) === 'sleep');
const sleeperIds = [...darkPosts.map(p => p.figure), 'tin-cook','tin-porter','tin-child'];
const sleepers = createStoryPeople(sleeperIds.map((id,i) => ({
  id, action:'sleep', yaw:i*.37, position:{x:i*1.7,y:2,z:0},
})));
const restView = createStoryPeopleView(loadRealAsset);
const night = {open:{}, storyPeople:sleepers};
restView.update(night, observer, 0);
await restView.group.userData.ready;
assert.ifError(restView.group.userData.loadError);
for (let i=1;i<=90;i++) restView.update(night,observer,i/60);
for (const person of sleepers) {
  const actor = restView.group.getObjectByName('story-person-'+person.id);
  const skin = actor.getObjectByProperty('isSkinnedMesh',true);
  actor.updateMatrixWorld(true);
  const joint = name => skin.skeleton.bones.find(b => b.name === name).getWorldPosition(new THREE.Vector3());
  const lowest = new THREE.Box3().setFromObject(skin,true).min.y;
  assert.ok(Math.abs(lowest-person.position.y) < .035, person.id+' rests at the assigned ground height');
  for (const side of ['L','R']) {
    const hip = joint('thigh'+side), knee = joint('shin'+side), ankle = joint('foot'+side);
    assert.ok(hip.clone().sub(knee).angleTo(ankle.clone().sub(knee)) < Math.PI/2,
      person.id+' folds knee '+side);
    assert.ok(knee.clone().sub(hip).angleTo(joint('chest').sub(hip)) < Math.PI*.56,
      person.id+' draws thigh '+side+' up toward the torso');
    assert.ok(ankle.y-lowest < person.height*.22 && joint('hand'+side).y-lowest < person.height*.25,
      person.id+' keeps wrist and ankle '+side+' below the upper shoulder');
  }
  setStoryPersonAction(person,'stand');
}
for (let i=91;i<=180;i++) restView.update(night,observer,i/60);
for (const person of sleepers) {
  const head = restView.group.getObjectByName('story-bubble-'+person.id).getWorldPosition(new THREE.Vector3());
  assert.ok(head.y-person.position.y > .9*person.height &&
    Math.hypot(head.x-person.position.x,head.z-person.position.z) < person.radius,
    person.id+' stands back up on the same spot');
}
restView.dispose();
console.log('Story people: both knees tuck, extremities stay low and every open sleeper wakes at its post.');

// OPEN-FIGURES-2. Load through the same shared view and exercise the actual skinned hands.
const {createFeatureFlags} = await import('../src/feature-flags.js');
assert.equal(createFeatureFlags({qa:false, storage:null, search:'?flags=story-choices'}).enabled('story-choices'), false);
const openIds = ['marigold','finch','grower-1','grower-2','grower-3','hetty','bern','sump','road-rat-lamp','road-rat-lookout'];
const openCast = createStoryPeople(openIds.map((id, i) => ({id, position:{x:i*1.35, y:0, z:0}})));
const assetRequests = [];
const workers = createStoryPeopleView(path => { assetRequests.push(path); return loadRealAsset(path); });
const openJob = {storyPeople:openCast}, eye = {x:5, z:20};
let workClock = 0;
function drawWork(dt = 1/60) {
  workers.update(openJob, eye, workClock += dt);
  workers.group.updateMatrixWorld(true);
}
drawWork();
await workers.group.userData.ready;
assert.ifError(workers.group.userData.loadError);
drawWork();
assert.deepEqual(assetRequests, ['/assets/models/wasteland/scablands/open-figures-2.glb']);
const actorFor = person => workers.group.getObjectByName('story-person-'+person.id);
const skinFor = person => actorFor(person).getObjectByName('skin-'+person.id);
function palmAt(person, side) {
  const skin = skinFor(person), {position,skinIndex,skinWeight} = skin.geometry.attributes;
  const centre = new THREE.Vector3(), vertex = new THREE.Vector3();
  let count = 0;
  for (let i=0; i<position.count; i++) {
    if (skin.skeleton.bones[skinIndex.getX(i)].name !== 'hand'+side || skinWeight.getX(i) < .8) continue;
    centre.add(skin.getVertexPosition(i,vertex).applyMatrix4(skin.matrixWorld));
    count++;
  }
  assert.ok(count > 0, person.id+' has weighted palm vertices');
  return centre.divideScalar(count);
}
function visibleTools(name) {
  const found = [];
  workers.group.traverseVisible(node => { if (node.name === 'implement-'+name) found.push(node); });
  return found;
}
const toPath = person => [{x:person.position.x, z:person.position.z+3}];
for (const person of openCast) {
  const skin = skinFor(person);
  assert.ok(skin.isSkinnedMesh && skin.skeleton.bones.length >= 17 && skin.material.map, person.id+' is a dressed rig');
  const bounds = new THREE.Box3().setFromObject(skin,true);
  assert.ok(Math.abs(bounds.min.y)<.02 && Math.abs(bounds.max.y-person.height)<.05);
  assert.ok(person.height > 1.2 && person.height < 2 && STORY_FIGURES[person.id].pace > .8 && STORY_FIGURES[person.id].pace < 2);
  setStoryPersonAction(person,'walk',toPath(person));
}
// PEOPLE-WALK-NATURAL: each waits a beat of up to 0.45 s before setting off, so the walk runs 0.8 s (it was 0.32 s).
advanceStoryPeople(openCast,.8,flat);
drawWork();
assert.ok(openCast.every(p=>p.distance>0 && p.position.z>0));
for (const person of openCast) setStoryPersonAction(person,'stand');
const [marigold,finch,...rest] = openCast;
const growers = rest.slice(0,3), sump = openCast[7], lamp = openCast[8], lookout = openCast[9];
assert.ok(finch.height < Math.min(...openCast.filter(p=>p!==finch).map(p=>p.height)));
setStoryPersonAction(marigold,'hands-on-hips');
setStoryPersonAction(sump,'hold-ledger');
setStoryPersonAction(lamp,'carry-lamp',toPath(lamp));
setStoryPersonAction(lookout,'lookout');
// People who have just stopped walking step their feet back under their hips first (PEOPLE-MOTION-STORY); until
// 8 December 2026 the legs stood straight the moment the walk stopped, so one frame was enough here.
for (let frame = 0; frame < 60; frame++) drawWork();
const localPalm = (p, side) => actorFor(p).worldToLocal(palmAt(p,side));
for (const [side,sign] of [['L',-1],['R',1]]) {
  const hand = localPalm(marigold,side);
  assert.ok(sign*hand.x > .19 && sign*hand.x < .31 && hand.y > .53*marigold.height && hand.y < .66*marigold.height,
    'Both hands reach the sides of Marigold’s waist');
}
assert.ok(localPalm(sump,'L').y > .60*sump.height, 'Sump folds an arm under the ledger');
assert.ok(localPalm(lookout,'R').y > .91*lookout.height, 'The lookout shades the eyes');
assert.ok(visibleTools('lamp')[0].getWorldPosition(new THREE.Vector3()).distanceTo(palmAt(lamp,'R')) < .025);
assert.equal(visibleTools('mantle').length,1);
for (const i of [0,1,2]) {
  const hoe = growers[i], bound = growers[(i+1)%3], seated = growers[(i+2)%3];
  setStoryPersonAction(hoe,'hoe');
  setStoryPersonAction(bound,'walk-tied',toPath(bound));
  setStoryPersonAction(seated,'sit');
  const before = {...bound.position};
  advanceStoryPeople(openCast,.15,flat);
  let low = Infinity, high = -Infinity;
  for (let frame=0;frame<32;frame++) {
    drawWork(.1);
    const tool = visibleTools('hoe')[0];
    const blade = new THREE.Box3().setFromObject(tool,true).min.y;
    low = Math.min(low,blade);
    high = Math.max(high,blade);
  }
  assert.ok(high-low > .14 && low < .19, hoe.id+' lowers and lifts the hoe');
  const tool = visibleTools('hoe')[0];
  assert.ok(tool.getWorldPosition(new THREE.Vector3()).distanceTo(palmAt(hoe,'L')) < .03);
  const shaft = new THREE.Line3(tool.localToWorld(new THREE.Vector3(0,-.96,0)), tool.localToWorld(new THREE.Vector3(0,.63,0)));
  const topHand = palmAt(hoe,'R');
  assert.ok(shaft.closestPointToPoint(topHand,true,new THREE.Vector3()).distanceTo(topHand) < .03);
  assert.ok(bound.position.z>before.z && localPalm(bound,'L').z>.11 && localPalm(bound,'R').z>.11);
  const ties = visibleTools('ties')[0];
  assert.ok(ties.getWorldPosition(new THREE.Vector3()).distanceTo(palmAt(bound,'L')) < .03);
  assert.ok(ties.localToWorld(new THREE.Vector3(1,0,0)).distanceTo(palmAt(bound,'R')) < .03);
  assert.ok(palmAt(bound,'R').distanceTo(palmAt(bound,'L')) < .22, bound.id+' walks with both wrists together');
  assert.ok(new THREE.Box3().setFromObject(skinFor(seated),true).max.y < seated.height-.15);
}
// All three can take either end. Each pair walks with one pane, even when ids and placement order disagree.
for (const i of [0,1,2]) {
  for (const person of growers) setStoryPersonAction(person,'stand');
  const a = growers[i], b = growers[(i+1)%3];
  Object.assign(a.position,{x:2,y:0,z:0});
  Object.assign(b.position,{x:3.35,y:0,z:0});
  a.framePartner = b.id;
  b.framePartner = a.id;
  for (const p of [a,b]) setStoryPersonAction(p,'carry-frame',toPath(p));
  advanceStoryPeople(openCast,.3,flat);
  drawWork(.1);
  assert.equal(a.position.z,b.position.z);
  assert.equal(visibleTools('frame').length,1);
  assert.equal(visibleTools('glass').length,1);
  const frame = visibleTools('frame')[0];
  assert.ok(frame.getWorldPosition(new THREE.Vector3()).distanceTo(palmAt(a,'R')) < .03);
  assert.ok(frame.localToWorld(new THREE.Vector3(1,0,0)).distanceTo(palmAt(b,'L')) < .03);
  setStoryPersonAction(b,'stand');
  drawWork();
  assert.equal(visibleTools('frame').length,0);
}
workers.dispose();
console.log('Open Scablands figures: ten photographed rigs, work poses, grounded tools and a shared carried windscreen passed.');

// STORY-PEOPLE-BODY-FIX: inspect the actual deformed body, not just its head
// anchor. The old detached head still had a correctly placed anchor.
{
  const ids = Object.keys(STORY_FIGURES);
  const cast = createStoryPeople(ids.map(id=>({id,position:{x:0,y:0,z:0}})));
  const bodyJob = {storyPeople:cast};
  const original = JSON.stringify(bodyJob);
  const freeze = value => {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
  };
  freeze(bodyJob);
  const bodies = createStoryPeopleView(loadRealAsset);
  bodies.update(bodyJob,{x:0,z:4},0);
  await bodies.group.userData.ready;
  assert.ifError(bodies.group.userData.loadError);
  for (const seconds of [1/60,1.3,3.7]) {
    bodies.update(bodyJob,{x:0,z:4},seconds);
    for (const id of ids) {
      const actor = bodies.group.getObjectByName('story-person-'+id);
      actor.updateMatrixWorld(true);
      const primary = [], draws = new Set(), regions = {head:[],neck:[],footL:[],footR:[]};
      let triangles = 0;
      actor.traverseVisible(mesh => {
        if (!mesh.isMesh) return;
        triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count)/3;
        assert.ok(!/-far/.test(mesh.name),id+' does not draw a second level of detail');
        const draw = mesh.geometry.uuid+':'+[].concat(mesh.material).map(m=>m.uuid).join(',');
        assert.ok(!draws.has(draw),id+' draws each mesh/material once');
        draws.add(draw);
        if (!mesh.isSkinnedMesh || !/(?:-near|^skin-)/.test(mesh.name)) return;
        primary.push(mesh);
        const {position,skinIndex,skinWeight} = mesh.geometry.attributes;
        for (let i=0;i<position.count;i++) {
          let slot=0;
          for (let n=1;n<4;n++) if (skinWeight.getComponent(i,n)>skinWeight.getComponent(i,slot)) slot=n;
          const name=mesh.skeleton.bones[skinIndex.getComponent(i,slot)].name.replace(/_\d+$/,'').replace(/\./g,'');
          if (regions[name]) regions[name].push(mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld));
        }
      });
      assert.ok(triangles <= 8000,id+' keeps its complete dressed figure within 8,000 triangles');
      assert.equal(primary.length,1,id+' has exactly one body (one draw per exported material)');
      for (const side of ['L','R']) {
        assert.ok(regions['foot'+side].length,id+' has a weighted boot '+side);
        const sole=Math.min(...regions['foot'+side].map(p=>p.y));
        assert.ok(sole >= -.01 && sole <= .02,id+' plants both boots; '+side+' is '+sole+' m above ground');
      }
      assert.ok(regions.neck.length, id + ' has an independently weighted neck');
      const chin = Math.min(...regions.head.map(p => p.y));
      const collar = Math.max(...regions.neck.map(p => p.y));
      assert.ok(chin - collar <= .01, id + ' has no visible air gap between head and neck: ' + (chin - collar) + ' m');
    }
  }
  assert.equal(JSON.stringify(bodyJob),original,'Drawing the repaired cast does not write race state');
  bodies.dispose();
}
console.log('Story bodies: every profile draws once, joins its head to its neck, plants both boots and leaves state unchanged.');

// Rell carries her salt rake in the game on her rebuilt body (PEOPLE-REBUILD-NIGHT-2, round 5): standing, the shaft's
// foot rests on the ground and the shaft stands through her right palm; seated, the rake is put away; with it she stays
// within the 8,000 triangles a person may have up close.
{
  const view = createStoryPeopleView(loadRealAsset);
  const [rell] = createStoryPeople([{id: 'rell', position: {x: 0, y: 0, z: 0}}]);
  const job = {storyPeople: [rell]}, eye = {x: 0, z: 4};
  view.update(job, eye, 0);
  await view.group.userData.ready;
  assert.ifError(view.group.userData.loadError);
  let clock = 0;
  for (let frame = 0; frame < 40; frame++) view.update(job, eye, clock += 1 / 60);
  const actor = view.group.getObjectByName('story-person-rell');
  actor.updateMatrixWorld(true);
  const rake = actor.getObjectByName('story-salt-rake');
  assert.ok(rake?.visible, 'Rell carries her salt rake while she stands');
  const skin = actor.getObjectByName('skin-rell-b'), hand = skin.skeleton.bones.findIndex(bone => bone.name === 'handR');
  const {position, skinIndex, skinWeight} = skin.geometry.attributes, palm = new THREE.Vector3(), p = new THREE.Vector3();
  let count = 0;
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== hand || skinWeight.getX(i) < .8) continue;
    palm.add(skin.getVertexPosition(i, p).applyMatrix4(skin.matrixWorld)); count++;
  }
  palm.divideScalar(count);
  const foot = rake.getWorldPosition(new THREE.Vector3()), top = rake.localToWorld(new THREE.Vector3(0, 1.9, 0));
  const onShaft = new THREE.Line3(foot, top).closestPointToPoint(palm, true, new THREE.Vector3());
  assert.ok(palm.distanceTo(onShaft) < .03, 'the rake’s shaft stands through Rell’s right palm');
  assert.ok(Math.abs(foot.y - actor.getWorldPosition(new THREE.Vector3()).y) < .02, 'the rake’s foot rests on the ground');
  let triangles = 0;
  actor.traverseVisible(mesh => { if (mesh.isMesh) triangles += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3; });
  assert.ok(triangles <= 8000, 'Rell with her rake stays within 8,000 triangles: ' + triangles);
  setStoryPersonAction(rell, 'sit');
  for (let frame = 0; frame < 40; frame++) view.update(job, eye, clock += 1 / 60);
  assert.equal(rake.visible, false, 'Rell puts her rake away while she sits');
  view.dispose();
}

// Clinker sitting on the Girder Bridge on Night 5 (PEOPLE-REBUILD-LATER-NIGHTS): he sits on the deck with his knees up
// and his head up, not lying; a blanket of sacks drawn on him lies over his knees and down onto the deck with an
// uneven hem; his head and his right hand are outside it; and with it he stays within the 8,000 triangles a person may
// have up close. Standing, he has no blanket.
{
  const step = night5Job(45, {world: newWorld({night: 5, seed: 45, embers: 2})}).steps.find(row => row.id === 'bridge-talk');
  const [placed] = step.chapterStage.positions;
  assert.deepEqual([placed.id, placed.action], ['clinker', 'sleep'], 'Night 5 places Clinker asleep at the bridge');
  const view = createStoryPeopleView(loadRealAsset);
  const [clinker] = createStoryPeople([{...placed, position: {x: 0, y: 0, z: 0}}]);
  const job = {storyPeople: [clinker]}, eye = {x: 0, z: 4};
  view.update(job, eye, 0);
  await view.group.userData.ready;
  assert.ifError(view.group.userData.loadError);
  let clock = 0;
  for (let frame = 0; frame < 20; frame++) view.update(job, eye, clock += 1 / 60);
  const actor = view.group.getObjectByName('story-person-clinker');
  actor.updateMatrixWorld(true);
  const skin = actor.getObjectByName('skin-clinker-b'), p = new THREE.Vector3();
  const joint = name => actor.worldToLocal(skin.skeleton.bones.find(bone => bone.name === name).getWorldPosition(new THREE.Vector3()));
  let lowest = Infinity;
  for (let i = 0; i < skin.geometry.attributes.position.count; i++)
    lowest = Math.min(lowest, actor.worldToLocal(skin.getVertexPosition(i, p).applyMatrix4(skin.matrixWorld)).y);
  const head = joint('head'), pelvis = joint('pelvis'), knee = joint('shinR'), wrist = joint('handR');
  assert.ok(head.y > .6 && head.y < 1.1, 'Clinker sits with his head up: its joint is ' + head.y.toFixed(2) + ' m above the deck');
  assert.ok(pelvis.y < .2 && Math.abs(lowest) < .03, 'he sits on the deck: his hips at ' + pelvis.y.toFixed(2) + ' m, his lowest point at ' + lowest.toFixed(3) + ' m');
  assert.ok(knee.y > pelvis.y + .25, 'his knees are drawn up: ' + knee.y.toFixed(2) + ' m');
  const sacks = actor.getObjectByName("Clinker's sack blanket");
  assert.ok(sacks?.visible, 'his blanket of sacks is drawn on him while he sits');
  const triangles = sacks.geometry.index.count / 3, box = new THREE.Box3().setFromBufferAttribute(sacks.geometry.attributes.position);
  assert.ok(triangles >= 600 && triangles <= SACK_BLANKET.most, 'the blanket has ' + triangles + ' triangles');
  assert.ok(box.min.y < .06 && box.max.y > knee.y, 'the blanket lies from over his knees down onto the deck: ' + box.min.y.toFixed(2) + ' to ' + box.max.y.toFixed(2) + ' m');
  assert.ok(head.y > box.max.y, 'his head is above the blanket');
  const cloth = new THREE.Raycaster(actor.localToWorld(wrist.clone().setY(wrist.y + 1)), new THREE.Vector3(0, -1, 0)).intersectObject(sacks, false)[0];
  const over = cloth && wrist.y - actor.worldToLocal(cloth.point).y;
  assert.ok(over > 0 && over < .12, 'his right hand lies on top of the blanket: its wrist ' + over?.toFixed(3) + ' m above the cloth');
  // The hem: the outline's points that lie on the deck are not all one distance out, so the edge is not a straight cut.
  const index = sacks.geometry.index.array, edges = new Map(), points = sacks.geometry.attributes.position;
  for (let i = 0; i < index.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    const key = Math.min(index[i + a], index[i + b]) + ':' + Math.max(index[i + a], index[i + b]);
    edges.set(key, (edges.get(key) ?? 0) + 1);
  }
  const hem = [...new Set([...edges].filter(([, count]) => count === 1).flatMap(([key]) => key.split(':').map(Number)))]
    .filter(i => points.getY(i) < .06 && points.getZ(i) > .2).map(i => points.getZ(i));
  assert.ok(hem.length >= 12 && Math.max(...hem) - Math.min(...hem) > .1, 'the hem in front of him is uneven: ' + hem.length + ' points over ' + (Math.max(...hem) - Math.min(...hem)).toFixed(2) + ' m');
  let shown = 0;
  actor.traverseVisible(mesh => { if (mesh.isMesh) shown += (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3; });
  assert.ok(shown <= 8000, 'Clinker under his blanket stays within 8,000 triangles: ' + shown);
  setStoryPersonAction(clinker, 'stand');
  for (let frame = 0; frame < 240; frame++) view.update(job, eye, clock += 1 / 60);
  assert.equal(sacks.visible, false, 'standing, he has no blanket');
  assert.ok(joint('head').y > 1.4, 'and he stands upright');
  view.dispose();
  console.log('Story people: Clinker sits on the bridge deck under ' + triangles + ' triangles of sacks, his head and right hand outside them.');
}

// OPEN-T-ROAD-SECOND-DRIVE: somebody drawn with another figure is found by his or her own name, so the talk frames
// Tally (drawn with Walker 7's old drawing) and Sump's rider (Walker 2's) as themselves.
{
  const view = createStoryPeopleView(loadRealAsset);
  const people = createStoryPeople([
    {id: 'tally', figure: 'walker-7', position: {x: 0, y: 0, z: 0}},
    {id: 'sumps-rider', figure: 'walker-2', position: {x: 3, y: 0, z: 0}},
  ]);
  const job = {storyPeople: people};
  view.update(job, {x: 1.5, z: 5}, 0);
  await view.group.userData.ready;
  assert.ifError(view.group.userData.loadError);
  view.update(job, {x: 1.5, z: 5}, 1 / 60);
  view.group.updateMatrixWorld(true);
  for (const person of people) {
    const head = view.group.getObjectByName('story-bubble-' + person.id);
    assert.ok(head, person.id + ' has a speech anchor under his or her own name');
    const at = head.getWorldPosition(new THREE.Vector3());
    assert.ok(Math.hypot(at.x - person.position.x, at.z - person.position.z) <= person.radius && at.y > 1.2,
      person.id + "'s speech anchor is at his or her own head");
  }
  assert.equal(view.group.getObjectByName('story-bubble-walker-7'), undefined, "Tally's anchor is not named for Walker 7");
  assert.equal(view.group.getObjectByName('story-bubble-walker-2'), undefined, "the rider's anchor is not named for Walker 2");
  view.dispose();
}

// The existing rig carries a real bandage and needs no position change to show it.
{
  const view = createStoryPeopleView(loadRealAsset);
  const [auntie] = createStoryPeople([{id: 'auntie-solder', position: {x: 0, y: 0, z: 0}}]);
  const job = {storyPeople: [auntie]};
  const eye = {x: 0, z: 4};
  view.update(job, eye, 0);
  await view.group.userData.ready;
  assert.equal(view.group.getObjectByName('story-arm-bandage'), undefined);
  auntie.bandaged = true;
  const original = JSON.stringify(job);
  view.update(job, eye, 1 / 60);
  const bandage = view.group.getObjectByName('story-arm-bandage');
  assert(bandage?.visible && bandage.parent.isBone, 'The bandage is visible and moves with Auntie’s arm.');
  assert.equal(JSON.stringify(job), original, 'Drawing the bandage does not write to the simulation.');
  auntie.bandaged = false;
  view.update(job, eye, 2 / 60);
  assert.equal(bandage.visible, false);
  view.dispose();
}

// In Tin Town, the same belt state drives the retreat and caption. A wall blocks both.
{
  const spot = LAND.at('tin-town');
  const position = {...spot, y: scablandsSurfaceHeightAt(spot.x, spot.z)};
  const driver = {...position, x: position.x + 2};
  const auntie = {id: 'auntie-solder', figure: 'auntie-solder',
    position, task: 'stand', yaw: Math.PI / 2, radius: .3, distance: 0};
  const dace = {...auntie, id: 'dace', figure: 'dace', position: {...position, z: position.z + 1}};
  const initial = {...peoplePart.begin(), cast: [auntie, dace]};
  const world = applyEffects(sampleWorld('first-night'), {id: 'test/armed-town',
    effects: [{type: 'mark', id: 'walkers-inside'}]}).world;
  const view = {openRoam: true, onFoot: true, fighter: {position: driver}, peopleGrid: {near: () => []}};
  const run = (state, patch, currentWorld = world) => peoplePart.step(state, {world: currentWorld, seed: world.seed, seconds: 1,
    view: {...view, ...patch}}, .2);
  const warning = row => row.type === 'say' && row.speaker === 'auntie-solder';
  assert(!run(initial, {heldTool: 'hammer'}).requests.some(warning));
  const barrier = {shape: 'box', heading: 0, x: position.x + 1, z: position.z, base: position.y,
    halfX: .1, halfZ: 1, height: 2};
  assert(!run(initial, {weaponDrawn: true, peopleGrid: {near: () => [barrier]}}).requests.some(warning));
  const armed = run(initial, {weaponDrawn: true});
  const retreating = armed.state.cast.find(person => person.id === 'auntie-solder');
  assert(retreating.position.x < position.x, 'Auntie Solder steps away from the drawn weapon');
  assert(armed.requests.some(warning) && armed.events.some(row => row.cue === 'open.encounter.leave'));
  assert(armed.requests.some(row => row.lineId === 'tin-town/armed/dace'), 'both people can warn on the same draw');
  assert(!run(armed.state, {weaponDrawn: true}).requests.some(warning), 'the warning is said once');
  const outOfRange = run(armed.state, {weaponDrawn: true, fighter: {position: {...driver, x: driver.x - 25}}});
  const returned = {...outOfRange.state, cast: initial.cast};
  assert(!run(returned, {weaponDrawn: true}).requests.some(warning), 're-entering range in the same draw is silent');
  const holstered = run(returned, {});
  assert(!holstered.state.cast.find(person => person.id === 'auntie-solder').armedRetreat);
  assert(run({...holstered.state, cast: initial.cast}, {weaponDrawn: true}).requests.some(warning),
    'drawing again lets the same person warn');

  const sworn = applyEffects(world, {id: 'test/sworn-town',
    effects: [{type: 'word', person: 'tin-town', set: 'Sworn'}]}).world;
  const friends = run(initial, {weaponDrawn: true, interact: true}, sworn);
  assert(!friends.state.cast.find(person => person.id === auntie.id).armedRetreat);
  assert(!friends.requests.some(warning));
  assert(friends.requests.some(row => row.type === 'talk' && row.person === auntie.id));
  assert(friends.state.cast.find(person => person.id === dace.id).armedRetreat);
  assert(friends.requests.some(row => row.type === 'say' && row.speaker === dace.id));
  assert(!friends.requests.some(row => row.type === 'talk' && row.person === dace.id));

  const wallBehind = {...barrier, x: position.x - 1.25};
  const backedAgainstWall = run(initial, {weaponDrawn: true, interact: true,
    peopleGrid: {near: () => [], walking: {near: () => [wallBehind]}}});
  const backed = backedAgainstWall.state.cast.find(person => person.id === auntie.id);
  assert.deepEqual(backed.position, position, 'the walking grid prevents the step back');
  assert.equal(backed.task, 'stand');
  assert.equal(backed.yaw, Math.PI / 2);
  assert(backedAgainstWall.requests.some(warning));
  assert(!backedAgainstWall.requests.some(row => row.type === 'talk' && row.person === auntie.id));

  // The walker can step onto clear ground even when the grid covers only a distant solid.
  const outsideGrid = createSolidGrid([{...wallBehind, x: position.x + 100}]);
  const feet = {...position, z: position.z + 2};
  for (const grid of [undefined, {walking: outsideGrid}]) {
    const retreat = armedRetreat(auntie, feet, grid);
    assert.equal(retreat.z, position.z - 1.25, grid ? 'retreat outside the walking grid' : 'retreat without a grid');
    assert(!retreat.blocked);
  }

  // Put a small test cut behind Auntie on Tin Town's flat ground.
  const previousGround = scablandsGroundEdit.siteGround;
  const cut = createGroundEdit({region: {editable: true}, naturalHeight: () => 0});
  for (const x of [position.x - 2, position.x - 1]) {
    cut.cut({x, z: position.z, radius: .4}, -2);
    cut.includeChunkAt(x, position.z - 1); // The cut sits on a chunk boundary.
  }
  scablandsGroundEdit.setSiteGround(cut);
  try {
    assert(scablandsActorHeightAt(position.x - 1.25, position.z, position.y) < position.y - 1.25,
      'the Tin Town fixture drops more than the retreat slope limit');
    const onSlope = run(initial, {weaponDrawn: true});
    const auntieOnSlope = onSlope.state.cast.find(person => person.id === auntie.id);
    assert(onSlope.requests.some(warning), 'Auntie sees the weapon at the drop');
    assert(auntieOnSlope.armedRetreat?.blocked, 'Auntie refuses the downhill retreat');
    assert.deepEqual(auntieOnSlope.position, position);
  } finally {
    scablandsGroundEdit.setSiteGround(previousGround);
  }
}
console.log('Story people: Tin Town residents step back and warn only when they see a drawn weapon.');
