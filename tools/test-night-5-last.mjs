import assert from 'node:assert/strict';
import {applyChoice, bankHearth, createLedger} from '../src/story/ledger.js';
import {replayTelling} from '../src/story/ledger-replay.js';
import {brazierSpotsFor} from '../src/world/ember-pot.js';
import {newWorld} from '../src/world/open/open-record.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {night5Job} from '../src/world/jobs/night-5.js';
import {chooseNight5, createNight5, night5Midnight, seeNight5Lights} from '../src/world/jobs/night-5-rule.js';
import {stepTownRaid} from '../src/world/jobs/town-raid-rule.js';
import {chooseLastNightEnding, decideLastNight, finishLastNight, startLastNight} from '../src/world/jobs/night-5-last-rule.js';
import {enterLastNight, night5RoadBattle, night5TownBattle} from '../src/world/jobs/night-5-last.js';

const mark = id => ({type: 'mark', id});
const word = (person, set) => ({type: 'word', person, set});
const allies = [word('walkers', 'Friendly'), word('deck-folk', 'Sworn'), mark('ships-watch'), mark('dot-pies')];

function drive({effects = [], embers = 2, standing = 'stand-on-road', bill = 'refuse-last-toll', shared = false,
    fire = 'leave-his-fire', surround = false} = {}) {
  const start = newWorld({night: 5, seed: 45, embers});
  const {ledger} = applyChoice(start.ledger, {id: 'last-night-test', effects});
  const world = {...start, ledger};
  const definition = night5Job(45, {world});
  const live = {definition, job: createJob(definition), actors: []};
  let chapter = createNight5(world);
  if (shared) {
    chapter = chooseNight5(chapter, 'give-boy-ember');
    chapter = chooseNight5(chapter, 'borrow-dot');
    chapter = seeNight5Lights(chooseNight5(chapter, 'accept-parley'));
    chapter = chooseNight5(chapter, 'invite-smoke');
  }
  live.chapter = enterLastNight(night5Midnight(chapter), live.job);
  const steps = [], events = [], cues = [];
  let budget = 900;
  while (!live.job.done && budget-- > 0) {
    const previous = live.job.stepIndex;
    const row = live.job.steps[previous], progress = live.job.stepState, view = {};
    if (!steps.includes(row.id)) steps.push(row.id);
    if (row.id === 'last-picture' && row.potOnSeat) assert.deepEqual(brazierSpotsFor(row), []);
    if (row.kind === 'talk' && progress.screen) {
      if (progress.screen.phase === 'options') {
        const answer = {'last-stand': standing, 'last-bill': bill, 'his-fire': fire,
          'cold-surround': 'hand-down-last-lump'}[row.id];
        assert.ok(answer, 'fixture choice for ' + row.id);
        view.talkAction = {type: 'select', index: row.scene.choices.findIndex(choice => choice.id === answer)};
      } else view.talkAction = {type: 'advance'};
    }
    if (row.kind === 'escort') {
      const end = row.path.at(-1).position;
      live.actors = [{id: 'big-bess', position: end, pathIndex: row.path.length - 1, atDestination: true, health: row.actor.health},
        {id: 'old-smoke-furnace', health: 0, position: row.path.at(-2).position, heading: 1.5}];
      view.actors = live.actors;
    }
    if (row.kind === 'night-5-escape') {
      view.carPosition = row.path[progress.reached ?? 0].position;
      view.speedKmh = 20;
      view.combatWrecking = surround;
    }
    const job = stepJob(live.job, view, 1);
    events.push(...job.events);
    definition.chapterLifecycle.advance(live, previous, job);
    cues.push(...job.requests.filter(row => row.type === 'chapterCue').map(row => row.cue));
    live.job = job;
  }
  assert.ok(live.job.done, 'finished from ' + live.job.steps[live.job.stepIndex]?.id);
  assert.ok(live.chapter.completed);
  return {steps, cues, events, state: live.chapter};
}

{
  const rich = drive({effects: allies});
  const plain = drive({standing: 'stand-in-town'});
  const short = drive({embers: 1, surround: true});
  assert.equal(rich.state.lastNight.coldAtMidnight, false);
  assert.equal(rich.state.midnight.hearth.burned, 2);
  assert.equal(rich.state.lastNight.ending, 'friends', 'a full hearth holds with an empty store');
  assert.equal(plain.state.midnight.hearth.burned, 2);
  assert.equal(plain.state.lastNight.ending, 'alone', 'two embers keep a lone hearth lit even with an empty store');
  assert.equal(short.state.midnight.hearth.burned, 1);
  assert.equal(short.state.lastNight.ending, 'cold-town', 'a one-short hearth is cold by dawn');
  assert.equal(short.state.lastNight.potHandedDown, true);
  assert.ok(short.steps.includes('cold-breakout'), 'there is still a road to drive after the surround');
  assert.ok(short.state.ledger.marks.includes('cinder-last-reserve'));
  assert.deepEqual(rich.steps.slice(0, 4), ['last-stand', 'last-road', 'last-town', 'his-fire']);
  assert.deepEqual(plain.steps.slice(0, 4), ['last-stand', 'last-town', 'last-road', 'his-fire']);
  assert.ok(rich.cues.includes('story.furnace.doors'));
  const news = rich.state.ledger.history.filter(row => row.type === 'read' && row.choiceId === 'night-5/who-stood-with-us');
  assert.ok(news.some(row => row.fact === 'mark' && row.key === 'ships-watch'));
  assert.ok(news.some(row => row.fact === 'word' && row.key === 'walkers'));
  assert.equal(short.cues.filter(cue => cue === 'story.hearth.out').length, 1);
  assert.deepEqual(rich, drive({effects: allies}), 'both fights and dawn replay from the same seed');
  assert.equal(drive({effects: [...allies, mark('school-fire-long-cold')], shared: true}).state.lastNight.ending, 'shared-fire');
  const passage = drive({effects: [mark('tunnel-open')]});
  assert.ok(passage.steps.includes('last-tunnel') && passage.cues.includes('night.whistle'));
  const blocked = drive({effects: [mark('tunnel-open'), mark('ash-men-know-tunnel')]});
  assert.ok(blocked.steps.includes('last-tunnel') && blocked.cues.includes('world.ashmen.horn'));
  const paid = drive({effects: [mark('paid-ash-toll'), mark('paid-over-wall')], bill: 'pay-for-peace'});
  assert.equal(paid.state.lastNight.ending, 'cold-town');
  assert.deepEqual(paid.steps.slice(0, 2), ['last-bill-walk', 'last-bill']);
  assert.ok(!paid.steps.includes('last-road') && !paid.steps.includes('last-town'));
  assert.equal(paid.state.ledger.night, 6);
  for (const [effects, haven] of [[[word('walkers', 'Friendly')], 'walkers'], [[mark('dot-pies')], 'dot'],
      [[word('deck-folk', 'Friendly')], 'ships'], [[], 'yard']]) {
    const delivery = drive({effects, embers: 1});
    assert.equal(delivery.state.lastNight.coldRoad, haven);
    assert.deepEqual(delivery.steps.slice(-2), ['cold-road', 'cold-arrive'], 'the last lump can be driven to ' + haven);
  }
}

