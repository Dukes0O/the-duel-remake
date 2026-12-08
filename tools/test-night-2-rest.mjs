import assert from 'node:assert/strict';
import {stunActor} from './taser-contact-fixture.mjs';
import test from 'node:test';
import {alleyRouteSearch} from '../src/world/jobs/brand-sites.js';
import {FOOT_GRADE} from '../src/world/scablands-movers.js';
import {applyArmorDamage} from '../src/combat-armor.js';
import {stepWorldJob} from '../src/arena/modes/world-job.js';
import {Duel} from '../src/game.js';
import {heldFootItem} from '../src/onfoot-weapons.js';
import {createLedger} from '../src/story/ledger.js';
import {beginLedger, savedLedger} from '../src/story/ledger-save.js';
import {NIGHT_2_EFFECTS} from '../src/story/scenes/night-2.js';
import {pushOutOfSolids} from '../src/world/scablands-solids.js';
import * as fight from '../src/world/jobs/foot-fight-rule.js';
import {settleNight2Knockout} from '../src/world/jobs/night-2-fight.js';
import {NIGHT_2_PURSUER, night2Job, night2Opening, recordNight2} from '../src/world/jobs/night-2.js';
import {NIGHT_2_SITES as sites} from '../src/world/jobs/night-2-sites.js';

const seed = 8;
const tick = 1 / 60;
const stage = world => world.job.steps[world.job.stepIndex].id;

function startAt(id, {belt = false, saved = null} = {}) {
  const duel = new Duel({seed, featureFlags: {enabled: name =>
    ['story-choices', 'crew-gear', 'hidden-road', 'road-riders'].includes(name) || belt && name === 'belt'}});
  duel.state.wastelandGateDiscovered = true;
  const job = night2Job(seed, {washFight: true, saved});
  job.steps = job.steps.slice(job.steps.findIndex(step => step.id === id));
  Object.assign(job.steps[0], id === 'wash-fight'
    ? {carStart: {...sites.washApproach.position, heading: 0}}
    : {carStart: sites.car, footStart: sites.storeApproach.position});
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', opponents: [], job}));
  return {duel, world: duel.state.arena.worldJob};
}

for (const id of ['chase', 'wash-fight']) for (const belt of [false, true]) {
  test(`${id} lends a usable hand flamer on entry and from a memory reload (belt ${belt})`, () => {
    const profile = beginLedger({}, night2Opening(seed)).profile;
    const memory = new Map([['profile', JSON.stringify(profile)]]);
    // Reload the story opening and enter the same authored step through the
    // normal world-job initializer. In-progress fights do not have save points.
    for (const saved of [null, savedLedger(JSON.parse(memory.get('profile')))]) {
      const {duel, world} = startAt(id, {belt, saved});
      assert.equal(stage(world), id);
      if (id === 'wash-fight') {
        assert.equal(duel.state.crewId, 'rook', 'The seated driver keeps their crew');
        assert.equal(world.activeLoan, null, 'The foot loan starts as the fighter leaves the car');
        duel.setInput({interact: true});
        for (let i = 0; i < 100 && !duel.state.onFoot; i++) duel.step(tick);
        duel.setInput({interact: false});
      }
      assert(duel.state.onFoot);
      assert.equal(world.activeLoan, 'cinders-hand-flamer');
      assert.equal(duel.state.footWeapons.selected, 'hand-flamer');
      if (belt) assert.equal(heldFootItem(duel.state)?.id, 'hand-flamer');
      else assert.equal(world.night2.holstered, false);
      duel.step(.5);
      duel.setFighterInput({fire: true});
      duel.step(.1);
      assert(duel.state.fighter.flaming, 'The loan fires with the ordinary trigger');
    }
  });
}

