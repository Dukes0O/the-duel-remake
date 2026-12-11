import assert from 'node:assert/strict';
import {createProfile} from '../src/progression.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {discoverNight5Replay, keepNight5Replay, NIGHT_5_ENDINGS_TOTAL, night5Count, night5Record, night5ReplayWorld,
  settleNight5} from '../src/story/night-5-save.js';
import {night5RoadBattle, night5TownBattle} from '../src/world/jobs/night-5-last.js';
import {chooseLastNightEnding, decideLastNight, finishLastNight, finishLastNightFight, lastNightFightStart,
  seeLastNightChoices, startLastNight} from '../src/world/jobs/night-5-last-rule.js';
import {applyChoice} from '../src/story/ledger.js';
import {night5Gate, night5ParleyMemories, night5Tower} from '../src/story/scenes/night-5.js';
import {createJob, stepJob} from '../src/world/jobs/job-engine.js';
import {talkScreen} from '../src/story/talk.js';
import {night5Job, NIGHT_5_PLACES, night5Remembered} from '../src/world/jobs/night-5.js';
import {chooseNight5, createNight5, night5Fires, night5Lenders, night5Midnight,
  seeNight5Lights, warmNight5Hearth} from '../src/world/jobs/night-5-rule.js';
import {newWorld} from '../src/world/open/open-record.js';
import {savedOpenRecord} from '../src/world/open/open-save.js';
import {createStoryPeople} from '../src/world/jobs/story-people.js';
import {allowsCastBody, bodyIdFor} from '../src/world/cast.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {scablandsActorHeightAt} from '../src/world/scablands-ground.js';
import {brazierSpotsFor} from '../src/world/ember-pot.js';

