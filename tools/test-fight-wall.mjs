import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {Duel} from '../src/game.js';
import {worldReturnNotice} from '../src/screen-hud.js';
import {RUNAWAY_PLACES} from '../src/world/open/content/runaway-places.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {newWorld} from '../src/world/open/open-record.js';
import {MISSION_KINDS} from '../src/world/open/content/mission-kinds.js';

const kind = MISSION_KINDS.defend;
const at = (x, z) => ({x, y: 0, z});
const mission = {id: 'runaway/the-wall-fight', minutes: 2,
  rule: {drivenOutEndsIt: 2, weapons: ['brand', 'hand-flamer']}};

function stand(positions = [at(0, 1), at(0, 2), at(3, 3)]) {
  const route = {at: at(0, -8), entries: positions};
  const fighter = {position: at(0, 0), health: 100, yaw: 0};
  const view = {onFoot: true, fighter, difficulty: 'medium', missionHeightAt: () => 0,
    actors: positions.map((position, index) => ({position, id: mission.id + '/' + index}))};
  let {state} = kind.begin(mission, route, view);
  return {view, fighter, step(input = {}, dt = 0) {
    const next = kind.step(mission, state, {...view, ...input}, dt);
    state = next.state;
    return next;
  }};
}

test('searchers walk and wind up before the shared Medium blow', () => {
  const standAtWall = stand();
  const first = standAtWall.step();
  assert.equal(first.state.fight.men[mission.id + '/0'].kind, 'ash-searcher');
  assert(first.requests.some(row => row.type === 'moveBrandAsh' && row.id === mission.id + '/1'));
  assert(first.events.some(row => row.type === 'footStrikeWindup' && row.cue === 'arena.tell'));
  assert(!first.events.some(row => row.type === 'footPlayerHit'));
  const landed = standAtWall.step({}, .5);
  assert(landed.events.some(row => row.type === 'footPlayerHit' && row.position.x === 0));
  assert.equal(landed.requests.find(row => row.type === 'footFightHealth').health, 74);
});

test('a hot brand hit takes health and its second hit sends the man back out', () => {
  const standAtWall = stand();
  const first = standAtWall.step({brandSwing: true});
  assert.equal(first.events.find(row => row.type === 'footEnemyHit').health, 20);
  assert.equal(first.requests.some(row => row.type === 'retreatMissionFighter'), false);
  const second = standAtWall.step({brandSwing: true}, .6);
  assert.equal(second.outcome, null);
  assert.deepEqual(second.requests.find(row => row.type === 'retreatMissionFighter')?.to, {x: 0, y: 0, z: 1});
});

test('one hit chooses one man, and two flamed men end the stand and send the rest away', () => {
  const standAtWall = stand([at(0, 1), at(1, 1), at(-2, 0)]);
  const strike = standAtWall.step({brandSwing: true});
  assert.equal(strike.events.filter(row => row.type === 'footEnemyHit').length, 1);
  const [first, second] = standAtWall.view.actors;
  const warm = standAtWall.step({handFlamerHits:[first.id]}, .25);
  assert.equal(warm.state.fight.men[first.id].health,10);
  const burned = standAtWall.step({handFlamerHits:[first.id]}, .25);
  assert.equal(burned.outcome, null);
  assert.equal(burned.requests.find(row => row.type === 'retreatMissionFighter')?.id, first.id);
  const won = standAtWall.step({handFlamerHits: [second.id]}, 1);
  assert.equal(won.outcome, 'won');
  assert(kind.end(mission, won.state)[0].retreatTo);
});

test('the shared knockout event loses to the authored story, as do boarding and time', () => {
  const standAtWall = stand();
  standAtWall.fighter.health = 10;
  standAtWall.step();
  const lost = standAtWall.step({}, .5);
  assert(lost.events.some(row => row.type === 'footKnockout'));
  assert.equal(lost.outcome, 'lost');
  assert.equal(stand().step({onFoot: false}).outcome, 'lost');
  assert.equal(stand().step({}, 120).outcome, 'lost');
});

