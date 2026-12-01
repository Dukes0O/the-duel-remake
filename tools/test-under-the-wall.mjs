import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Course} from '../src/course.js';
import {Duel} from '../src/game.js';
import {createFeatureFlags} from '../src/feature-flags.js';
import {createFighter, stepFighter} from '../src/onfoot.js';
import {stepFootTransition} from '../src/onfoot-transition.js';
import {SCABLANDS_VENUE} from '../src/world/scablands.js';
import {scablandsNaturalHeightAt, scablandsSurfaceHeightAt, scablandsActorHeightAt, scablandsInteriorAt,
  scablandsGroundEdit, getScablandsSiteInteriors} from '../src/world/scablands-ground.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {installSiteGround} from '../src/world/open/site-ground.js';
import {sitePosition} from '../src/world/open/site-rule.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {WALL_TOWN} from '../src/world/open/content/wall-town.js';
import {wallTownEnabled, wallTownClimb} from '../src/world/open/wall-town-ground.js';
import {RATS_NEST_LAYOUT, ratsNestGround, buildRatsNest} from '../src/world/open/looks/rats-nest-look.js';
import {buildWallTown} from '../src/world/open/looks/wall-town-look.js';
import {pipeMouths} from '../src/world/open/pipe-rule.js';
import {WALL_TOWN_PEOPLE, TOWN_PEOPLE_LIMIT, DISTRICT_SECONDS} from '../src/world/open/content/wall-town-people.js';
import {wallTownSchedule, wallTownRows, wallTownGreeting, townBandPlaying, stepWallTownVisit, WALL_TOWN_CUES} from '../src/world/open/wall-town-people-rule.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {DUSK_START, DARK_START} from '../src/world/open/day-rule.js';
import {SOUND_BANK} from '../src/sound-bank.js';

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
let walks = 0, climbs = 0;
const failures = [];
function check(label, fn) { try { fn(); } catch (error) { failures.push(label + ': ' + error.message); } }

// Both switches are needed, and production URLs cannot request the dev town.
for (const search of ['', '?flags=under-the-wall', '?flags=home-ground'])
  assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: true, search})), false);
assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: false, search: '?flags=under-the-wall,home-ground'})), false);
assert.equal(wallTownEnabled(createFeatureFlags({storage: null, qa: true, search: '?flags=under-the-wall,home-ground'})), true);

const origin = sitePosition('rats-nest', 0);
const old = installSiteGround(0);
const baseline = scablandsGroundEdit.siteGround.toSave();
const oldPipes = structuredClone(getScablandsSiteInteriors());
old();
const off = installSiteGround(0, undefined, {underTheWall: false});
assert.deepEqual(scablandsGroundEdit.siteGround.toSave(), baseline);
assert.deepEqual(getScablandsSiteInteriors(), oldPipes);
assert.equal(off.wallTown, undefined);
const oldLook = buildRatsNest(), offLook = buildRatsNest({underTheWall: false});
const geometry = group => group.children.filter(node => node.geometry).map(node =>
  [...node.geometry.attributes.position.array]);
assert.deepEqual(geometry(oldLook), geometry(offLook));
oldLook.userData.dispose(); offLook.userData.dispose(); off();

const release = installSiteGround(0, undefined, {underTheWall: true});
const town = release.wallTown;
const world = (x, z, y = town.floor) => ({x: origin.x + x, z: origin.z + z, y});
const course = new Course(SCABLANDS_VENUE, 0), grid = createJobSolidGrid(course.solidGrid);
grid.siteClearings = [town.clearing, {x: origin.x, z: origin.z, radius: 95}];
grid.replacedSiteSolids = town.replacedSolids;
grid.setOpenSolids('ratchet', [...town.solids, ...town.nestSolids]);
const car = {arena: {worldJob: {solidGrid: grid}}};
function fighterAt(p) {
  return createFighter(course, car, {...course.nearest(p.x, p.z), height: p.y});
}
function walk(fighter, target, label) {
  const initial = near(fighter, target), limit = Math.ceil((initial / 4.5 + 1) * 120);
  for (let i = 0; i < limit && near(fighter, target) > .06; i++) {
    fighter.yaw = Math.atan2(target.x - fighter.x, target.z - fighter.z);
    stepFighter(course, car, fighter, {forward: true});
  }
  assert.ok(near(fighter, target) < .07,
    `${label}: stopped ${(fighter.x - origin.x).toFixed(2)},${(fighter.z - origin.z).toFixed(2)}, y=${fighter.y.toFixed(2)}; ` +
    `gap=${near(fighter, target).toFixed(2)}, contacts=${fighter.contacts}, slopes=${fighter.slopeStops}`);
  assert.equal(fighter.respawns, 0); walks++;
}