for (const [stageId, kind] of [['scout', 'night-2-scout'], ['chase', 'night-2-pursuer'], ['wash-fight', 'night-2-wash-crew']]) {
  test(stageId + ' fighters stop their attack until the last tick of stun', () => {
    const {duel, world} = startAt(stageId, {belt:true});
    const state = duel.state;
    if (!state.onFoot) {
      duel.setInput({interact:true});
      for (let i=0; i<100 && !state.onFoot; i++) duel.step(tick);
      duel.setInput({interact:false});
    }
    const f=state.fighter, at={x:f.x-1,y:f.y,z:f.z};
    if (stageId==='wash-fight') {
      const rider=state.opponents.find(car=>car.roadRider);
      assert(rider);
      rider.armor=2;
      assert(applyArmorDamage(duel,rider,'crossbow',{owner:'player',amount:1}));
      duel.step(tick);
      // ASH-RIDERS-CLIMB-OUT: the wrecked rider's crew climb out by their own doors and walk clear of the car before they
      // join the fight on foot.
      for (let i=0; i<600 && !world.actors.some(a=>a.footFightKind===kind); i++) duel.step(tick);
    }
    stepWorldJob(duel,tick);
    const foe=world.actors.find(a=>a.footFightKind===kind);
    assert(foe);
    Object.assign(foe,at,{approachTarget:null});
    const man=()=>world.night2.footFight.men[foe.id];
    man().strike=tick;
    const hp=f.health, health=foe.health, until=stunActor(duel,foe);
    for (const elapsed of [0,.75,1.5,2.25,2.999]) {
      state.stageTimeSec=until-3+elapsed;
      stepWorldJob(duel,.25);
      assert.equal(man().strike,null);
      assert(!man().ash);
      assert.equal(f.health,hp); assert.equal(foe.health,health);
    }
    state.stageTimeSec=until;
    stepWorldJob(duel,tick);
    assert(man().strike>0,'the fighter starts a fresh wind-up at expiry');
    stepWorldJob(duel,fight.FOOT_FIGHT_RULE.strikeWindup);
    assert(f.health<hp); assert.equal(foe.health,health);
  });
}

for (const blocked of ['occupied', 'enclosed']) {
  test(`the pursuer starts outside an ${blocked} cell and has a path to the player`, () => {
    const {duel, world} = startAt('reach-store');
    const at = NIGHT_2_PURSUER.from, radius = fight.FOOT_FIGHT_RULE.bodyRadius;
    const wall = (id, dx, dz, halfX, halfZ) => ({id, kind: 'wall', x: at.x + dx, z: at.z + dz,
      base: at.y, halfX, halfZ, height: 2, heading: 0});
    const solids = blocked === 'occupied' ? [wall('middle', 0, 0, .7, .7)] : [
      wall('west', -2, 0, .4, 2.4), wall('east', 2, 0, .4, 2.4),
      wall('north', 0, -2, 2.4, .4), wall('south', 0, 2, 2.4, .4),
    ];
    world.solidGrid.setOpenSolids('pursuer-placement-fixture', solids);
    const grid = world.solidGrid.walking;
    assert.equal(!!pushOutOfSolids(at.x, at.z, radius, grid, at.y).hit, blocked === 'occupied');
    duel.step(tick);
    assert.equal(stage(world), 'chase');
    const foe = world.actors.find(actor => actor.id === NIGHT_2_PURSUER.id);
    assert(foe);
    assert.equal(pushOutOfSolids(foe.x, foe.z, radius, grid, foe.y).hit, null);
    assert(Math.hypot(foe.x - at.x, foe.z - at.z) <= (blocked === 'occupied' ? 2.3 : 4.5),
      'A close eligible cell is used');
    assert(foe.x !== at.x || foe.z !== at.z, 'The first pose already clears the blocker');
    const search = alleyRouteSearch(foe, duel.state.fighter, sites.around, {exact: true, grade: FOOT_GRADE});
    let route = search.next();
    while (!route.done) route = search.next(grid);
    assert(route.value.route.length, 'The ordinary foot-mover search can reach the player from the spawn');
  });
}