{
  const start = newWorld({seed: 51, night: 5, embers: 2});
  const {ledger} = applyChoice(start.ledger, {id: 'last-night-tower-test', effects: [
    {type: 'made', id: 'tower-wash'}, mark('tower-wash/keeper/rell'), mark('ash-raid-lamp/4/pump'),
  ]});
  const player = {onFoot: true, fighter: {position: {x: 6100, y: 0, z: 0}, health: 100}};
  const battle = (world, asked) => night5TownBattle(decideLastNight(startLastNight(
    night5Midnight(chooseNight5(createNight5(world), 'invite-boy', asked))), 'stand-in-town'));
  const asked = battle({...start, ledger}, ['smoke-knows']);
  const first = stepTownRaid(asked, {}, player, 0);
  const foe = first.requests.find(row => row.type === 'spawnBrandAsh');
  assert.notEqual(first.state.roster[foe.id].side, asked.tower.side, 'the surviving watch tower blocks its side');
  assert.equal(first.state.lamps.pump, true);
  const pump = asked.places.find(row => row.id === 'pump');
  const drop = (step, state, target) => {
    const place = target.position;
    const actor = {id: foe.id, position: {...place}, health: 40};
    const man = state.brandAsh.men[foe.id];
    man.ash = {remaining: .01, flightSeconds: 1, from: place, position: place, targetId: target.id};
    return stepTownRaid(step, state, {...player, ashMen: [actor]}, .1);
  };
  const relit = drop(asked, first.state, pump);
  assert.equal(relit.state.lamps.pump, true, 'the boy relights the pump after the first sack');
  assert.ok(relit.requests.some(row => row.type === 'lastStoryMove' && row.id === 'clinkers-boy'));
  assert.equal(relit.state.boyActed, true);
  const lostPump = drop(asked, relit.state, pump);
  assert.equal(lostPump.state.lamps.pump, false, 'the boy relights it once');

  const ordered = battle({...start, ledger}, []);
  const opened = stepTownRaid(ordered, {}, player, 0);
  assert.ok(opened.events.some(row => row.id === 'boy-gate'));
  assert.ok(opened.requests.some(row => row.type === 'lastStoryMove' && row.place.id === 'last-west-gate'));

  const road = night5RoadBattle(decideLastNight(startLastNight(night5Midnight(createNight5(start))), 'stand-in-town'));
  const escort = createJob({steps: [{...road, then: 'done'}]});
  const atStart = {id: road.actor.id, position: road.actor.start.position, pathIndex: 1,
    pathProgress: 1 / (road.path.length - 1), health: road.actor.health};
  assert.equal(stepJob(escort, {actors: [atStart]}, .01).done, false, 'the damaged escort cannot arrive on its first tick');

  const high = drop(asked, first.state, asked.hearth);
  assert.equal(high.state.hearthSmothered, false, 'a full hearth takes two sacks');
  assert.equal(drop(asked, high.state, asked.hearth).state.hearthSmothered, true);
  const low = {...asked, lastNight: {...asked.lastNight, hearthLow: true}};
  const oneSack = drop(low, stepTownRaid(low, {}, player, 0).state, low.hearth);
  assert.equal(oneSack.state.hearthSmothered, true, 'half the ash puts out a hearth burning one short');
}

{
  const dayFour = createLedger({seed: 45, night: 4, embers: 7});
  const version = effects => bankHearth(applyChoice(dayFour, {id: 'test-day-four-watch', effects}).ledger).ledger;
  const watched = version([mark('ships-watch')]), changed = version([]);
  const opened = newWorld({night: 5, seed: 45});
  const midnight = night5Midnight(createNight5({...opened, ledger: watched}));
  const state = finishLastNight(chooseLastNightEnding(startLastNight(midnight)));
  assert.ok(replayTelling(state.ledger, changed, 4).ledger.toldBeforeChange.includes(5),
    'a past telling changes what the night read, while the saved Night 5 ending remains');
}

console.log('Night 5 last: both job routes, four endings, furnace, reserve road and midnight heat passed.');