try {
  assert.equal(WALL_TOWN.east - WALL_TOWN.west, 240);
  assert.equal(WALL_TOWN.south - WALL_TOWN.north, 160);
  assert.equal(town.rooms.length, 15, 'all fifteen named rows, including Sump on the Ledge');
  assert.equal(town.buildings.length, 31, 'fifteen named rooms plus the sixteen solid buildings');
  assert.equal(town.buildings.filter(row => row.home).length, 12);
  assert.equal(town.solids.filter(row => row.kind === 'wreck').length % 4, 0);
  assert.ok(Math.abs(town.floor - (scablandsNaturalHeightAt(origin.x, origin.z) - 8)) < 1e-9);
  for (const [x, z] of [[110, 0], [140, 15], [110, -45], [-20, -60]])
    assert.ok(Math.abs(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) - town.floor) < .02, 'level quarry floor');
  for (const [x, z] of [[-60, -65], [110, -80], [110, 80]])
    assert.ok(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) > town.floor + 6, 'rock rim');
  for (const [x, z] of [[0, 0], [0, -28], [0, 35], [-50, 29], [-82, 29]])
    assert.ok(Math.abs(scablandsSurfaceHeightAt(origin.x + x, origin.z + z) -
      (scablandsNaturalHeightAt(origin.x + x, origin.z + z) - ratsNestGround(x, z))) < .2, 'yard and road stay put');
  for (const row of town.solids.filter(row => row.kind === 'building'))
    assert.ok(Math.abs(row.z - origin.z) - row.halfZ > 45 || row.x - origin.x - row.halfX > 22.5 ||
      row.x - origin.x + row.halfX < -22.5, 'new closed building does not overlap the Nest');

  for (const way of town.ways) check(way.id, () => {
    if (way.climb) {
      const link = town.climbs.find(row => row.id === way.climb);
      assert(link);
      for (const [from, to] of [[link.from, link.to], [link.to, link.from]]) {
        const answer = wallTownClimb(town, from);
        assert.equal(answer?.id, link.id, 'climb is reachable at its own height');
        const fighter = fighterAt(to);
        assert.ok(Math.abs(fighter.y - to.y) < .05, 'landing has physical support');
        climbs++;
      }
      assert.ok(town.roomAt(way.inside), 'hatch leads into its room');
    } else {
      for (const [from, to] of [[way.outside, way.inside], [way.inside, way.outside]]) {
        const fighter = fighterAt(from);
        walk(fighter, to, way.id);
      }
      assert.equal(town.roomAt(way.inside)?.id, way.building);
    }
  });
  for (const route of [
    ['back-door', [world(14, -16, -7.18), world(30, -16)]],
    ['street', [world(30, -16), world(149, -16)]],
    ['stores-gate', [world(84, 10), world(84, 20)]],
    ['magpie-alley', [world(62, 4), world(79, 4)]],
    ['rows-roofs-to-loft', [world(35, -40, town.floor + 3.6), world(35, -44.5, town.floor + 3.6),
      world(97, -44.5, town.floor + 3.6), world(97, -28, town.floor + 3.6), world(160, -28, town.floor + 4), world(160, -22, town.floor + 4)]],
    ['ledge-stair', [world(98, 48), world(98, 56.5, town.floor + 3.6), world(98, 58, town.floor + 3.6),
      world(99.5, 58, town.floor + 3.6), world(118, 64, town.floor + 8), world(118, 69, town.floor + 8)]],
    ['pen-to-stores-drain', [world(10, -16, -7.18), world(10, -8, town.floor - 4), world(36, -8, town.floor - 4),
      world(36, 28, town.floor - 4), world(48, 28, town.floor - 4), world(60, 28)]],
    ['drain-to-south-rim', [world(36, 28, town.floor - 4), world(36, 88, town.floor - 4), world(36, 112, 2)]],
  ]) check(route[0], () => {
    for (const points of [route[1], [...route[1]].reverse()]) {
      const fighter = fighterAt(points[0]);
      for (const target of points.slice(1)) walk(fighter, target, route[0]);
    }
  });
  for (const link of town.climbs) check(link.id, () => {
    assert.equal(wallTownClimb(town, link.from)?.id, link.id);
    assert.ok(Math.abs(fighterAt(link.from).y - link.from.y) < .05, 'climb foot is supported');
    assert.equal(wallTownClimb(town, {...link.from, y: link.from.y - 2}), null, 'wrong floor cannot climb');
    assert.ok(Math.abs(fighterAt(link.to).y - link.to.y) < .05, 'climb top is supported');
  });
  for (const ramp of town.ramps) {
    assert.ok(Math.abs(ramp.to.y - ramp.from.y) / near(ramp.from, ramp.to) < Math.tan(40 * Math.PI / 180), 'ramp stays walkable: ' + ramp.id);
  }
  assert.ok(scablandsInteriorAt(origin.x + 36, origin.z + 10, town.floor - 4));
  assert.equal(scablandsInteriorAt(origin.x + 36, origin.z + 10, town.floor), null);
  assert.equal(pipeMouths(getScablandsSiteInteriors()).length, 6);
  for (const key of ['tunnel-door-1', 'tunnel-door-2', 'tunnel-door-3', 'guard-gate', 'guard-back-door', 'guard-stores', 'guard-armoury', 'bell'])
    assert.ok(Number.isFinite(town.spots[key].x) && Number.isFinite(town.spots[key].y));
  // Every support plate is drawn; a roof hatch is a genuine hole, not a marker
  // painted over a solid roof. Inspect the rendered mesh with an actual ray.
  const look = buildWallTown(town); look.updateMatrixWorld(true);
  const hatch = town.ways.find(row => row.id === 'ratchet/tyre-shop/roof-light');
  const ray = new THREE.Raycaster(new THREE.Vector3(hatch.at.x, hatch.at.y + 1, hatch.at.z), new THREE.Vector3(0, -1, 0));
  const hits = ray.intersectObject(look, true);
  assert.ok(!hits.some(hit => Math.abs(hit.point.y - hatch.at.y) < .1), 'roof hole is open');
  assert.ok(hits.some(hit => Math.abs(hit.point.y - town.floor) < .1), 'floor is visible below hatch');
  look.userData.dispose();
  const shape = scablandsGroundEdit.siteGround;
  release.updateHome(null);
  assert.equal(scablandsGroundEdit.siteGround.wallTown, town, 'home edits preserve town support');
  assert.notEqual(scablandsGroundEdit.siteGround, shape);
  assert.equal(getScablandsSiteInteriors().length, 6, 'home edits preserve drain and cellar');

  check('Ratchet schedules and visit', () => {
    assert.equal(WALL_TOWN_PEOPLE.length, 40);
    assert.equal(new Set(WALL_TOWN_PEOPLE.map(row => row.id)).size, 40);
    const namedPlaces = {
      chain: ['gate', 'chain-hut', 'chain-hut'], 'ma-clutch': ['flat-tyre', 'flat-tyre', 'flat-tyre'],
      magpie: ['magpie-shed', 'magpie-shed', 'magpie-shed'], spanner: ['counting-house', 'flat-tyre', 'home-6'],
      dunk: ['armoury', 'armoury', 'armoury'], tappet: ['tappet-office', 'flat-tyre', 'home-7'],
      'bonnet-bill': ['flat-tyre', 'band', 'home-8'], jinx: ['rattlings-den', 'nan-bus', 'nan-bus'],
      'nan-sprocket': ['nan-bus', 'nan-bus', 'nan-bus'], lug: ['gate-yard', 'flat-tyre', 'home-9'],
      sump: ['sump-shack', 'house-of-doors', 'house-of-doors'],
    };
    for (const [index, partOfDay] of ['day', 'dusk', 'dark'].entries()) {
      const schedule = wallTownSchedule(town, {partOfDay, darkSeconds: 361});
      for (const [id, places] of Object.entries(namedPlaces)) assert.equal(schedule.find(row => row.id === id).place, places[index], id + '/' + partOfDay);
      assert.equal(schedule.filter(row => row.leaves && row.awake).length, index ? 0 : 3);
      assert.ok(schedule.every(row => Number.isFinite(row.target.x) && Number.isFinite(row.target.z)));
      if (index) assert.equal(schedule.filter(row => row.place === 'buggy-line' || row.place === 'tyre-shop' || row.place === 'tappet-office').length, 0, 'Works empty');
      if (index === 2) assert.equal(schedule.filter(row => row.id.startsWith('rattling-') && row.awake).length, 0);
    }
    assert.equal(wallTownSchedule(town, {clockSec: 541}).find(row => row.id === 'sump').place, 'counting-house');
    for (const time of [0, 120, 239]) assert.equal(wallTownSchedule(town, {partOfDay: 'dusk', seconds: DUSK_START + time})
      .find(row => row.id === 'ratchet-stores-guard').place, 'pie');
    assert.equal(townBandPlaying('dusk'), true);
    assert.equal(townBandPlaying('dark', 359), true);
    assert.equal(townBandPlaying('dark', 360), false);
    assert.equal(wallTownGreeting('bonnet-bill', {partOfDay: 'day'}), null, 'Bill only gives the playing greeting while playing');
    assert.ok(wallTownGreeting('bonnet-bill', {partOfDay: 'dusk'}));
    assert.equal(wallTownGreeting('dunk', {partOfDay: 'dark'}), null, 'Dunk does not claim to be awake while asleep');
    for (const id of ['ratchet-stores-guard', 'ratchet-lamp-guard']) {
      const pose = darkSeconds => wallTownSchedule(town, {partOfDay: 'dark', darkSeconds}).find(row => row.id === id);
      assert.deepEqual(pose(0).target, pose(5 * DISTRICT_SECONDS).target, 'five-district round repeats');
      assert.notEqual(pose(0).place, pose(DISTRICT_SECONDS).place, 'one district every ninety seconds');
    }
    assert.equal(wallTownSchedule(town, {partOfDay: 'day'}).filter(row => row.place === 'wash-house').length, 3);
    assert.equal(wallTownSchedule(town).filter(row => ['gate', 'back-door', 'stores-gate', 'armoury'].includes(row.place)).length, 4, 'four day posts');
    const dunk = wallTownSchedule(town, {partOfDay: 'dark', darkSeconds: 361}).find(row => row.id === 'dunk');
    assert.ok(wallTownRows(town, {partOfDay: 'dark', darkSeconds: 361}, dunk.target).some(row => row.id === 'dunk'), 'sleeping Dunk remains visible on his chair');
    assert.ok(wallTownRows(town, {partOfDay: 'day'}, world(108, -16)).length <= TOWN_PEOPLE_LIMIT);
    for (const cue of Object.values(WALL_TOWN_CUES)) assert.ok(SOUND_BANK[cue], cue + ' registered');

    let visitWorld = {...sampleWorld('first-night'), scrap: 7};
    const gate = town.spots['guard-gate'];
    const view = {openRoam: true, wallTown: town, partOfDay: 'day', daySeconds: 300,
      wallTownCargo: {eggs: 12}, onFoot: true, fighter: {position: gate}, peopleGrid: grid, interact: true};
    let session = {};
    const visit = patch => {
      Object.assign(view, patch);
      const out = stepWallTownVisit(session, {world: visitWorld, view, seconds: 300}, 1 / 60);
      session = out.state;
      for (const choice of out.choices) visitWorld = applyEffects(visitWorld, choice).world;
      return out;
    };
    assert.equal(visit({}).requests[0].id, 'ratchet/gate');
    visit({interact: false, jobEvents: [{type: 'talkChoice', scene: 'ratchet/gate', id: 'tag'}]});
    assert.equal(visitWorld.scrap, 5); assert.deepEqual(session.tag, {hung: true});
    assert.equal(visit({}).choices.length, 0, 'one tag payment per visit');
    const before = JSON.stringify(visitWorld);
    const ma = wallTownSchedule(town).find(row => row.id === 'ma-clutch');
    const greeted = peoplePart.step({...peoplePart.begin(), townVisit: session}, {world: visitWorld, seed: 1, seconds: 300,
      view: {...view, interact: true, jobEvents: [], fighter: {position: ma.target}}}, 1 / 60);
    assert.equal(greeted.requests.find(row => row.type === 'talk')?.id, 'ratchet/greet/ma-clutch');
    assert.equal(greeted.requests[0].scene.lines[0].words, "Sit down wherever you like. It's fizz or pie, and the pie has got something in it today. Don't ask me what.");
    assert.equal(greeted.state.cast.find(row => row.id === 'ma-clutch').task, 'stand', 'speaker faces driver');
    assert.equal(JSON.stringify(visitWorld), before, 'greeting changes no world state');
    const eightCars = peoplePart.step({...peoplePart.begin(), townVisit: session}, {world: visitWorld, seed: 1, seconds: 300,
      view: {...view, interact: false, jobEvents: [], actors: Array.from({length: 8}, (_, i) => ({id: 'car-' + i})), fighter: {position: ma.target}}}, 1 / 60);
    assert.ok(eightCars.state.cast.filter(row => WALL_TOWN_PEOPLE.some(town => town.id === row.id)).length <= TOWN_PEOPLE_LIMIT, 'eight cars do not raise the town people budget');
    visit({partOfDay: 'dusk', interact: true, jobEvents: []});
    const returned = visit({interact: false, jobEvents: [{type: 'talkChoice', scene: 'ratchet/return', id: 'return'}]});
    assert.equal(session.tag, null); assert.equal(visitWorld.scrap, 5, 'tag is returned, not refunded');
    assert.ok(returned.events.some(row => row.cue === WALL_TOWN_CUES.returned));
    assert.equal(returned.requests[0].scene.lines[0].words, "That makes eleven in and eleven out, so I'll be able to sleep tonight.");
    session = {tag: {hung: true}, admitted: true};
    assert.ok(visit({partOfDay: 'dark', fighter: {position: world(108, -16)}, jobEvents: []}).requests.some(row => row.type === 'threadFootPosition'));
    assert.equal(session.escort.id, 'ratchet-lamp-guard');
    let walked = world(108, -16), escort = {tag: {hung: true}, admitted: true}, elapsed = 0;
    while (elapsed < 180) {
      const out = stepWallTownVisit(escort, {world: visitWorld, seconds: DARK_START + elapsed,
        view: {...view, fighter: {position: walked}, partOfDay: 'dark', jobEvents: []}}, .1);
      escort = out.state;
      const moved = out.requests.find(row => row.type === 'threadFootPosition');
      if (moved) { assert.ok(near(walked, moved.place) <= .280001, 'escort walks, never teleports'); walked = moved.place; }
      if (out.events.some(row => row.type === 'wallTownWalkedOut')) break;
      elapsed += .1;
    }
    assert.ok(elapsed < 180, `escort actually reaches the outside of the gate: ${walked.x - origin.x},${walked.z - origin.z},y=${walked.y},leg=${escort.escort?.leg}`);
    assert.equal(escort.tag, null); assert.ok(walked.x < origin.x - 48);
    session = {};
    const refused = visit({partOfDay: 'day', interact: true, wallTownCargo: {}, fighter: {position: gate}});
    assert.equal(refused.requests[0].scene.lines[0].words, "I'm not letting you in with nothing to sell. This is a market, and nobody comes here just to look round.");
    session = {};
    assert.ok(visit({interact: false, fighter: {position: world(108, -16)}}).state.escort, 'empty basket walked out');
    session = {};
    assert.ok(!visit({interact: true, wallTownCargo: {eggs: 1}, fighter: {position: gate}}).state.tag, 'offer alone does not grant a tag');

    let open = beginOpenLand({id: 'ratchet-wait', open: {world: visitWorld, dayClock: true}});
    open.daySeconds = 300;
    open.parts.people = {...peoplePart.begin(), townVisit: {talk: 'ratchet/gate'}};
    const waitView = {...view, fighter: {position: gate}, partOfDay: 'day', interact: false,
      jobEvents: [{type: 'talkChoice', scene: 'ratchet/gate', id: 'wait'}]};
    open = stepOpenLand(open, waitView, 0, [peoplePart]).open;
    assert.equal(open.partOfDay, 'dusk'); assert.equal(open.daySeconds, DUSK_START);
    open.daySeconds = DARK_START;
    open.parts.people = {...peoplePart.begin(), townVisit: {talk: 'ratchet/wait'}};
    const tunnel = {...town.spots['tunnel-door-1'], y: town.floor - 4};
    open = stepOpenLand(open, {...waitView, fighter: {position: tunnel}, jobEvents: [{type: 'talkChoice', scene: 'ratchet/wait', id: 'wait'}]}, 0, [peoplePart]).open;
    // A wait in the dark gives no fresh dawn: the day stays at dark and the night stays the same.
    assert.equal(open.daySeconds, DARK_START, 'a dark wait never runs the clock back to dawn');
    assert.notEqual(open.partOfDay, 'dawn');
    assert.equal(open.world.ledger.night, visitWorld.ledger.night, 'waiting grants no hearth banking');
    assert.ok(!Object.hasOwn(open.world.open, 'townVisit'), 'tag is never saved');
  });
} finally { release(); }
assert.equal(scablandsGroundEdit.siteGround, null);
assert.equal(getScablandsSiteInteriors().length, 0);

