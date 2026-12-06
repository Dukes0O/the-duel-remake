import assert from 'node:assert/strict';
import {applyChoice} from '../src/story/ledger.js';
import {night5Gate, night5ParleyMemories, night5Tower} from '../src/story/scenes/night-5.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {night5Job, NIGHT_5_PLACES} from '../src/world/jobs/night-5.js';
import {chooseNight5, createNight5, night5Fires, night5Lenders, night5Midnight,
  seeNight5Lights, warmNight5Hearth} from '../src/world/jobs/night-5-rule.js';
import {newWorld} from '../src/world/open/open-record.js';
import {createStoryPeople} from '../src/world/jobs/story-people.js';
import {allowsCastBody, storyBodyId} from '../src/world/cast.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {scablandsActorHeightAt} from '../src/world/scablands-ground.js';
import {brazierSpotsFor} from '../src/world/ember-pot.js';

const mark = id => ({type: 'mark', id});
const word = (person, set) => ({type: 'word', person, set});
const example = [
  mark('school-fire-one-night'), mark('rule-fire-for-work'), word('walkers', 'Friendly'), word('deck-folk', 'Sworn'),
  ...['night-1-gate-lamp', 'pump', 'forge-yard'].map(id => mark('ash-raid-lamp/4/' + id)),
];
const full = [mark('school-fire-long-cold'), mark('dot-pies'), mark('rule-fire-for-anyone'),
  word('walkers', 'Sworn'), word('deck-folk', 'Sworn')];
const oblige = {type: 'debt', person: 'walkers', id: 'walkers-great-favour', text: 'The Walkers owe you a great favour.'};
function world(effects = [], embers = 2, seed = 37) {
  const opened = newWorld({seed, night: 5, embers});
  return {...opened, ledger: applyChoice(opened.ledger, {id: 'night-5-fixture', effects}).ledger};
}
const marked = (state, id) => state.ledger.marks.includes(id);

function play(opening, decisions, ask) {
  const definition = night5Job(opening.ledger.seed, {world: opening});
  for (const row of definition.steps) {
    if (!row.chapterStage) continue;
    const people = createStoryPeople(row.chapterStage.positions);
    for (const person of people)
      assert.ok(allowsCastBody(person.id, storyBodyId(person.figure ?? person.id)), person.id + ' has a registered body');
  }
  const live = {definition, job: createJob(definition), storyPeople: []};
  definition.chapterLifecycle.begin(live);
  const trace = [];
  const automatic = (row, state) => {
    if (row.kind === 'reach') return {onFoot: true, player: {position: row.place.position}};
    if (row.kind === 'night-5-road') return {carPosition: row.path[state.reached ?? 0].position};
    if (row.actor) return {actors: [{id: row.actor.id, position: row.actor.path.at(-1).position}]};
    return {};
  };
  let budget = 300;
  const askedAtGate = new Set(ask ?? []);
  while (!live.job.done && budget--) {
    const prev = live.job.stepIndex, row = live.job.steps[prev];
    const state = live.job.stepState;
    const view = automatic(row, state);
    if (row.kind === 'talk' && state.screen) {
      if (state.screen.phase === 'options') {
        const asked = row.id === 'gate' && row.scene.questions.findIndex(question =>
          askedAtGate.has(question.id) && !state.talk.asked.includes(question.id));
        const index = ask && Number.isInteger(asked) && asked >= 0 ? asked
          : (row.scene.questions?.length ?? 0) + row.scene.choices.findIndex(choice => choice.id === decisions[row.id]);
        if (index < (row.scene.questions?.length ?? 0) && !(ask && Number.isInteger(asked) && asked >= 0))
          throw new Error('Test must answer ' + row.id);
        view.talkAction = {type: 'select', index};
      } else view.talkAction = {type: 'advance'};
    }
    const next = stepJob(live.job, view, .5);
    definition.chapterLifecycle.advance(live, prev, next);
    if (prev !== next.stepIndex) {
      trace.push(row.id);
      if (row.id === 'bridge-talk') {
        const returning = next.steps[next.stepIndex];
        const {footStart} = returning.chapterStage;
        const {x, z} = returning.place.position;
        assert.ok(Math.hypot(footStart.x - x, footStart.z - z) > returning.radius,
          'the carried route still leaves a walk to the hearth marker');
      }
    }
    for (const request of next.requests.filter(request => request.type === 'chapterCue')) {
      assert.ok(Object.hasOwn(SOUND_BANK, request.cue), request.cue);
      trace.push(request.cue);
    }
    live.job = next;
  }
  assert.ok(live.job.done, 'the chosen way reaches midnight, at ' + live.job.steps[live.job.stepIndex]?.id);
  return {state: live.chapter, trace};
}