const openingChapter = () => ({ledger: createLedger(night2Opening(seed)), journal: []});

test('chase knockout records the same debt and keeps the same stocks as an escape', () => {
  const night2 = openingChapter();
  recordNight2(night2, 'theft', [{type: 'stock', stock: 'embers', by: -2}]);
  const escaped = {...night2, journal: [...night2.journal]};
  recordNight2(escaped, 'escaped', NIGHT_2_EFFECTS.escaped);
  settleNight2Knockout({night2}, {id: 'chase'}, false);
  assert.deepEqual(night2.ledger, escaped.ledger);
  assert.deepEqual(night2.journal, escaped.journal);
  assert.equal(night2.carriedOutcome, 'Dace was gone with the embers by the time we found you.');
});

test('undecided Wash knockout records a defeat without towing an intact car', () => {
  const night2 = openingChapter();
  settleNight2Knockout({night2, riderFight: {}}, {id: 'wash-fight'}, false);
  assert(night2.ledger.marks.includes('wash-fight-not-won'));
  assert(!night2.ledger.marks.includes('wash-car-towed-at-dawn'));
  assert.equal(night2.carriedOutcome, 'We did not drive the riders off at the Wash.');
});

test('the undecided Wash records the lost camp and tow alongside the defeat', () => {
  const night2 = {...openingChapter(), campTaken: true};
  recordNight2(night2, 'wash-camp-taken', NIGHT_2_EFFECTS['wash-camp-taken']);
  settleNight2Knockout({night2, riderFight: {}}, {id: 'wash-fight'}, true);
  assert(night2.ledger.marks.includes('wash-fight-not-won'));
  assert(night2.ledger.marks.includes('wash-car-towed-at-dawn'));
  assert(night2.ledger.marks.includes('wash-camp-taken'));
  assert.equal(night2.carriedOutcome,
    'We did not drive the riders off at the Wash. The Ash Men took the Walkers’ camp.');
});

test('the chase continues without a pursuer if no cell can reach the player', () => {
  const {duel, world} = startAt('reach-store');
  const {x, z, y} = duel.state.fighter;
  // A small closed pocket around the player keeps the reach-store trigger clear.
  const walls = [[-1.2, 0, .2, 1.4], [1.2, 0, .2, 1.4], [0, -1.2, 1.4, .2], [0, 1.2, 1.4, .2]];
  world.solidGrid.setOpenSolids('chase-pocket', walls.map(([dx, dz, halfX, halfZ], i) => ({
    id: 'chase-pocket/' + i, x: x + dx, z: z + dz, base: y, heading: 0, kind: 'wall', halfX, halfZ, height: 2,
  })));
  duel.step(tick);
  assert.equal(stage(world), 'chase');
  assert.equal(world.night2.pursuerHome, null);
  assert(!world.actors.some(actor => actor.id === NIGHT_2_PURSUER.id));
  for (let i = 0; i < 1800 && stage(world) === 'chase'; i++) duel.step(.25);
  assert.equal(stage(world), 'escaped');
});

test('the downed and escaped scenes are the two scout outcomes', () => {
  const outcomes = night2Job(seed).steps.filter(step => step.id.startsWith('scout-')).map(step => step.id);
  assert.deepEqual(outcomes, ['scout-downed', 'scout-escaped']);
});

test('shared warmth heals a standing fighter up to their maximum and leaves a knockout alone', () => {
  const source = {x: 0, y: 0, z: 0};
  const fighter = {position: source, maxHealth: 100};
  assert.equal(fight.warmFootFighter(fighter, 50, [source], undefined, 1), 64);
  assert.equal(fight.warmFootFighter(fighter, 95, [source], undefined, 1), 100);
  assert.equal(fight.warmFootFighter(fighter, 0, [source], undefined, 1), 0);
  assert.equal(fight.warmFootFighter({...fighter, knockedDown: true}, 50, [source], undefined, 1), 50);
});