// The ids of a scene's options in the order its screen lists them (`actionsFirst` puts the actions before the questions).
const shownOrder = scene => (scene.actionsFirst ? [...scene.choices, ...(scene.questions ?? [])] : [...(scene.questions ?? []), ...scene.choices]).map(row => row.id);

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
      assert.ok(allowsCastBody(person.id, bodyIdFor(person.id, person.figure ?? person.id)), person.id + ' has a registered body');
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
  while (!live.chapter.midnight && !live.job.done && budget--) {
    const prev = live.job.stepIndex, row = live.job.steps[prev];
    const state = live.job.stepState;
    const view = automatic(row, state);
    if (row.kind === 'talk' && state.screen) {
      if (state.screen.phase === 'options') {
        // The screen lists a scene's options in `shownOrder` (its questions first, or its actions first when it says so).
        const shown = shownOrder(row.scene);
        const asked = row.id === 'gate' && row.scene.questions.find(question =>
          askedAtGate.has(question.id) && !state.talk.asked.includes(question.id))?.id;
        const index = ask && asked ? shown.indexOf(asked) : shown.indexOf(decisions[row.id]);
        if (index < 0) throw new Error('Test must answer ' + row.id);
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
  assert.ok(live.chapter.midnight, 'the chosen way reaches midnight, at ' + live.job.steps[live.job.stepIndex]?.id);
  return {state: live.chapter, trace};
}

{
  const start = createNight5(world(example));
  const gate = night5Gate(start);
  assert.equal(gate.questions.length, 4);
  assert.equal(gate.actionsFirst, true, 'the gate lists what to do before the questions');
  {
    const screen = talkScreen(gate, {phase: 'options', history: [], asked: []}, []);
    const kinds = screen.options.map(option => option.kind);
    const firstAsk = kinds.indexOf('ask');
    assert.ok(firstAsk > 0 && kinds.slice(0, firstAsk).every(kind => kind === 'say') && kinds.slice(firstAsk).every(kind => kind === 'ask'),
      'actions first, then the questions: ' + kinds.join(','));
    assert.equal(screen.options.length, 8, 'eight options in all');
    const plain = talkScreen({...gate, actionsFirst: undefined}, {phase: 'options', history: [], asked: []}, []).options.map(option => option.kind);
    assert.deepEqual(plain.slice(0, 4), ['ask', 'ask', 'ask', 'ask'], 'any other scene keeps its questions first');
  }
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
  const select = shownOrder(gate.scene).indexOf('carry-clinker-ember');
  assert.ok(select >= 0, 'the running car was offered');
  const live = {definition, job};
  definition.chapterLifecycle.begin(live);
  live.chapter.world = {...opening, open: {...opening.open, outingNight: 5}};
  const next = stepJob(job, {talkAction: {type: 'select', index: select}});
  definition.chapterLifecycle.advance(live, job.stepIndex, next);
  assert.equal(next.steps[next.stepIndex].id, 'gate', 'losing the car leaves the gate open for another answer');
  assert.equal(live.chapter.gateAnswer, null);
  assert.equal(next.stepState.screen.phase, 'options');
  assert.ok(next.stepState.screen.options.some(option => option.kind === 'ask' && option.disabled), 'the question remains answered');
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
  assert.ok(cold.trace.includes('world.brand.out'));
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
  ['rule-fire-for-tin-town', 'Your rule is fire for Tin Town'],
  ['rule-fire-for-work', 'Your rule is fire for work'],
  ['rule-fire-for-anyone', 'Your rule is fire for anyone'],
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
assert.equal(seatY, scablandsActorHeightAt(seatX, seatZ), 'Clinker lies on the deck above the river bed');
// NIGHT-5-ROADS: the carry to Clinker is about 1,400 m of road (it was 2,730 m from the gate), and the pot-light is up on the
// bridge from the first metre of it.
{
  const from = bridgeStep.chapterStage.carStart;
  const route = [from, ...bridgeStep.path.map(place => place.position)];
  const metres = route.slice(1).reduce((sum, point, index) => sum + Math.hypot(point.x - route[index].x, point.z - route[index].z), 0);
  assert.ok(metres > 1300 && metres < 1500, 'the bridge road is about 1,400 m, not ' + Math.round(metres));
  assert.ok(Math.hypot(from.x - NIGHT_5_PLACES.clinkerAt.x, from.z - NIGHT_5_PLACES.clinkerAt.z) > 700, 'the drive still crosses the land');
  assert.ok(Math.hypot(from.x - NIGHT_5_PLACES.carStart.x, from.z - NIGHT_5_PLACES.carStart.z) > 1000,
    'the drive starts partway along the road, not at the gate');
  assert.ok(bridgeStep.pot && bridgeStep.farLamp && bridgeStep.blanket && bridgeStep.sceneLight, "Clinker's pot-light is up on the road");
  assert.deepEqual(bridgeStep.farLamp, bridgeStep.pot, 'the far halo stands on the pot itself');
  assert.equal(bridgeStep.chapterStage.positions[0].id, 'clinker', 'Clinker stands beside his pot while the car comes');
}
console.log('Night 5 gate, ember, bridge, aid, parley, tower and midnight passed.');

function last(opening = world([], 2), setup = {}) {
  let state = createNight5(opening);
  if (setup.gate) state = chooseNight5(state, setup.gate, setup.asked ?? []);
  if (setup.shared) {
    state = chooseNight5(state, 'give-boy-ember');
    state = chooseNight5(state, 'borrow-dot');
    state = seeNight5Lights(chooseNight5(state, 'accept-parley'));
    state = chooseNight5(state, 'invite-smoke');
  }
  return startLastNight(night5Midnight(state));
}

const aidMarks = [
  mark('dace-runner'), mark('imre-embers-paid'), mark('bess-plated'), mark('tunnel-open'),
  {type: 'made', id: 'tower-wash'}, mark('tower-wash/keeper/rell'), mark('rule-fire-for-anyone'),
  mark('ash-raid-lamp/4/pump'), mark('ash-raid-lamp/4/forge-yard'), mark('ash-raid-lamp/4/west-fence'),
  word('walkers', 'Friendly'), word('deck-folk', 'Sworn'), oblige,
];

{
  const noHelp = last();
  assert.deepEqual(noHelp.lastNight.aid.peoples, []);
  assert.equal(Object.values(noHelp.lastNight.aid).filter(value => value === true).length, 0);
  const helped = last(world(aidMarks));
  assert.deepEqual(helped.lastNight.aid, {walkers: true, ships: true, families: true, towers: ['tower-wash'],
    keepers: {'tower-wash': 'rell'}, tunnel: 'friends', dace: true, bess: true, peoples: ['walkers', 'deck-folk'],
    favour: oblige.id, holdsRoad: true, holdsTown: true});
  const lost = last(world([...aidMarks, mark('imre-promise-broken'), mark('ash-men-know-tunnel'),
    mark('families-left'), mark('tower-wash/burned'), mark('dace-sent-away'), mark('walkers-with-clinker')]));
  assert.deepEqual(lost.lastNight.aid.peoples, []);
  assert.equal(lost.lastNight.aid.ships, false);
  assert.equal(lost.lastNight.aid.dace, false);
  assert.equal(lost.lastNight.aid.families, false);
  assert.equal(lost.lastNight.aid.tunnel, 'ash-men');
  assert.deepEqual(lost.lastNight.aid.towers, []);
  assert.equal(night5RoadBattle(decideLastNight(lost, 'stand-on-road')).ambushes.length, 3);
  for (const [option, first, other, build] of [
    ['stand-on-road', 'road', 'town', night5TownBattle], ['stand-in-town', 'town', 'road', night5RoadBattle],
  ]) {
    const alone = decideLastNight(noHelp, option);
    const together = decideLastNight(helped, option);
    assert.equal(alone.lastNight.first, first);
    assert.deepEqual(lastNightFightStart(alone, first), {held: false, halfLost: false});
    assert.deepEqual(lastNightFightStart(alone, other), {held: false, halfLost: true});
    assert.deepEqual(lastNightFightStart(together, other), {held: true, halfLost: false});
    assert.deepEqual(build(together), build(decideLastNight(last(world(aidMarks)), option)), 'same seed and ledger');
  }
  const shortRoad = night5RoadBattle(decideLastNight(noHelp, 'stand-in-town'));
  assert.equal(shortRoad.actor.health, 45);
  assert.equal(shortRoad.furnaceActor.battle.comesOutAtMetres, 38);
  const fullRoad = night5RoadBattle(decideLastNight(helped, 'stand-in-town'));
  assert.equal(fullRoad.actor.health, 100);
  assert.equal(fullRoad.actor.plated, true);
  assert.equal(fullRoad.furnaceWatch.secondsEarly, 60);
  assert.equal(fullRoad.ambushes.length, 2);
  assert.equal(night5RoadBattle(decideLastNight(noHelp, 'stand-on-road')).furnaceWatch, undefined);
  const halfTown = night5TownBattle(decideLastNight(last(world(aidMarks.filter(effect => effect.id?.startsWith('ash-raid')))), 'stand-on-road'));
  assert.equal(Object.values(halfTown.initialLamps).filter(Boolean).length, 1);
  const town = night5TownBattle(decideLastNight(helped, 'stand-on-road'));
  assert.equal(Object.values(town.initialLamps).filter(Boolean).length, 3);
  assert.equal(town.towerDefence, true);
  assert.equal(town.tower.keeper, 'rell');
  assert.equal(town.actor.plated, true);
  assert.ok(town.storyPeople.some(row => row.id === 'dace'));
  // PEOPLE-REBUILD-LATER-NIGHTS: the fence's six are Tin Town's cook and porter and the line of families, who stand a
  // watch there. With no help from the families, none of the line is in the town.
  assert.equal(town.lastNight.familyFence.length, 6);
  assert.deepEqual(town.storyPeople.filter(row => row.watch).map(row => row.id + ' ' + row.watch),
    ['day-4-family-1 fence', 'day-4-family-2 fence', 'day-4-family-4 fence', 'day-4-family-3 fence']);
  assert.equal(createStoryPeople(town.storyPeople).filter(person => person.watch === 'fence').length, 4);
  const unhelped = night5TownBattle(decideLastNight(lost, 'stand-on-road'));
  assert.deepEqual(unhelped.lastNight.familyFence, []);
  assert.ok(!unhelped.storyPeople.some(row => row.id.startsWith('day-4-family-')));
  const called = decideLastNight(helped, 'call-great-favour');
  assert.equal(called.lastNight.favourUsed, true);
  assert.ok(!called.ledger.obligations.some(row => row.id === oblige.id));
  assert.strictEqual(decideLastNight(called, 'call-great-favour'), called);
}

{
  const payments = [mark('paid-ash-toll'), mark('paid-over-wall')];
  const offer = last(world(payments, 7));
  assert.equal(offer.lastNight.paidTwice, true);
  assert.equal(last(world(payments.slice(0, 1))).lastNight.paidTwice, false);
  const payment = decideLastNight(offer, 'pay-for-peace');
  assert.deepEqual(payment.lastNight.fights, {});
  assert.equal(payment.lastNight.ending, 'cold-town');
  assert.equal(payment.ledger.stocks.embers, 0);
  const refusal = decideLastNight(offer, 'refuse-last-toll');
  assert.equal(refusal.lastNight.ending, null);
  assert.equal(refusal.ledger.stocks.embers, 5);
  const ordered = last(world(aidMarks), {gate: 'invite-boy'});
  const asked = last(world(aidMarks), {gate: 'invite-boy', asked: ['smoke-knows']});
  assert.equal(night5TownBattle(decideLastNight(ordered, 'stand-in-town')).westGate.id, 'last-west-gate');
  const relight = night5TownBattle(decideLastNight(asked, 'stand-in-town'));
  assert.equal(relight.westGate, null);
  assert.equal(relight.lastNight.boyAtMidnight, 'relight-pump');
}

const ending = state => finishLastNight(chooseLastNightEnding(state));
{
  assert.equal(ending(last(world(aidMarks))).lastNight.ending, 'friends');
  assert.equal(ending(last()).lastNight.ending, 'alone');
  assert.equal(ending(last(world(full), {shared: true})).lastNight.ending, 'shared-fire');
  assert.equal(ending(last(world([], 1))).lastNight.ending, 'cold-town');
  assert.equal(last(world(aidMarks, 2)).ledger.stocks.embers, 0);
  assert.equal(last(world([], 2)).ledger.stocks.embers, 0);
  assert.equal(ending(finishLastNightFight(last(), 'town', {hearthSmothered: true})).lastNight.ending, 'cold-town');
  for (const [effects, haven] of [[aidMarks, 'walkers'], [[mark('dot-bakes-for-school')], 'dot'],
    [[word('deck-folk', 'Friendly')], 'ships'], [[], 'yard']]) {
    const coldTown = last(world(effects, 0));
    assert.equal(coldTown.lastNight.coldRoad, haven);
    const surrounded = decideLastNight(coldTown, 'hand-down-last-lump');
    assert.ok(marked(surrounded, 'cinder-last-reserve'));
    assert.equal(ending(surrounded).ledger.stocks.embers, 1);
  }
  const hearthHolds = finishLastNightFight(last(world([], 4)), 'road', {stopped: true});
  for (const [id, effect] of [['bank-his-fire', 'furnace-fire-banked'],
    ['leave-his-fire', 'furnace-fire-left'], ['put-out-his-fire', 'furnace-fire-put-out']]) {
    const fireAnswer = decideLastNight(hearthHolds, id);
    assert.equal(fireAnswer.lastNight.fire, id);
    assert.ok(marked(fireAnswer, effect));
    assert.equal(ending(fireAnswer).lastNight.ending, 'alone');
  }
  assert.equal(ending(hearthHolds).ledger.stocks.embers, 2, 'the dawn bank advances without charging the hearth twice');
  // NIGHT-5-COLD-ENDING: a lost hearth with the furnace's fire banked is one cold night, and the kiln holds thirty.
  const lostHearth = finishLastNightFight(finishLastNightFight(last(world([], 4)), 'road', {stopped: true}), 'town',
    {hearthSmothered: true});
  const kiln = ending(decideLastNight(lostHearth, 'bank-his-fire'));
  assert.equal(kiln.lastNight.ending, 'cold-night');
  assert.equal(kiln.remembered, 'A cold night');
  assert.equal(night5Remembered(kiln.ledger), 'A cold night');
  assert.equal(kiln.ledger.stocks.embers, 30);
  assert.deepEqual([kiln.page.embers, kiln.page.nights], [30, 30]);
  assert.ok(marked(kiln, 'long-cold-ending/cold-night'));
  assert.ok(!kiln.ledger.marks.some(id => id.startsWith('cold-road/')), 'a cold night sends no ember away');
  for (const id of ['leave-his-fire', 'put-out-his-fire']) {
    const left = ending(decideLastNight(lostHearth, id));
    assert.equal(left.lastNight.ending, 'cold-town', 'with nothing banked a lost hearth is the cold town');
    assert.equal(left.ledger.stocks.embers, 2, 'the cold town keeps its true count');
  }
  assert.equal(ending(decideLastNight(finishLastNightFight(last(world([], 1)), 'road', {stopped: true}), 'bank-his-fire'))
    .lastNight.ending, 'cold-night', 'a hearth cold at midnight is also saved by a banked kiln');
  // The pot carries the whole store: handed down, it leaves only Cinder's kept-back ember.
  const handed = ending(decideLastNight(finishLastNightFight(last(world([], 5)), 'town', {hearthSmothered: true}),
    'hand-down-last-lump'));
  assert.equal(handed.lastNight.ending, 'cold-town');
  assert.equal(handed.ledger.stocks.embers, 1);
}

{
  const open = world(aidMarks, 2);
  const profile = {...createProfile(), story: {version: 1, ledger: {version: 1, ...open.ledger},
    unrelated: {kept: 9}}, wasteland: {version: 1, discoveredGate: true, scrap: 17}};
  const before = structuredClone(profile);
  assert.equal(night5Record(profile), null);
  assert.deepEqual(night5Count(profile), {endings: 0, choices: 0});
  assert.deepEqual(profile, before);
  const ownerId = 'current-player';
  const snapshot = profile => ({ownerId, ledger: savedLedger(profile), open: savedOpenRecord(profile)});
  const done = {...ending(seeLastNightChoices(last(open), ['stand-on-road'])), savedAtStart: snapshot(profile)};
  const early = settleNight5(profile, last(open), {pay: 80, ownerId});
  assert.equal(early.ok, false);
  assert.strictEqual(early.profile, profile);
  const first = settleNight5(profile, done, {pay: 80, ownerId});
  assert.equal(first.ok, true);
  assert.equal(first.profile.wasteland.scrap, 97);
  assert.deepEqual(first.profile.story.unrelated, {kept: 9});
  assert.deepEqual(night5Count(first.profile), {endings: 1, choices: 1});
  assert.deepEqual(night5Record(first.profile), night5Record(JSON.parse(JSON.stringify(first.profile))));
  const replayWorld = night5ReplayWorld(first.profile, done.world);
  assert.deepEqual(replayWorld.ledger, {version: 1, ...open.ledger});
  assert.deepEqual(replayWorld.open, open.open);
  const replayRun = seeLastNightChoices(
    finishLastNightFight(last(replayWorld), 'town', {hearthSmothered: true}), ['stand-in-town']);
  const retelling = {...ending(replayRun), savedAtStart: snapshot(first.profile)};
  const comparison = settleNight5(first.profile, retelling, {pay: 80, ownerId});
  assert.ok(comparison.changed, 'opening the page discovers the ending before either replay choice');
  assert.deepEqual(night5Count(comparison.profile), {endings: 2, choices: 2});
  assert.deepEqual(savedLedger(comparison.profile), savedLedger(first.profile), 'quitting the page leaves the old telling');
  assert.deepEqual(comparison.profile.wasteland, first.profile.wasteland, 'the discovery pays nothing');
  assert.ok(comparison.replay.differences.some(row => row.key?.includes('cold-town') || row.kind === 'mark'));
  assert.strictEqual(keepNight5Replay(first.profile, retelling, 'different', {ownerId}).profile, first.profile);
  const rediscovered = discoverNight5Replay(comparison.profile, retelling, comparison.replay.expected, {ownerId});
  assert.equal(rediscovered.changed, false, 'the discovery union can be retried');
  assert.strictEqual(rediscovered.profile, comparison.profile);
  const picked = keepNight5Replay(comparison.profile, retelling, comparison.replay.expected, {ownerId});
  assert.equal(picked.ok, true);
  assert.deepEqual(night5Count(picked.profile), {endings: 2, choices: 2});
  assert.equal(picked.profile.wasteland.scrap, 97);
  assert.ok(savedLedger(picked.profile).marks.includes('long-cold-ending/cold-town'));
  const seedChanged = {...first.profile, story: {...first.profile.story,
    ledger: {...savedLedger(first.profile), seed: open.ledger.seed + 1}}};
  const sameCareerChanged = {...first.profile, story: {...first.profile.story,
    ledger: {...savedLedger(first.profile), stocks: {...savedLedger(first.profile).stocks, gas: 5}}}};
  const openChanged = {...comparison.profile, story: {...comparison.profile.story,
    open: {...savedOpenRecord(comparison.profile), day: {night: 6, seconds: 90}}}};
  for (const [candidate, id] of [[first.profile, 'second-player'], [seedChanged, ownerId],
    [sameCareerChanged, ownerId], [openChanged, ownerId]]) {
    const wrongTelling = settleNight5(candidate, retelling, {pay: 80, ownerId: id});
    assert.equal(wrongTelling.ok, false);
    assert.equal(wrongTelling.replay, undefined, 'a mismatched career or snapshot never opens comparison');
    assert.strictEqual(wrongTelling.profile, candidate);
    assert.equal(discoverNight5Replay(candidate, retelling, comparison.replay.expected, {ownerId: id}).ok, false);
    assert.equal(keepNight5Replay(candidate, retelling, comparison.replay.expected, {ownerId: id}).ok, false);
  }
  // NIGHT-5-COLD-ENDING: the fifth ending is kept as a discovery like the others, and the Story Wall counts five.
  assert.equal(NIGHT_5_ENDINGS_TOTAL, 5);
  const kilnRun = seeLastNightChoices(decideLastNight(finishLastNightFight(finishLastNightFight(last(replayWorld), 'road',
    {stopped: true}), 'town', {hearthSmothered: true}), 'bank-his-fire'), ['bank-his-fire']);
  const kilnTelling = {...ending(kilnRun), savedAtStart: snapshot(comparison.profile)};
  assert.equal(kilnTelling.lastNight.ending, 'cold-night');
  const kilnFound = settleNight5(comparison.profile, kilnTelling, {pay: 80, ownerId});
  assert.ok(kilnFound.changed);
  assert.deepEqual(night5Record(kilnFound.profile).endings, [...night5Record(comparison.profile).endings, 'cold-night']);
  assert.equal(night5Count(kilnFound.profile).endings, 3);
  assert.deepEqual(kilnFound.profile.wasteland, first.profile.wasteland, 'the discovery pays nothing');
  const kilnKept = keepNight5Replay(kilnFound.profile, kilnTelling, kilnFound.replay.expected, {ownerId});
  assert.equal(kilnKept.ok, true, 'the cold night can be kept as the telling, like the other endings');
  assert.ok(savedLedger(kilnKept.profile).marks.includes('long-cold-ending/cold-night'));
  assert.equal(savedLedger(kilnKept.profile).stocks.embers, 30, 'the kiln holds thirty nights');
  assert.deepEqual(profile, before, 'input profile is never mutated');
}
