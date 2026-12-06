import assert from 'node:assert/strict';
import {applyChoice} from '../src/story/ledger.js';
import {newWorld} from '../src/world/open/open-record.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {night5Job} from '../src/world/jobs/night-5.js';
import {chooseNight5, createNight5, night5Midnight, seeNight5Lights} from '../src/world/jobs/night-5-rule.js';
import {enterLastNight} from '../src/world/jobs/night-5-last.js';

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
  assert.ok(short.state.ledger.marks.includes('cinder-last-reserve'));
  assert.deepEqual(rich.steps.slice(0, 4), ['last-stand', 'last-road', 'last-town', 'his-fire']);
  assert.deepEqual(plain.steps.slice(0, 4), ['last-stand', 'last-town', 'last-road', 'his-fire']);
  assert.ok(rich.cues.includes('story.furnace.doors'));
  assert.equal(short.cues.filter(cue => cue === 'story.hearth.out').length, 1);
  assert.deepEqual(rich, drive({effects: allies}), 'both fights and dawn replay from the same seed');
  assert.equal(drive({effects: [...allies, mark('school-fire-long-cold')], shared: true}).state.lastNight.ending, 'shared-fire');
  const paid = drive({effects: [mark('paid-ash-toll'), mark('paid-over-wall')], bill: 'pay-for-peace'});
  assert.equal(paid.state.lastNight.ending, 'cold-town');
  assert.ok(!paid.steps.includes('last-road') && !paid.steps.includes('last-town'));
  assert.equal(paid.state.ledger.night, 6);
}

console.log('Night 5 last: both job routes, four endings, furnace, reserve road and midnight heat passed.');