// Exercise the actual outing adapter, not just the builder's optional argument.
for (const flags of [[], ['under-the-wall'], ['home-ground'], ['under-the-wall', 'home-ground']]) {
  const duel = new Duel({seed: 42});
  duel.featureFlags = {enabled: name => name === 'story-choices' || flags.includes(name)};
  duel.state.wastelandGateDiscovered = true;
  assert.ok(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'ratchet-check',
    steps: [{kind: 'roam'}], open: {world: sampleWorld('first-night')}}}));
  assert.equal(!!duel.state.arena.worldJob.wallTown, flags.length === 2, 'both switches gate the installed town');
  if (flags.length !== 2) assert.deepEqual(scablandsGroundEdit.siteGround.toSave(), baseline);
}
// A normal event tears down the outing's lease without reading a player profile.
const climbRuns = [30, 60, 144].map(fps => {
  const game = new Duel({seed: 42});
  game.featureFlags = {enabled: name => ['story-choices', 'home-ground', 'under-the-wall', 'combat-armor', 'on-foot'].includes(name)};
  game.state.wastelandGateDiscovered = true;
  game.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'climb-check',
    steps: [{kind: 'roam'}], open: {world: sampleWorld('first-night')}}});
  const state = game.state, ground = state.arena.worldJob.wallTown;
  const p = ground.climbs.find(link => link.id === 'children-ladder').from;
  Object.assign(state, {status: 'racing', paused: false, onFoot: true, fighterInput: {forward: true},
    footTransition: {heldSeconds: 0, needsRelease: false, fighterStepRemainder: 0}});
  state.input.interact = true;
  state.fighter = createFighter(game.course, state, {...game.course.nearest(p.x, p.z), height: p.y, yaw: Math.PI});
  let count = 0;
  game.emit = event => { if (event.arenaTell?.id === 'deck-climb') count++; };
  for (let frame = 0; frame < fps / 2; frame++) stepFootTransition(game, 1 / fps);
  assert.equal(count, 1, 'held interaction climbs only once');
  assert.equal(state.fighter.steps, 60);
  const {x, y, z} = state.fighter;
  return {x, y, z};
});
assert.deepEqual(climbRuns[1], climbRuns[0], 'moving climb repeats at 30 and 60 FPS');
assert.deepEqual(climbRuns[2], climbRuns[0], 'moving climb repeats at 30 and 144 FPS');

const duel = new Duel({seed: 42});
duel.featureFlags = {enabled: () => false};
duel.state.wastelandGateDiscovered = true;
duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', job: {id: 'plain', steps: [{kind: 'roam'}]}});

if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log(`test-under-the-wall: passed; ${walks} production walks, ${climbs} hatch climbs, 15 rooms, 16 closed buildings, off-state exact.`);
