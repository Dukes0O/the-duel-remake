import assert from 'node:assert/strict';
import {stunActor} from './taser-contact-fixture.mjs';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {stepWorldJob} from '../src/arena/modes/world-job.js';
import {createStoryPeople} from '../src/world/jobs/story-people.js';
import {worldReturnNotice} from '../src/screen-hud.js';
import {MISSION_KINDS} from '../src/world/open/content/mission-kinds.js';
import {playStand, startWestGap} from './fight-wall-balance.mjs';

const kind = MISSION_KINDS.defend;
const at = (x, z) => ({x, y: 0, z});
const mission = {id: 'runaway/the-wall-fight', minutes: 2,
  rule: {drivenOutEndsIt: 2, weapons: ['brand', 'hand-flamer']}};

function stand(positions = [at(0, 1), at(0, 2), at(3, 3)], difficulty = 'medium') {
  const route = {at: at(0, -8), entries: positions};
  const fighter = {position: at(0, 0), health: 100, yaw: 0};
  const view = {onFoot: true, fighter, difficulty, missionHeightAt: () => 0,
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
  assert.equal(landed.requests.find(row => row.type === 'footFightHealth').health, 79.2);
});

test('the stand uses the shared damage and recovery at each difficulty', () => {
  for (const [difficulty, damage, recovery] of [['easy', 17.6, 1.05], ['medium', 20.8, .72], ['hard', 21.6, .55]]) {
    const defence = stand([at(0, 1)], difficulty);
    assert(defence.step().events.some(event => event.type === 'footStrikeWindup'), difficulty);
    assert.equal(defence.step({}, .5).requests.find(row => row.type === 'footFightHealth')?.health, 100 - damage, difficulty);
    assert(!defence.step({}, recovery - .01).events.some(event => event.type === 'footStrikeWindup'), difficulty);
    assert(defence.step({}, .02).events.some(event => event.type === 'footStrikeWindup'), difficulty);
  }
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

test('the old fixed damage request is absent from the mission, arena and balance driver', () => {
  for (const name of ['../src/world/open/content/mission-kinds.js', '../src/arena/modes/world-job.js', './fight-wall-balance.mjs'])
    assert.doesNotMatch(readFileSync(new URL(name, import.meta.url), 'utf8'), /missionAsh/);
});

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


test('a searcher in the open stand cannot hit until the stun expires', () => {
  const duel=startWestGap({belt:true}), state=duel.state, world=state.arena.worldJob;
  duel.step(1/60); duel.step(1/60);
  const f=state.fighter, foe=world.actors.find(a=>a.footFightKind==='ash-searcher');
  Object.assign(foe,{x:f.x,y:f.y,z:f.z+1,approachTarget:null});
  const man=()=>world.open.parts.missions.active.state.fight.men[foe.id];
  man().strike=.01;
  const hp=f.health, health=foe.health, until=stunActor(duel,foe);
  for(const elapsed of [0,1,2,2.999]) {
    state.stageTimeSec=until-3+elapsed;
    stepWorldJob(duel,.25);
    assert.equal(man().strike,null); assert(!man().ash);
    assert.equal(f.health,hp); assert.equal(foe.health,health);
  }
  state.stageTimeSec=until;
  stepWorldJob(duel,.01);
  assert(man().strike>0);
  stepWorldJob(duel,.5);
  assert(f.health<hp); assert.equal(foe.health,health);
});

test('a hot brand in the open stand only injures the bystander when it misses the searcher', () => {
  for(const enemyInReach of [true,false]) {
    const duel=startWestGap({belt:true,peopleHarm:true}), state=duel.state, world=state.arena.worldJob;
    for(let i=0;i<25;i++) duel.step(1/30);
    const f=state.fighter, foe=world.actors.find(a=>a.footFightKind==='ash-searcher');
    f.yaw=0;
    Object.assign(foe,{x:f.x,y:f.y,z:f.z+(enemyInReach?1.25:5),approachTarget:null});
    const [friend]=createStoryPeople([{id:'tin-cook',position:{x:f.x+.55,y:f.y,z:f.z+.85}}]);
    world.storyPeople=[friend];
    const hitPoints=()=>world.open.parts.missions.active.state.fight.men[foe.id].health;
    const hits=[], hp=hitPoints();
    duel.onChange((_,e)=>{if(e.personInjured) hits.push(e.personInjured);});
    duel.setFighterInput({fire:true});
    duel.step(1/30);
    if(enemyInReach) {
      assert(hitPoints()>0 && hitPoints()<hp,'the actual stand registered a nonlethal brand hit');
      assert.deepEqual(hits,[]);
      assert.equal(world.open.world.open.peopleHarm?.people['tin-cook'],undefined);
    } else {
      assert.equal(hitPoints(),hp);
      assert.deepEqual(hits.map(e=>[e.personId,e.item,e.damage]),[['tin-cook','burning-brand',20]]);
      assert.equal(world.open.world.open.peopleHarm.people['tin-cook'].health,80);
    }
  }
});

test('six searchers can finish their crowded stand at the west gap', () => {
  const result = playStand(1, 'easy', 6);
  assert(result.won);
  assert(result.swings >= 4, 'the driver uses the brand through the full crowded stand');
});

test('the real west-gap flamer drives out two men and the whole group walks home', () => {
  const duel = startWestGap();
  const arena = duel.state.arena.worldJob;
  const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const searchers = () => arena.actors.filter(actor => actor.footFightKind === 'ash-searcher');
  let target;
  const retreats = [];
  const strikeCues = [];
  duel.onChange((_state, event) => {
    if (event.fightImpact?.cause === 'hand-flamer') retreats.push(event.fightImpact);
    if (event.arenaTell?.cue === 'night.lamp.strike') strikeCues.push(event.arenaTell);
  });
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
  assert.equal(retreats.length, 2, 'one impact accompanies each flamer retreat');
  for (const retreat of retreats) {
    assert.equal(retreat.kind, 'brand', 'the flamer uses the same non-fall impact as the brand');
    assert(strikeCues.some(cue => cue.id === retreat.id && cue.position.x === retreat.position.x &&
      cue.position.z === retreat.position.z), 'the retreat cue plays at the retreating searcher');
  }
  assert(searchers().every(actor => !actor.knockedDown && actor.missionRetreat === actor.missionHome));
  duel.setFighterInput({fire: false});
  for (let i = 0; i < 1200 && searchers().length; i++) duel.step(1 / 60);
  assert.equal(searchers().length, 0, 'Every retreat reaches an entry and leaves the world');
});