{
  const start = createNight5(world(example));
  const gate = night5Gate(start);
  assert.equal(gate.questions.length, 4);
  assert.ok(gate.questions.every(question => !question.effects?.length));
  assert.match(gate.questions.at(-1).lines[0].words, /Miss Quill/);
  assert.ok(gate.lines.some(line => line.speaker === 'bo'));
  assert.ok(!night5Gate(createNight5(world())).lines.some(line => line.speaker === 'bo'));
  assert.match(night5Gate(createNight5(world([mark('rule-fire-for-anyone')]))).questions.at(-1).lines[0].words, /Everybody/);
  assert.match(night5Gate(createNight5(world([mark('rule-fire-for-tin-town')]))).questions.at(-1).lines[0].words, /Nobody/);
  assert.deepEqual(gate.choices.filter(row => row.plain).map(row => row.plain.after), [1, 1]);
  assert.equal(night5Gate(createNight5(world([], 0))).choices.length, 2);
  const open = {...start.world, open: {...start.world.open, outingNight: 5}};
  assert.ok(!night5Gate(createNight5(open)).choices.some(row => row.id === 'carry-clinker-ember'));
}

{
  const opening = world();
  const definition = night5Job(37, {world: opening});
  const job = createJob(definition);
  job.stepIndex = job.steps.findIndex(step => step.id === 'gate');
  const gate = job.steps[job.stepIndex];
  job.stepState = {talk: {phase: 'options', index: 0, history: [], asked: ['smoke-knows']}};
  const select = gate.scene.questions.length + gate.scene.choices.findIndex(row => row.id === 'carry-clinker-ember');
  assert.ok(select >= gate.scene.questions.length, 'the running car was offered');
  const live = {definition, job};
  definition.chapterLifecycle.begin(live);
  live.chapter.world = {...opening, open: {...opening.open, outingNight: 5}};
  const next = stepJob(job, {talkAction: {type: 'select', index: select}});
  definition.chapterLifecycle.advance(live, job.stepIndex, next);
  assert.equal(next.steps[next.stepIndex].id, 'gate', 'losing the car leaves the gate open for another answer');
  assert.equal(live.chapter.gateAnswer, null);
  assert.equal(next.stepState.screen.phase, 'options');
  assert.ok(next.stepState.screen.options[0].disabled, 'the question remains answered');
  assert.ok(!next.steps[next.stepIndex].scene.choices.some(row => row.id === 'carry-clinker-ember'));
}

{
  const ordered = play(world(example), {gate: 'invite-boy', bo: 'no-ember-for-bo'});
  assert.equal(ordered.state.midnight.boyAtMidnight, 'open-west-gate');
  assert.equal(ordered.state.ledger.feud, 'War party');
  assert.ok(marked(ordered.state, 'boy-inside'));
  assert.deepEqual(ordered.state.midnight.insideFence, ['clinkers-boy']);
  const asked = play(world(example), {gate: 'invite-boy', bo: 'give-bo-ember',
    'one-short': 'light-long-cold-hearth'}, ['believe-the-boy', 'who-told-you']);
  assert.equal(asked.state.midnight.boyAtMidnight, 'relight-pump');
  assert.deepEqual(asked.state.asked, ['believe-the-boy', 'who-told-you']);
  assert.ok(marked(asked.state, 'boy-was-asked'));
  assert.ok(marked(asked.state, 'school-fire-long-cold'));
  assert.equal(asked.state.midnight.hearth.burned, 1);
  assert.equal(asked.state.midnight.hearth.low, true);
  const refused = play(world(), {gate: 'send-boy-home'});
  assert.ok(marked(refused.state, 'boy-sent-home'));
  assert.equal(refused.state.midnight.emberDelivered, false);
  assert.ok(!refused.trace.includes('parley-offer') && !refused.trace.includes('bridge-road'));
  assert.equal(refused.state.ledger.night, 5, 'midnight is still the same night');
}