test('the old fixed damage request is absent from the mission and arena', () => {
  for (const name of ['../src/world/open/content/mission-kinds.js', '../src/arena/modes/world-job.js'])
    assert.doesNotMatch(readFileSync(new URL(name, import.meta.url), 'utf8'), /missionAsh/);
});

function startWestGap() {
  const world = applyEffects(newWorld({night: 3, seed: 37}), {id: 'test/stand', effects: [
    {type: 'thread', id: 'runaway', to: 'wall-fight'},
  ]}).world;
  const duel = new Duel({seed: 37, featureFlags: {enabled: id => ['hidden-road', 'crew-gear', 'story-choices'].includes(id)}});
  duel.state.wastelandGateDiscovered = true;
  const footStart = {...RUNAWAY_PLACES['west-entry'], heading: 0};
  const carStart = {...RUNAWAY_PLACES.gate, heading: 0};
  const job = {id: 'open-roam', startsAtOnce: true, open: {world}, steps: [{kind: 'roam', footStart, carStart}]};
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42',
    cpuDifficulty: 'medium', opponents: [], job}));
  return duel;
}

test('the real west-gap stand shows the wind-up before a knockout and Runaway is taken', () => {
  const duel = startWestGap();
  const arena = duel.state.arena.worldJob;
  const cues = [];
  duel.onChange((_state, event) => { if (event.arenaTell?.cue) cues.push(event.arenaTell.cue); });
  duel.step(1 / 60);
  assert.equal(arena.actors.filter(actor => actor.footFightKind === 'ash-searcher').length, 4);
  const searcher = arena.actors.find(actor => actor.footFightKind === 'ash-searcher');
  const start = {x: searcher.x, z: searcher.z};
  for (let i = 0; i < 900 && !duel.state.fighter.knockedDown; i++) duel.step(1 / 60);
  assert(Math.hypot(searcher.x - start.x, searcher.z - start.z) > 1);
  assert(cues.includes('arena.tell') && cues.includes('night.lamp.strike'));
  assert(cues.indexOf('arena.tell') < cues.indexOf('night.lamp.strike'));
  assert(duel.state.fighter.knockedDown);
  assert.equal(worldReturnNotice(duel.state), 'You are knocked out.');
  duel.step(1 / 60);
  assert.equal(arena.open.world.open.threads.runaway.end, 'taken');
});


test('the real west-gap flamer drives out two men and the whole group walks home', () => {
  const duel = startWestGap();
  const arena = duel.state.arena.worldJob;
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const searchers = () => arena.actors.filter(actor => actor.footFightKind === 'ash-searcher');
  let target;
  for (let i = 0; i < 900 && !arena.open.world.open.threads.runaway.end; i++) {
    const fighter = duel.state.fighter;
    const nearest = target && !target.missionRetreat ? target : searchers().filter(actor => !actor.missionRetreat)
      .sort((a, b) => gap(a, fighter) - gap(b, fighter))[0];
    if (nearest) {
      target=nearest;
      const yaw = Math.atan2(nearest.x - fighter.x, nearest.z - fighter.z);
      const turn = Math.atan2(Math.sin(fighter.yaw - yaw), Math.cos(fighter.yaw - yaw));
      duel.setFighterInput({lookX: turn / .0022, lookY: fighter.pitch / .0022, fire: gap(nearest, fighter) < 6, back: gap(nearest, fighter) < 2.8});
    }
    duel.step(1 / 60);
  }
  assert.equal(arena.open.world.open.threads.runaway.end, 'kept',JSON.stringify(searchers().map(a=>[a.id,a.health,!!a.missionRetreat])));
  assert.equal(searchers().length, 4);
  assert(searchers().every(actor => !actor.knockedDown && actor.missionRetreat === actor.missionHome));
  duel.setFighterInput({fire: false});
  for (let i = 0; i < 1200 && searchers().length; i++) duel.step(1 / 60);
  assert.equal(searchers().length, 0, 'Every retreat reaches an entry and leaves the world');
});