{
  const opening = world(full);
  const carry = play(opening, {gate: 'carry-clinker-ember', 'one-short': 'borrow-dot',
    'parley-offer': 'accept-parley', 'tower-view': 'invite-smoke'});
  assert.deepEqual(carry, play(opening, {gate: 'carry-clinker-ember', 'one-short': 'borrow-dot',
    'parley-offer': 'accept-parley', 'tower-view': 'invite-smoke'}));
  assert.equal(opening.ledger.stocks.embers, 2, 'starting ledger is immutable');
  assert.deepEqual(carry.state.midnight.fires, ['dot', 'school', 'ships', 'walkers']);
  assert.equal(carry.state.world.open.outingNight, 5);
  assert.equal(carry.state.midnight.hearth.burned, 2);
  assert.equal(carry.state.midnight.fewerRaiders, 0);
  assert.ok(carry.state.midnight.oldSmokeIn && marked(carry.state, 'old-smoke-at-hearth'));
  assert.ok(marked(carry.state, 'ember-to-clinker'));
  assert.ok(carry.trace.includes('bridge-road') && carry.trace.includes('bridge-talk'));
  assert.ok(carry.trace.includes('furnace-arrives') && carry.trace.includes('smoke-at-hearth'));
  assert.ok(carry.trace.includes('story.furnace.doors') && carry.trace.includes('story.lights.far'));

  const gift = play(world(example), {gate: 'give-boy-ember', bo: 'no-ember-for-bo',
    'one-short': 'borrow-ships', 'parley-offer': 'accept-parley'});
  assert.ok(gift.trace.includes('boy-runs') && !gift.trace.includes('bridge-road'));
  assert.ok(marked(gift.state, 'ember-to-clinker'));
  assert.deepEqual(gift.state.midnight.fires, ['ships', 'walkers']);
  assert.deepEqual(gift.state.midnight.lamps, ['night-1-gate-lamp', 'pump', 'forge-yard']);
  assert.equal(gift.state.midnight.fewerRaiders, 2);
  assert.equal(gift.state.midnight.oldSmokeIn, false);

  const cold = play(world(), {gate: 'give-boy-ember', 'parley-offer': 'accept-parley'});
  assert.equal(cold.state.midnight.hearth.burned, 1);
  assert.equal(cold.state.midnight.hearth.low, true);
  assert.deepEqual(cold.state.midnight.fires, []);
  assert.equal(cold.state.midnight.fewerRaiders, 0);
  assert.ok(cold.trace.includes('story.hearth.out'));
  assert.equal(night5Tower(cold.state), null);

  const noParley = play(world(), {gate: 'give-boy-ember', 'parley-offer': 'refuse-parley'});
  assert.equal(noParley.state.midnight.parley, 'refused');
  assert.ok(!noParley.trace.includes('story.lights.far'));
  const tinTown = createNight5(world([...full.filter(({id}) => id !== 'rule-fire-for-anyone'), mark('rule-fire-for-tin-town')]));
  const invitation = seeNight5Lights(chooseNight5(chooseNight5(tinTown, 'give-boy-ember'), 'accept-parley'));
  assert.equal(chooseNight5(invitation, 'invite-smoke').tower.oldSmokeIn, false);
  const tinTownRetelling = play(tinTown.world, {gate: 'give-boy-ember', 'one-short': 'borrow-dot',
    'parley-offer': 'accept-parley', 'tower-view': 'invite-smoke'});
  assert.ok(tinTownRetelling.trace.includes('tower-tin-town'));
  assert.equal(tinTownRetelling.state.midnight.fewerRaiders, 2);
  const returned = play(opening, {gate: 'give-boy-ember', 'one-short': 'borrow-dot',
    'parley-offer': 'accept-parley', 'tower-view': 'end-parley'});
  assert.equal(returned.state.midnight.fewerRaiders, 2);
  assert.match(night5Tower({tower: {fires: ['dot']}}).lines[0].words, /^One light in all that dark isn't a world\./);
  assert.match(night5Tower({tower: {fires: ['dot', 'ships']}}).lines[0].words, /^Two lights/);
}

{
  let start = createNight5(world([...full, oblige], 0));
  assert.deepEqual(night5Lenders(start).map(row => row.id), ['borrow-dot', 'borrow-ships', 'ask-rell', 'call-favour']);
  start = chooseNight5(start, 'borrow-dot');
  assert.equal(chooseNight5(start, 'borrow-dot').ledger.stocks.embers, 1);
  const withRell = chooseNight5(start, 'ask-rell');
  assert.equal(withRell.ledger.stocks.embers, 1);
  assert.equal(withRell.rellOnFence, true);
  const withHelp = chooseNight5(withRell, 'call-favour');
  assert.equal(withHelp.ledger.obligations.length, 0);
  assert.equal(withHelp.calledFavour, 'walkers');
  assert.equal(night5Midnight(withHelp).midnight.rellOnFence, true);
  const withShips = chooseNight5(withHelp, 'borrow-ships');
  assert.equal(warmNight5Hearth(withShips).hearth.burned, 2);
  assert.deepEqual(night5Lenders(createNight5(world())), []);
  assert.deepEqual(night5Fires(world().ledger), []);
  assert.deepEqual(night5Fires(world(example).ledger), ['ships', 'walkers']);
  assert.deepEqual(night5Fires(world(full).ledger), ['dot', 'school', 'ships', 'walkers']);
}

for (const [id, prefix] of [
  ['paid-ash-toll', 'You paid at my bridge'],
  ['ash-took-fire', "That's your fire burning"],
  ['school-sent-away', 'You sent the school away'],
  ['dace-sent-away', 'You sent a salt boy'],
  ['rule-fire-for-tin-town', 'Fire for Tin Town'],
  ['rule-fire-for-work', 'Fire for work'],
  ['rule-fire-for-anyone', 'Fire for anyone'],
]) {
  assert.ok(night5ParleyMemories(world([mark(id)])).some(line => line.words.startsWith(prefix)), id);
  assert.ok(!night5ParleyMemories(world()).some(line => line.words.startsWith(prefix)), id);
}
for (const [id, words] of [
  ['burned-camp/car-held', 'My stoker has your car'],
  ['ash-wagon/stood-with-them', 'You stood by the Walkers'],
  ['night-2-lamps-counted', 'They went straight for our weakest lamp'],
]) assert.ok(night5ParleyMemories(world([mark(id)])).some(line => line.words.startsWith(words)), id);

const bridgeStep = night5Job(37, {world: world()}).steps.find(step => step.id === 'bridge-road');
assert.deepEqual(brazierSpotsFor(bridgeStep), [], 'the Night 5 pot creates no Hot Delivery braziers');
const {x: seatX, y: seatY, z: seatZ} = NIGHT_5_PLACES.clinkerAt;
assert.equal(seatY, scablandsActorHeightAt(seatX, seatZ), 'Clinker sits on the deck above the river bed');
assert.ok(Math.hypot(NIGHT_5_PLACES.carStart.x - NIGHT_5_PLACES.clinkerAt.x,
  NIGHT_5_PLACES.carStart.z - NIGHT_5_PLACES.clinkerAt.z) > 2500, 'bridge drive crosses the land');
console.log('Night 5 gate, ember, bridge, aid, parley, tower and midnight passed.');
