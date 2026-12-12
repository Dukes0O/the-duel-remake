import assert from 'node:assert/strict';
import {test} from 'node:test';
import {App} from '../src/app.js';
import {chapterById} from '../src/story/chapters.js';
import {applyChoice, bankHearth, hearthHeatNeeded} from '../src/story/ledger.js';
import {bankLedgerHearth, beginLedger, recordLedgerChoice, savedLedger} from '../src/story/ledger-save.js';
import {day4Dot, day4Gate, day4PotReturn, day4School, day4ShipsSurround, day4Woodpile} from '../src/story/scenes/day-4.js';
import {actOnTalk, startTalk, talkScreen} from '../src/story/talk.js';
import {applyDay4Raid, finishDay4, keepDay4Replay, prepareDay4Evening, settleDay4} from '../src/world/jobs/day-4-close.js';
import {day4Job, day4FirstScene, day4Page} from '../src/world/jobs/day-4.js';
import {answerDay4, createDay4, day4Answers, day4Friends, day4Keepers, day4Outings, day4PiePeople, day4Promise, day4Queue,
  day4TowerKeepers, deliverDay4Friend, DOT_PROMISE, finishDay4Promises, FIRE_RULES, giveDay4Pie, IMRE_PROMISE,
  sendDay4Friend, settleDay4Gas, settleDay4Ships, settleDay4Tower, spendDay4RoadHelp, takeDay4Outing, TOWERS} from '../src/world/jobs/day-4-rule.js';
import {day4CraneStep, day4GirdersStep, day4HaulLine, day4ShipsPot, day4ShipsStep, day4ShipsWhat, DAY_4_SHIPS_POT, GIRDER_KG, stepDay4Crane, stepDay4Girders,
  stepDay4Ships} from '../src/world/jobs/day-4-outing.js';
import {worldJobPosition} from '../src/arena/modes/world-job.js';
import {prepareShipsSolids, shipsHullSolids} from '../src/world/ships-solids.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import * as THREE from 'three';
import {createBrandAuntie} from '../src/world/brand-auntie.js';
import {craneTowerPlace, forgePlan} from '../src/world/forge-look.js';
import {createJobSolidGrid} from '../src/world/scablands-solids.js';
import {WATCHTOWER} from '../src/world/watchtower-look.js';
import {gasRunJob} from '../src/world/jobs/gas-run.js';
import {townRaidStep} from '../src/world/jobs/town-raid.js';
import {worldHudStep} from '../src/world/world-hud.js';
import {newWorld} from '../src/world/open/open-record.js';
import {savedOpenRecord} from '../src/world/open/open-save.js';
import {reserveOuting} from '../src/world/open/day-rule.js';
import {keepRoutine, routineFor} from '../src/world/open/routine-run-rule.js';
import {day4CraneLine} from '../src/world/jobs/day-4-outing.js';
import {worldHudModel} from '../src/world/world-hud.js';

const world = (seed = 37, embers = 9) => newWorld({seed, night: 4, embers});
const fact = (data, ...effects) => ({...data, ledger: applyChoice(data.ledger, {id: 'test/' + data.ledger.history.length, effects}).ledger});
const mark = id => ({type: 'mark', id});
const word = (person, set) => ({type: 'word', person, set});
const money = state => state.ledger.stocks.embers;
const promise = (id, person) => ({type: 'promise', id, person, due: 4, text: 'Two embers before the night.'});
const debt = {type: 'debt', id: 'walkers-watch', person: 'walkers', text: 'A watch on the fence.'};
const road = by => ({type: 'roadWord', by});

test('the opening word controls the queue, and a promise admits Dot at zero', () => {
  const expected = [[false, false, false, false], [true, true, false, false], [true, true, true, false], [true, true, true, true]];
  for (let i = 0; i < expected.length; i++)
    assert.deepEqual(Object.values(day4Queue(fact(world(), road(i)).ledger)), expected[i]);
  for (const call of [promise(DOT_PROMISE, 'dot'), word('dot', 'Friendly')])
    assert.deepEqual(day4Queue(fact(world(), call).ledger), {dot: true, van: false, school: false, families: false});
  const position = day4FirstScene();
  assert.deepEqual(chapterById('story-day-4').firstScene.position, {x: position.x, z: position.z});
  const chapter = day4Job(37, {world: fact(world(), road(3))});
  assert(chapter.steps[0].chapterStage.positions.some(row => row.id === 'miss-quill' && !row.figure));
  assert(chapter.steps[0].chapterStage.positions.some(row => row.id === 'bo' && !row.figure && Number.isFinite(row.lookAt?.x)));
  // Bo stands on his own body (PEOPLE-REBUILD-LATER-NIGHTS) and keeps looking at the player's car.
  assert.equal(chapter.steps[0].chapterStage.positions.filter(row => row.id.startsWith('day-4-family-')).length, 4);
  assert.match(day4Gate(world(37, 6).ledger).lines[2].words, /There are six embers.*leaves you three/);
});

test('the asks keep the visible costs and write only the chosen answers', () => {
  const initial = createDay4(fact(world(), road(2), mark('dot-oven-lit'), word('dot', 'Friendly'),
    word('walkers', 'Wary'), promise(DOT_PROMISE, 'dot')));
  const a = answerDay4(initial, 'dot', 'dot-two');
  const b = answerDay4(initial, 'dot', 'dot-school');
  const c = answerDay4(initial, 'dot', 'dot-no');
  assert.deepEqual([money(a), money(b), money(c)], [7, 8, 9]);
  assert.equal(a.ledger.words.dot, 'Sworn');
  assert.equal(a.ledger.roadWord, 3);
  assert.equal(b.ledger.words['miss-quill'], 'Friendly');
  assert.equal(c.ledger.words.dot, 'Cold');
  assert(c.ledger.marks.includes('dot-promise-broken'));
  assert(![a, b, c].some(item => day4Promise(item.ledger, DOT_PROMISE)));
  assert.equal(answerDay4(a, 'dot', 'dot-two'), a);
  assert.equal(day4Dot(initial).questions.length, 2);
  assert.equal(day4School(initial).questions.length, 3);
  assert.deepEqual(day4Dot(initial).choices[0].plain, {stock: 'embers', before: 9, after: 7});
  const pie = giveDay4Pie(a, 'walkers');
  assert.deepEqual(day4PiePeople(a.ledger), ['walkers']);
  assert.equal(pie.ledger.words.walkers, 'Strangers');
  assert.equal(giveDay4Pie(pie, 'walkers'), pie);
  for (const [id, key, left] of [['school-two', 'school-fire-long-cold', 7], ['school-one', 'school-fire-one-night', 8],
    ['school-no', 'school-sent-away', 9]]) {
    const answered = answerDay4(initial, 'school', id);
    assert(answered.ledger.marks.includes(key));
    assert.equal(money(answered), left);
  }
  const plated = answerDay4(initial, 'odessa', 'plate-bess');
  assert.equal(money(plated), 7);
  assert(plated.ledger.marks.includes('bess-plated'));
  assert.equal(money(answerDay4(initial, 'odessa', 'plate-no')), 9);
  assert.deepEqual(day4Answers(createDay4(world(37, 0)), 'odessa'), ['plate-no']);
  assert(!day4Outings(answerDay4(initial, 'woodpile', 'wood-kiln')).includes('tower'));
  assert(day4Outings(answerDay4(initial, 'woodpile', 'wood-tower')).includes('tower'));
});

test('an asked woodpile question says so in the speaker’s own full sentence', () => {
  const scene = day4Woodpile(createDay4(world()));
  let run = startTalk(scene);
  while (run.phase !== 'options') run = actOnTalk(scene, run, {type: 'advance'}).state;
  const side = talkScreen(scene, run).options.findIndex(option => option.words === 'Which side do they come from?');
  assert(side >= 0);
  assert.equal(talkScreen(scene, run).options[side].disabled, undefined);
  run = actOnTalk(scene, run, {type: 'select', index: side}).state;
  while (run.phase !== 'options') run = actOnTalk(scene, run, {type: 'advance'}).state;
  const again = talkScreen(scene, run).options.find(option => option.words === 'Which side do they come from?');
  assert.equal(again.disabled, 'I have told you already, and I will say it carefully: they come from the bridge side, unless somebody has shown them another way in.');
  assert.equal(talkScreen(scene, run).options.find(option => option.words === 'Who would keep it?').disabled, undefined);
});

test('a friend may carry the ships’ pot once while the player uses a different outing', () => {
  const sample = seed => createDay4(fact(world(seed), promise(IMRE_PROMISE, 'captain-imre'), debt, mark('dace-runner')));
  const states = Array.from({length: 70}, (_, seed) => sendDay4Friend(takeDay4Outing(sample(seed), 'gas'), 'walkers'));
  const arrived = states.find(row => row.friendArrives), failed = states.find(row => !row.friendArrives);
  assert(arrived && failed);
  assert.equal(money(arrived), 7);
  assert(!arrived.ledger.obligations.some(row => row.id === debt.id));
  assert.deepEqual(day4Friends(arrived), []);
  assert.equal(day4Friends(sample(1)).length, 2);
  assert.deepEqual(sendDay4Friend(takeDay4Outing(sample(arrived.ledger.seed), 'gas'), 'walkers'), arrived);
  const kept = finishDay4Promises(deliverDay4Friend(arrived));
  assert.equal(kept.ledger.words['deck-folk'], 'Sworn');
  assert(kept.ledger.marks.includes('imre-embers-paid'));
  const broken = finishDay4Promises(deliverDay4Friend(failed));
  assert.equal(broken.ledger.words['deck-folk'], 'Cold');
  assert(broken.ledger.marks.includes('imre-promise-broken'));
});

test('a single outing is reserved, ships can be kept or lost, and later Bess is plated', () => {
  const initial = createDay4(fact(world(), promise(IMRE_PROMISE, 'captain-imre')));
  const ships = takeDay4Outing(initial, 'ships');
  assert.equal(ships.world.open.outingNight, 4);
  assert.deepEqual(day4Outings(ships), []);
  assert.deepEqual(day4Outings(createDay4(reserveOuting(world()))), []);
  assert.equal(money(ships), 7);
  assert(settleDay4Ships(ships, {delivered: true}).ledger.marks.includes('ships-watch'));
  const lost = finishDay4Promises(settleDay4Ships(ships, {surrendered: true}));
  assert(lost.ledger.marks.includes('ash-took-fire'));
  assert(lost.ledger.marks.includes('imre-promise-broken'));
  const gas = settleDay4Gas(takeDay4Outing(initial, 'gas'), {gas: 51});
  assert.deepEqual(gas.gas, {gas: 51, baked: 2});
  assert.equal(money(gas), 11);
  const dry = settleDay4Gas(takeDay4Outing(initial, 'gas'), {gas: 50, stopped: true});
  assert.equal(money(dry), 9);
  const step = gasRunJob({road: 'long', feud: 4, plated: true}).steps[0];
  assert.equal(step.speed, 28 / 3.6);
  assert.equal(step.actor.speed, step.speed);
  assert.equal(step.ambushes[0].count, gasRunJob({road: 'long', feud: 4}).steps[0].ambushes[0].count + 1);
});

test('the ships road uses the two-ember pot and a real group of riders can box it in', () => {
  const step = day4ShipsStep(world().ledger);
  const at = step.path[0].position;
  const view = {carPosition: at, speedKmh: 0, actors: step.waitingActors.slice(0, 2).map((actor, i) =>
    ({...actor, position: {x: at.x + i + 1, z: at.z}}))};
  const boxed = stepDay4Ships(step, {}, view, 3.6);
  assert.equal(boxed.state.pot.lumps, 2);
  assert.equal(boxed.goto, 'ships-surround');
  const breakout = {...step, breakingOut: true};
  assert(!stepDay4Ships(breakout, boxed.state, view, 4).complete);
  assert.equal(stepDay4Ships(breakout, boxed.state, view, 75).events[0].wrecked, true);
  assert(!day4ShipsSurround(boxed.events[0].helper).choices.some(row => row.id === 'ships-hold-on'));
  const owed = takeDay4Outing(createDay4(fact(world(), debt)), 'ships');
  const withFriend = day4ShipsStep(owed.ledger);
  const nearby = withFriend.roadFriend.position;
  const ridersHere = {...view, carPosition: nearby, actors: view.actors.map(actor => ({...actor, position: nearby}))};
  const blocked = stepDay4Ships(withFriend, {}, ridersHere, 4);
  const helper = blocked.events[0].helper;
  assert(day4ShipsSurround(helper).choices.some(row => row.id === 'ships-hold-on'));
  const helped = spendDay4RoadHelp(owed, helper);
  assert.equal(spendDay4RoadHelp(helped, helper), helped);
  assert.equal(stepDay4Ships(breakout, {...blocked.state, aid: true}, ridersHere, 6).state.aidCleared, true);
  const wreck = stepDay4Ships(step, {}, {...view, combatWrecking: true}, 1);
  assert.equal(wreck.events[0].type, 'day4Ships');
  assert.equal(wreck.events[0].wrecked, true);
});

// DAY-4-POT-FAIR: drive the ships road at a steady speed through the step's own rule and say how the pot arrives. `bumps` are
// the shares of the road at which the car sheds an ordinary bump's 22 km/h in one step; `rough` is the share of the road
// driven over rough ground (a scab plate, safe at 45 km/h) from its start.
function driveShips(difficulty, kmh, {bumps = [], rough = 0, ledger = world().ledger} = {}) {
  const step = {...day4ShipsStep(ledger), ...day4ShipsPot(difficulty)};
  const points = step.path.map(row => row.position), dt = .25;
  const total = points.slice(1).reduce((sum, to, i) => sum + Math.hypot(to.x - points[i].x, to.z - points[i].z), 0);
  let state = {}, at = {...points[0]}, index = 0, seconds = 0, travelled = 0, hit = 0;
  const pending = bumps.map(share => share * total);
  for (; seconds < 4000; seconds += dt) {
    for (let move = kmh / 3.6 * dt; move > 0 && index < points.length - 1;) {
      const to = points[index + 1], gap = Math.hypot(to.x - at.x, to.z - at.z);
      if (gap <= move) { at = {...to}; move -= gap; travelled += gap; index++; } else {
        at = {x: at.x + (to.x - at.x) * move / gap, y: at.y, z: at.z + (to.z - at.z) * move / gap};
        travelled += move;
        move = 0;
      }
    }
    hit = pending.length && travelled >= pending[0] ? (pending.shift(), DAY_4_SHIPS_POT.ordinaryBumpKmh) : 0;
    const onRough = travelled < rough * total;
    const result = stepDay4Ships(step, state, {carPosition: at, speedKmh: index >= points.length - 1 ? 0 : kmh, difficulty,
      actors: [], hitKmh: hit, ...(onRough ? {groundRegion: 'scab-plates', safeKmh: 45} : {safeKmh: Infinity})}, dt);
    state = result.state;
    if (result.goto) return {...result, seconds: seconds + dt, pot: state.pot, metres: total};
  }
  throw new Error('The ships road never ended');
}

test('the ships step says how long the fire lasts, and the burn time, the bump and the speed are tuned for a fair drive', () => {
  const POT = DAY_4_SHIPS_POT;
  assert.match(day4ShipsWhat('easy'), /^Take the pot to the ships\. Its fire lasts about sixteen minutes\.$/);
  assert.match(day4ShipsWhat('medium'), /^Take the pot to the ships\. Its fire lasts about thirteen minutes\.$/);
  assert.match(day4ShipsWhat('hard'), /about eleven minutes/);
  assert.equal(day4ShipsStep(world().ledger).what, day4ShipsWhat('medium'), 'the built step is the Medium one');
  const medium = day4ShipsPot('medium'), easy = day4ShipsPot('easy'), hard = day4ShipsPot('hard');
  assert.equal(easy.hitHeatScale, medium.hitHeatScale);
  assert.equal(hard.hitHeatScale, 2 * medium.hitHeatScale, 'Hard takes twice a bump (Easy\u2019s own halving is in the ember rule)');
  assert.equal(hard.roughFactor, 2 * medium.roughFactor);
  assert(Math.abs(POT.roadMetres - day4ShipsStep(world().ledger).path.slice(1).reduce((sum, row, i, rows) =>
    sum + Math.hypot(row.position.x - (i ? rows[i - 1] : day4ShipsStep(world().ledger).path[0]).position.x,
      row.position.z - (i ? rows[i - 1] : day4ShipsStep(world().ledger).path[0]).position.z), 0)) < 300, 'the road is about 9.3 km');

  const table = [];
  for (const difficulty of ['easy', 'medium', 'hard']) {
    // A careful drive: 120 km/h with three ordinary bumps arrives with both lumps alight on Easy and Medium; Hard, which takes
    // twice a bump, keeps them for two.
    const careful = driveShips(difficulty, 120, {bumps: difficulty === 'hard' ? [.3, .6] : [.25, .5, .75]});
    assert.equal(careful.goto, 'ships-thanks', difficulty + ': a careful drive delivers');
    assert.equal(careful.pot.lumps, 2);
    // A wild drive: 220 km/h over rough ground loses a lump.
    const wild = driveShips(difficulty, 220, {rough: .15, bumps: [.5]});
    assert(wild.pot.lumps < 2 && wild.goto === 'kiln-count', difficulty + ': a wild drive loses a lump (' + wild.pot.lumps + ')');
    // The pot's own pace: a lump outlasts the trip by more than a minute.
    const steady = driveShips(difficulty, POT.steadyKmh);
    const rate = 100 / POT.lumpSeconds[difficulty];
    assert.equal(steady.goto, 'ships-thanks', difficulty + ': the pot\u2019s own pace delivers');
    assert(steady.pot.ember / rate >= 60, difficulty + ': a lump has a minute to spare at 65 km/h (' + (steady.pot.ember / rate).toFixed(0) + ' s)');
    table.push(`${difficulty}: 120 km/h ${careful.pot.ember.toFixed(0)} left in ${careful.seconds.toFixed(0)} s, 220 km/h rough ${wild.pot.lumps} lump(s), 65 km/h ${(steady.pot.ember / rate).toFixed(0)} s to spare`);
  }
  console.log(table.join('\n'));
  // Medium's careful range: 100 to 140 km/h with two or three bumps.
  for (const kmh of [100, 120, 140]) for (const count of [2, 3]) {
    const drive = driveShips('medium', kmh, {bumps: [.25, .5, .75].slice(0, count)});
    assert.equal(drive.pot.lumps, 2, `Medium at ${kmh} km/h with ${count} bumps keeps both lumps (${drive.pot.ember.toFixed(0)} left)`);
  }
  // Easy forgives about twice the bumps of Medium, Hard about half: the bumps a 120 km/h drive can take before the first lump goes.
  const takes = difficulty => { let n = 0; while (driveShips(difficulty, 120, {bumps: Array.from({length: n + 1}, (_, i) => (i + 1) / (n + 2))}).pot.lumps === 2) n++; return n; };
  const [e, m, h] = ['easy', 'medium', 'hard'].map(takes);
  assert(e >= 1.7 * m && e <= 2.6 * m, `Easy takes about twice Medium's bumps (${e} against ${m})`);
  assert(h <= .6 * m && h >= .35 * m, `Hard takes about half (${h} against ${m})`);
});

test('Imre thanks the player in one full sentence at the ships, and only for a delivered pot', () => {
  const delivered = driveShips('easy', 120);
  assert.equal(delivered.goto, 'ships-thanks');
  const job = day4Job(37, {world: world()});
  const steps = job.steps, at = id => steps.findIndex(step => step.id === id);
  assert.equal(steps[at('ships-drive')].then, 'kiln-count');
  const thanks = steps[at('ships-thanks')];
  assert.equal(thanks.kind, 'talk');
  assert.equal(thanks.then, 'kiln-count');
  assert.equal(thanks.scene.lines.length, 1, 'one line');
  const [line] = thanks.scene.lines;
  assert.equal(line.speaker, 'captain-imre');
  assert.equal(line.radio, true);
  assert.match(line.words, /^[A-Z][^.!?]*\.$/, 'one sentence that ends once');
  assert(!/[\u2014\u2013]|--/.test(line.words), 'no dashes');
  assert(/thank|embers|galley|ink/.test(line.words));
  assert(thanks.sceneCamera?.fov, 'the thanks looks at the ships');
  const lost = driveShips('medium', 220, {rough: .15});
  assert.equal(lost.goto, 'kiln-count', 'a pot that is not whole gets no thanks');
});

test('the ships road ends 14 m or more clear of every hull, so the ships stand in view', async () => {
  assert.equal(await prepareShipsSolids({enabled: id => id === 'story-day-4'}), true, 'story-day-4 loads the ships\' collision data');
  const boxes = shipsHullSolids().filter(row => row.base + row.height > .3)
    .map(row => [row.x - row.halfX, row.z - row.halfZ, row.x + row.halfX, row.z + row.halfZ]);
  const points = day4ShipsStep(world().ledger).path.map(row => row.position);
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const steps = Math.max(1, Math.ceil(Math.hypot(points[i + 1].x - points[i].x, points[i + 1].z - points[i].z)));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, x = points[i].x + (points[i + 1].x - points[i].x) * t, z = points[i].z + (points[i + 1].z - points[i].z) * t;
      for (const [a, b, c, d] of boxes) {
        if (Math.abs(x - (a + c) / 2) > 150 || Math.abs(z - (b + d) / 2) > 150) continue;
        best = Math.min(best, Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d)));
      }
    }
  }
  assert(best >= 14, 'the ships road passes ' + best.toFixed(1) + ' m from a hull');
  assert(best < 90, 'and ends by the ships (DAY-4-ARRIVAL-AND-GATE: the road stops 66 m short of the bend, so the ring centre is 61 m from the Good Hope, not 13 m)');
});

test('a girder can fall, be picked up at its resting place, and be raised only with the crane', () => {
  const step = day4GirdersStep();
  const parked = {carPosition: step.pile.position, speedKmh: 0};
  let result = {state: {}};
  for (let i = 0; i < 4; i++) result = stepDay4Girders(step, result.state, parked, 3.01);
  assert.equal(result.state.loaded, 4);
  assert.equal(result.state.loadKg, 4 * GIRDER_KG);
  // A truck that moves off part way through the loading is told to come back for the rest.
  const half = stepDay4Girders(step, {loaded: 2, picked: 2}, {carPosition: step.pile.position, speedKmh: 6}, .1).state;
  assert.equal(day4HaulLine(step, half), 'Stop in the ring at the Boneyard to load the rest of the girders.');
  assert.equal(day4HaulLine(step, {}), step.what);
  const hitAt = step.path[Math.floor(step.path.length / 2)].position;
  result = stepDay4Girders(step, result.state, {carPosition: hitAt, speedKmh: 38, hitKmh: 42}, .03);
  assert.equal(result.state.loaded, 3);
  assert.equal(result.state.dropped.length, 1);
  const abandoned = stepDay4Girders(step, result.state, {carPosition: step.drop.position, speedKmh: 0, interact: true}, .03);
  assert.equal(abandoned.events[0].type, 'day4GirdersLost');
  result = stepDay4Girders(step, result.state, {carPosition: hitAt, speedKmh: 0}, 3.01);
  assert.equal(result.state.dropped.length, 0);
  assert(stepDay4Girders(step, result.state, {carPosition: step.drop.position, speedKmh: 0}, .1).complete);
  const hook = stepDay4Crane(null, {}, {interact: true, controls: {throttle: 1}}, 4.3);
  assert.equal(hook.state.lift, 0);
  const swung = stepDay4Crane(null, hook.state, {controls: {steer: 1}}, 2.7);
  const raised = stepDay4Crane(null, swung.state, {controls: {throttle: 1}}, 4.3);
  assert.equal(raised.state.lift, 1);
  assert.equal(raised.complete, false);
  assert.deepEqual(raised.events, [{type: 'day4Cue', id: 'tower-upright', cue: 'story.tower.raised'}]);
  const watching = stepDay4Crane(null, raised.state, {}, 2.8);
  assert.equal(watching.complete, false);
  assert.deepEqual(watching.events, []);
  const finished = stepDay4Crane(null, watching.state, {}, .2);
  assert.equal(finished.complete, true);
  assert.deepEqual(finished.events, [{type: 'day4TowerRaised'}]);
  const prepared = createDay4(fact(world(), word('walkers', 'Friendly'), word('deck-folk', 'Sworn')));
  assert.deepEqual(day4Keepers(prepared.ledger), ['captain-imre', 'rell', 'cinder', 'unkept']);
  for (const tower of TOWERS) {
    const made = settleDay4Tower(takeDay4Outing(prepared, 'tower', {tower, keeper: 'rell'}), true);
    assert.equal(day4TowerKeepers(made.ledger)[tower], 'rell');
    assert.equal(townRaidStep({ledger: made.ledger, towerKeepers: day4TowerKeepers(made.ledger)}).tower.id, tower);
  }
  const failed = settleDay4Tower(takeDay4Outing(prepared, 'tower', {tower: TOWERS[0], keeper: 'rell'}), false);
  assert(failed.ledger.marks.includes('day-4/girders-left-on-road'));
});

test('a cold kiln has no count and a working kiln shows its progress', () => {
  const step = day4Job(37, {world: world()}).steps.find(row => row.id === 'kiln-count');
  assert.equal(worldHudStep({...step, embers: 0}).line, '');
  assert.equal(worldHudStep({...step, embers: 2}, {stepState: {baked: 1}}).line, 'Embers baked: 1 of 2');
});

test('the haul marker stays ahead of a truck off the road, and leads home through the gate before the yard', () => {
  // DAY-4-HAUL-MARKER (Claude's hand play, 6 December 2026): the marker moved on only within 80 m of the point it showed.
  const step = day4GirdersStep(), path = step.path;
  const marker = result => result.requests.find(request => request.type === 'marker').place;
  const along = place => path.findIndex(row => row.id === place.id);
  const moving = carPosition => ({carPosition, speedKmh: 10});
  // Out: the truck leaves the road and runs across the flats 150 m beside it, halfway between two road points.
  const k = Math.floor(path.length / 2), a = path[k].position, b = path[k + 1].position;
  const dx = b.x - a.x, dz = b.z - a.z, across = Math.hypot(dx, dz);
  const offRoad = {x: (a.x + b.x) / 2 - dz / across * 150, y: 0, z: (a.z + b.z) / 2 + dx / across * 150};
  let result = stepDay4Girders(step, {}, moving(path[0].position), .1);
  result = stepDay4Girders(step, result.state, moving(offRoad), .1);
  assert(along(marker(result)) > k, `the marker shows road point ${along(marker(result))}, behind the truck beside point ${k}`);
  // Home: loaded, 80 m short of the road's last point, which lies just inside Tin Town's gate.
  const gatePoint = path[0].position;
  const home = {loaded: 4, picked: 4, index: step.home.length - 2};
  const outside = {x: gatePoint.x, y: 0, z: gatePoint.z + 80};
  result = stepDay4Girders(step, home, moving(outside), .1);
  assert.equal(marker(result).id, path[0].id, 'outside the fence the marker shows the gate, not the yard beyond the fence');
  result = stepDay4Girders(step, result.state, moving({x: gatePoint.x, y: 0, z: gatePoint.z + 5}), .1);
  assert.equal(marker(result).id, step.drop.id, 'through the gate the marker shows the forge yard');
});

test('the haul marker waits for the truck: it never runs ahead of the road point after the nearest one', () => {
  // DAY-4-HAUL-AND-TOWER (hand drive, 7 December 2026): the marker reached the pile half a second after the haul began.
  const step = day4GirdersStep(), path = step.path;
  const marker = result => result.requests.find(request => request.type === 'marker').place;
  const along = place => path.findIndex(row => row.id === place.id);
  const moving = carPosition => ({carPosition, speedKmh: 10});
  // A truck standing at the start of the road for two seconds of game steps still sees the next road point.
  let result = stepDay4Girders(step, {}, moving(path[0].position), .1);
  for (let i = 0; i < 120; i++) result = stepDay4Girders(step, result.state, moving(path[0].position), 1 / 60);
  assert.equal(along(marker(result)), 1, 'a truck at the first road point is shown the second one');
  // Driven point by point along the road, the marker is always the next point ahead.
  for (let k = 1; k < path.length - 2; k++) {
    for (let i = 0; i < 30; i++) result = stepDay4Girders(step, result.state, moving(path[k].position), 1 / 60);
    assert.equal(along(marker(result)), k + 1, `a truck at road point ${k} is shown point ${k + 1}`);
  }
  // Home: once the fourth girder is on, the marker starts from the pile end of the road, not from the gate.
  // DAY-4-PILE-AND-PROMPTS: the way home leaves the pile for the road's last point but one, not back round the bay's turn.
  const home = stepDay4Girders(step, {loaded: 4, picked: 4, index: 0}, moving(path[path.length - 1].position), 1 / 60);
  assert.equal(marker(home).id, step.home[1].id, 'leaving the pile loaded, the marker shows the next road point toward home');
  assert(!path.slice(-3, -1).some(row => row.id === marker(home).id), 'and it is not one of the bay\'s two turning points');
});

test('nobody stands inside the tower the crane raises: Tin Town’s folk row is away and the watchers stand clear', () => {
  // DAY-4-HAUL-AND-TOWER (hand drive, 7 December 2026): the tower went up on the row of Tin Town's standing folk, with
  // Auntie Solder and Moss inside its legs.
  const step = day4CraneStep(), tower = craneTowerPlace(forgePlan(), 1);
  const clear = WATCHTOWER.foot * Math.SQRT2 + .4;
  const inside = at => Math.hypot(at.x - tower.x, at.z - tower.z) < clear;
  for (const person of step.chapterStage.positions) assert(!inside(person.position), person.id + ' stands clear of the legs');
  const grid = createJobSolidGrid();
  grid.setTownPeople(true);
  assert(grid.townPeople.some(inside), 'the folk row stands where the tower goes up, so the step must send it away');
  assert.equal(step.townFolkAway, true);
  // The town's drawing of the row: seven roots, Auntie Solder's with her fitted body.
  const folk = new THREE.Group(), roots = ['auntie-solder', 'moss', 'tin-town-resident-1', 'tin-town-resident-2',
    'tin-town-resident-3', 'ash-man-raider-1', 'ash-man-raider-2'].map((id, index) => {
    const root = new THREE.Group();
    root.name = id + '_root';
    root.position.set((index - 3) * 1.65, 0, 0);
    folk.add(root);
    return root;
  });
  const bone = new THREE.Bone(), body = new THREE.SkinnedMesh(new THREE.BoxGeometry(.5, 1.7, .4), new THREE.MeshStandardMaterial());
  const weights = body.geometry.attributes.position.count * 4;
  body.geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(weights).fill(0), 4));
  body.geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({length: weights}, (_, i) => i % 4 ? 0 : 1), 4));
  const dressed = new THREE.Group();
  dressed.add(bone, body);
  body.bind(new THREE.Skeleton([bone]));
  const view = createBrandAuntie();
  view.install(folk, dressed);
  const townAuntie = folk.getObjectByName('Auntie Solder in Tin Town');
  const drawn = () => [townAuntie, ...roots.slice(1)].filter(node => node.visible).map(node => node.name);
  const job = at => ({job: {steps: [at], stepIndex: 0}});
  assert.equal(drawn().length, 7);
  view.update(job(step));
  assert.deepEqual(drawn(), [], 'the whole row is away while the tower goes up');
  view.update(job({id: 'kiln-count'}));
  assert.equal(drawn().length, 7, 'the row stands again once the crane is done');
  view.dispose();
});

test('three fire rules affect the same hearth, word and fence over both nights', () => {
  const initial = createDay4(fact(world(), road(3)));
  const want = [[1, 3, 3, 'west-fence-mended'], [2, 3, 5, 'day-4-families-inside'], [1, 2, 2, 'day-4-families-turned-away']];
  for (const [i, rule] of FIRE_RULES.entries()) {
    const picked = answerDay4(initial, 'rule', rule);
    const [tonight, tomorrow, spokenWord, mark] = want[i];
    assert.equal(hearthHeatNeeded(picked.ledger), tonight);
    assert.equal(hearthHeatNeeded(bankHearth(picked.ledger).ledger), tomorrow);
    assert.equal(picked.ledger.roadWord, spokenWord);
    assert(picked.ledger.marks.includes(mark));
  }
});

const paidRaid = {night: 4, outcome: 'paid', embersTaken: 0, embersPaid: 2,
  lampsStillLit: ['mast'], marks: ['paid-over-wall'], towerBurned: null};
test('banking Day 4 pays a keeper once and counts the same shared heat as Day 3', () => {
  const initial = fact(world(), mark('walkers-inside'));
  const shared = {...initial, ledger: {...initial.ledger, extraHeatFrom: 3}};
  const taught = keepRoutine(shared, {...routineFor(shared), learner: 'dace', lessonLoad: 60, share: .7, running: true});
  const prepared = createDay4(taught);
  const beforeRaid = prepareDay4Evening(prepared, {});
  const routine = routineFor(beforeRaid.world);
  assert.equal(routine.tally.runs, 1);
  const applied = applyDay4Raid(beforeRaid, paidRaid);
  const dawn = finishDay4(applied);
  assert.equal(dawn.ledger.night, 5);
  assert.equal(hearthHeatNeeded(beforeRaid.ledger), 2);
  assert.equal(money(dawn), money(beforeRaid) - 4);
  assert.equal(routineFor(dawn.world).tally.runs, 1);
  assert.equal(finishDay4(dawn), dawn);
  assert(dawn.ledger.marks.includes('ash-raid-lamp/4/mast'));
  assert(dawn.ledger.marks.includes('paid-over-wall'));
  assert.equal(applyDay4Raid(applied, paidRaid), applied);
  const rendered = day4Page(fact(world(), mark('school-fire-one-night')).ledger);
  assert(rendered.memories.includes('The school has fire for one night.'));
});

function withApp(check) {
  const oldStorage = globalThis.localStorage, oldCancel = globalThis.cancelAnimationFrame;
  const memory = new Map();
  let saving = true;
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => {
    if (!saving) throw new Error('Forced test storage refusal');
    memory.set(key, String(value));
  }, removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame = () => {};
  try {
    const app = new App();
    app.audio.unlock = () => {};
    const flags = new Set(['hidden-road', 'story-choices', 'story-day-3']);
    app.duel.featureFlags = {enabled: id => flags.has(id)};
    const profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    const begin = beginLedger(profile, {seed: 37, night: 4, embers: 9}).profile;
    app.profile = {...begin, story: {...begin.story,
      ledger: {...fact(world(), road(3), mark('paid-ash-toll')).ledger, version: 1}}};
    assert(app._saveProfile());
    assert(app.visitWasteland());
    assert(!app.startChapter('story-day-4'));
    flags.add('story-day-4');
    assert(app.startChapter('story-day-4'));
    const job = () => app.duel.state.arena.worldJob;
    const step = () => job().job.steps[job().job.stepIndex];
    const tick = (seconds = .08) => app.advance(seconds);
    function speak() {
      tick();
      for (let i = 0; i < 14; i++) {
        const screen = job().job.stepState.screen;
        if (!['lines', 'thoughts', 'answer'].includes(screen?.phase)) return;
        const id = step().id;
        job().talkAction = {type: 'advance'};
        tick();
        if (step()?.id !== id) return;
      }
      throw new Error('Speech did not finish');
    }
    function choose(prefix) {
      speak();
      const index = job().job.stepState.screen.options.findIndex(row => row.words.startsWith(prefix));
      assert(index >= 0, prefix);
      job().talkAction = {type: 'select', index};
      tick();
    }
    check({app, job, step, tick, speak, choose, memory, saving: value => { saving = value; }});
  } finally {
    globalThis.localStorage = oldStorage;
    globalThis.cancelAnimationFrame = oldCancel;
  }
}

function payRaid({app, job, step, tick, speak, choose}, beforeFinish = () => {}) {
  assert.equal(step().id, 'gate');
  tick();
  assert.match(job().job.stepState.screen.line.words, /queue of people/);
  speak();
  assert.equal(step().id, 'dot');
  choose("I can't spare any embers");
  choose("I'm sorry, Miss Quill");
  speak();
  choose('Bess will have to stay');
  choose('Keep the wood');
  choose('Stay in Tin Town');
  tick(4);
  speak();
  choose('Fire for work');
  speak();
  speak();
  assert.equal(step().kind, 'town-raid');
  assert.equal(step().count, 4);
  assert.equal(step().bankCost, 1);
  assert(step().memory.offer);
  assert(step().entries.every(row => row.side !== 'west'));
  tick();
  const tap = () => {
    app.keys.KeyF = true;
    tick();
    app.keys.KeyF = false;
    tick();
  };
  tap();
  assert.equal(job().job.stepState.phase, 'offer');
  tap();
  beforeFinish();
  // 26 seconds, not 22: the closing line about the two families is longer now, so its caption stays up longer.
  tick(26);
}

// DAY-4-SHIPS: through the App, take the embers to the ships, put the car at the road's end, and walk the arrival.
async function shipsArrival(difficulty) {
  await prepareShipsSolids({enabled: id => id === 'story-day-4'});
  let seen;
  withApp(rig => {
    const {app, job, step, tick, speak, choose} = rig;
    app.duel.state.cpuDifficulty = difficulty;
    assert.equal(step().id, 'gate');
    tick();
    speak();
    choose("I can't spare any embers");
    choose("I'm sorry, Miss Quill");
    speak();
    choose('Bess will have to stay');
    choose('Keep the wood');
    choose('Take the embers to the ships');
    tick();
    assert.equal(step().id, 'ships-drive');
    const drive = step();
    const state = app.duel.state, end = drive.path.at(-1).position;
    const front = {what: drive.what, coldFactor: drive.coldFactor, kind: drive.kind};
    assert.equal(state.arena.worldJob.day3Ships?.solidsReady, true, 'Day 4 stands the ships with their solids');
    // Put the car on each waypoint of the road in turn, then at rest 30 m short of its end, inside the ring.
    const place = spot => {
      const near = app.duel.course.nearest(spot.x, spot.z, state.s);
      Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral, speedMph: 0});
      // A jump of 100 m is no drive: keep the pot whole, so this test follows the step and not the cooling.
      if (job().job.stepState.pot) job().job.stepState.pot = {...job().job.stepState.pot, lumps: 2, ember: 80};
      tick(.1);
    };
    for (const row of drive.path.slice(0, -1)) place(row.position);
    place({x: end.x + 30, z: end.z});
    for (let i = 0; i < 6 && step().id === 'ships-drive'; i++) tick(.25);
    seen = {front, afterDrive: step().id, ships: job().chapter.shipsDelivered};
    if (step().id === 'ships-thanks') {
      speak();
      assert.equal(step().id, 'kiln-count', 'the thanks ends in the cut to the kiln');
      tick(.25);
      const car = worldJobPosition(app.duel, state), home = NIGHT_2_SITES.car;
      seen.carFromHome = Math.hypot(car.x - home.x, car.z - home.z);
      seen.onFoot = state.onFoot || !!state.fighter;
    }
  });
  return seen;
}

test('at the ships the fire is said, the ships stand, Imre thanks the player, and the cut brings the car home', async () => {
  const medium = await shipsArrival('medium');
  assert.match(medium.front.what, /about thirteen minutes/);
  assert.equal(medium.front.coldFactor, day4ShipsPot('medium').coldFactor);
  const easy = await shipsArrival('easy');
  assert.match(easy.front.what, /about sixteen minutes/);
  assert.equal(easy.front.coldFactor, day4ShipsPot('easy').coldFactor);
  assert.equal(easy.afterDrive, 'ships-thanks', 'the arrival is a moment of its own');
  assert(easy.ships, 'the pot is kept');
  assert(easy.onFoot, 'the player is on foot at the kiln');
  assert(easy.carFromHome < 25, 'the car stands by the gate at Tin Town, not at the ships (' + easy.carFromHome + ' m)');
});

test('boxed in on the ships road, handing the pot down also brings the car home with the cut', async () => {
  await prepareShipsSolids({enabled: id => id === 'story-day-4'});
  withApp(rig => {
    const {app, job, step, tick, speak, choose} = rig;
    app.duel.state.cpuDifficulty = 'medium';
    tick();
    speak();
    choose("I can't spare any embers");
    choose("I'm sorry, Miss Quill");
    speak();
    choose('Bess will have to stay');
    choose('Keep the wood');
    choose('Take the embers to the ships');
    tick();
    assert.equal(step().id, 'ships-drive');
    const state = app.duel.state, spot = step().path[3].position;
    const near = app.duel.course.nearest(spot.x, spot.z, state.s);
    Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral, speedMph: 0});
    // The riders close on the car as raiders do; hold the two at its side each step, as a real pair does when it has boxed a car in.
    for (let i = 0; i < 30 && step().id === 'ships-drive'; i++) {
      const me = worldJobPosition(app.duel, state);
      job().actors.filter(actor => actor.id.startsWith('day-4-ships-rider-')).forEach((rider, side) => {
        rider.position = {...me, x: me.x + (side ? 7 : -7)};
      });
      tick(.25);
    }
    assert.equal(step().id, 'ships-surround', 'two riders at the car, the car at rest: boxed in');
    speak();
    choose('Hand the pot down');
    for (let i = 0; i < 6 && step().id !== 'kiln-count'; i++) tick(.25);
    assert.equal(step().id, 'kiln-count');
    tick(.25);
    const car = worldJobPosition(app.duel, state), home = NIGHT_2_SITES.car;
    assert(Math.hypot(car.x - home.x, car.z - home.z) < 25, 'the car is at the gate, not on the ships road');
    assert.equal(job().chapter.outingDone, true, 'the outing is settled');
    assert.equal(job().chapter.shipsDelivered, false, 'a pot handed down is not delivered');
  });
});

test('the App opens Day 4, asks the queue and banks the raid only once', () => {
  withApp(rig => {
    const {app, job} = rig;
    payRaid(rig);
    assert.equal(job().townRaidResult.outcome, 'paid');
    assert.equal(savedLedger(app.profile).night, 5);
    assert.equal(savedLedger(app.profile).stocks.embers, 6);
    const done = app.profile;
    assert.equal(settleDay4(done, job().chapter).changed, false);
    assert.equal(settleDay4(done, job().chapter).replay, undefined);
    assert(job().chapter.completed);
  });
});

test('a refused Day 4 dawn save leaves the previous registry and day untouched', () => {
  withApp(rig => {
    const {app, job, memory, saving} = rig;
    const previous = [...memory];
    payRaid(rig, () => saving(false));
    assert.deepEqual([...memory], previous);
    assert.equal(savedLedger(app.profile).night, 4);
    assert(job().chapter.completed);
    const result = app.duel.state.result ?? app.duel.state.arena.result;
    assert.match(result?.night2SaveIssue ?? '', /could not be saved/);
    saving(true);
    const recovered = settleDay4(app.profile, job().chapter);
    assert(recovered.changed);
    assert.equal(savedLedger(recovered.profile).night, 5);
    assert.equal(settleDay4(recovered.profile, job().chapter).changed, false);
  });
});

test('Day 4 only offers and replaces a replay on its unchanged, original telling', () => {
  withApp(rig => {
    const {app, job} = rig;
    const opening = app.profile;
    payRaid(rig);
    const finished = job().chapter;
    const sameCareerChanged = recordLedgerChoice(opening, 4, {id: 'elsewhere', effects: [mark('different-choice')]}).profile;
    const foreignOpening = beginLedger({}, {seed: 484, night: 4, embers: 8}).profile;
    const foreign = bankLedgerHearth(foreignOpening, 4).profile;
    const stale = [sameCareerChanged, foreign];
    for (const profile of stale) {
      const refused = settleDay4(profile, finished);
      assert.equal(refused.ok, false);
      assert.equal(refused.replay, undefined);
      assert.equal(refused.profile, profile);
      assert.equal(keepDay4Replay(profile, finished, JSON.stringify(savedLedger(profile))).changed, false);
    }

    const old = bankLedgerHearth(opening, 4).profile;
    const oldLedger = savedLedger(old);
    const replayChapter = {...finished, savedAtStart: {ledger: oldLedger, open: savedOpenRecord(old)}};
    const offered = settleDay4(old, replayChapter);
    assert(offered.replay?.differences.some(row => row.slot === 'marks' && row.key === 'paid-over-wall'));
    assert(!offered.changed);
    assert.equal(offered.profile, old);
    const wrongOpen = {...old, story: {...old.story, open: app.profile.story.open}};
    assert.equal(settleDay4(wrongOpen, replayChapter).replay, undefined);
    assert.equal(keepDay4Replay(wrongOpen, replayChapter, offered.replay.expected).changed, false);
    assert.equal(keepDay4Replay(old, replayChapter, '{}').changed, false);
    const replaced = keepDay4Replay(old, replayChapter, offered.replay.expected);
    assert(replaced.ok && replaced.changed);
    assert.equal(savedLedger(replaced.profile).night, 5);
    assert(savedLedger(replaced.profile).marks.includes('paid-over-wall'));
    assert.equal(keepDay4Replay(replaced.profile, replayChapter, offered.replay.expected).changed, false);
  });
});

test('a legitimate same-career change during Day 4 remains on disk when the old run finishes', () => {
  withApp(rig => {
    const {app, job, memory} = rig;
    let updatedBytes;
    payRaid(rig, () => {
      const saved = recordLedgerChoice(app.profile, 4, {id: 'while-out', effects: [mark('other-progress')]}).profile;
      app.profile = saved;
      assert(app._saveProfile());
      updatedBytes = [...memory];
    });
    assert(job().chapter.completed);
    assert.equal(savedLedger(app.profile).night, 4);
    assert(savedLedger(app.profile).marks.includes('other-progress'));
    assert.deepEqual([...memory], updatedBytes);
    assert.equal(app.duel.state.arena.result.night2Replay, undefined);
    assert.match(app.duel.state.arena.result.night2SaveIssue, /saved day has changed/);
  });
});

// DAY-4-SCREENS: where a point of the ground stands in a scene camera's picture, as percentages across and down.
const seen = (view, x, y, z) => {
  const camera = new THREE.PerspectiveCamera(view.fov, 16 / 9, .5, 2000);
  camera.position.set(view.position.x, view.position.y, view.position.z);
  camera.lookAt(view.target.x, view.target.y, view.target.z);
  camera.updateMatrixWorld();
  const point = new THREE.Vector3(x, y, z).project(camera);
  return {across: (point.x + 1) * 50, down: (1 - point.y) * 50, ahead: point.z < 1};
};

test('the crane lines name the player\u2019s keys and say what each does and how long it takes', () => {
  const keys = {hook: 'F', swing: '\u2192', lift: '\u2191 / W'};
  const hook = day4CraneLine({}, keys), swing = day4CraneLine({hooked: true, slew: .3}, keys), lift = day4CraneLine({hooked: true, slew: 1, lift: .2}, keys);
  assert.equal(hook, 'Press F to hook the tower frame.');
  assert.match(swing, /^Hold \u2192 to swing the frame to the right, over its footings\. The swing takes about three seconds/);
  assert.match(swing, /stays where it stops/, 'the swing is described');
  assert.match(lift, /^Hold \u2191 \/ W to raise the frame\. It takes about four seconds, and then it has to stand for three\.$/);
  assert.equal(day4CraneLine({hooked: true, slew: 1, lift: 1}, keys), '');
  assert(!/accelerator|Interact|Steer right/.test(lift + hook), 'the key, not the control\u2019s name');
  // Without names, the lines name the controls and no key at all.
  for (const state of [{}, {hooked: true, slew: .3}, {hooked: true, slew: 1, lift: .2}])
    assert(!/\b[A-Z]\b|arrow|\u2192|\u2191/.test(day4CraneLine(state)), 'the fallback names no key: ' + day4CraneLine(state));
  // The hud reads the names from the car's own bindings.
  const model = state => worldHudModel({worldJob: {job: {steps: [day4CraneStep()], stepIndex: 0, stepState: state}}, controlOptions: {}}).line;
  assert.equal(model({}), 'Press F to hook the tower frame.');
  assert.match(model({hooked: true, slew: .2}), /^Hold \u2192 to swing/);
  assert.match(model({hooked: true, slew: 1, lift: .1}), /^Hold \u2191 \/ W to raise the frame/);
});

test('the raised tower stands under the crane\u2019s hook in the middle of the picture, and the watchers stand apart', () => {
  const step = day4CraneStep(), view = step.sceneCamera, plan = forgePlan(), tower = craneTowerPlace(plan, 1);
  const foot = seen(view, tower.x, 0, tower.z), top = seen(view, tower.x, 9, tower.z), mast = seen(view, plan.tower.x, 0, plan.tower.z);
  assert(foot.ahead && top.ahead && mast.ahead);
  assert(foot.across >= 40 && foot.across <= 52, 'the tower stands in the middle of the picture (' + foot.across.toFixed(0) + '%)');
  assert(Math.abs(foot.across - top.across) < 3, 'its top is over its foot');
  assert(mast.across - foot.across >= 12 && mast.across - foot.across <= 25, 'the crane\u2019s mast stands to its right, the hook between');
  const people = step.chapterStage.positions.map(person => ({id: person.id, ...seen(view, person.position.x, 1.2, person.position.z)}))
    .sort((a, b) => a.across - b.across);
  assert.equal(people.length, 3);
  for (let i = 1; i < people.length; i++) assert(people[i].across - people[i - 1].across >= 4,
    `${people[i - 1].id} and ${people[i].id} overlap (${people[i - 1].across.toFixed(1)}% and ${people[i].across.toFixed(1)}%)`);
  for (const person of people) {
    assert(person.ahead && person.across > mast.across && person.across < 92 && person.down > 55 && person.down < 85,
      `${person.id} shows plainly (${person.across.toFixed(0)}%, ${person.down.toFixed(0)}%)`);
  }
  // The arm sweeps the sector round its mast from bearing -60 to -106 degrees as it lifts the frame, 11 m out: the watchers
  // stand beside it, not in it (the ground rows of DAY-4-HAUL-AND-TOWER keep the finished tower's legs clear as well).
  for (const person of step.chapterStage.positions) {
    const dx = person.position.x - plan.tower.x, dz = person.position.z - plan.tower.z, bearing = Math.atan2(dx, dz) * 180 / Math.PI;
    assert(Math.hypot(dx, dz) > 12 || bearing > -50 || bearing < -116, person.id + ' stands in the crane\u2019s sweep');
  }
});

test('the hearth\u2019s camera keeps the two who speak in the left third, clear of the rule\u2019s choices', () => {
  const job = day4Job(37, {world: world()}), steps = ['rule', 'rule-reply', 'raid-intro'].map(id => job.steps.find(step => step.id === id));
  const stage = steps[0].chapterStage, view = steps[0].sceneCamera;
  assert(view?.fov, 'the rule has a camera');
  for (const step of steps) assert.deepEqual(step.sceneCamera, view, step.id + ' looks the same way');
  assert.deepEqual(['auntie-solder', 'cinder'], stage.positions.map(person => person.id).sort());
  for (const person of stage.positions) {
    const head = seen(view, person.position.x, 1.75, person.position.z), feet = seen(view, person.position.x, 0, person.position.z);
    // The choices begin a third of the way across (src/story/talk-view.css, `left: calc(100% / 3 + 12px)`).
    for (const at of [head, feet]) assert(at.ahead && at.across >= 6 && at.across <= 31 && at.down >= 25 && at.down <= 85,
      `${person.id} is in the left third (${at.across.toFixed(0)}% across, ${at.down.toFixed(0)}% down)`);
  }
  const [auntie, cinder] = ['auntie-solder', 'cinder'].map(id => stage.positions.find(person => person.id === id));
  assert(Math.hypot(auntie.position.x - cinder.position.x, auntie.position.z - cinder.position.z) >= 1.5, 'the two do not stand in each other');
});

// DAY-4-LIGHT-AND-STEP: the evening steps of Day 4 are lit as the raid after them is.
import {stepEveningAmount, townEveningAmount} from '../src/world-job-camera.js';
test('the kiln, the rule and the raid\'s call are lit as dusk, as the raid after them is; the day before them is not', () => {
  const job = day4Job(37, {world: world()});
  const at = id => ({arena: {mode: 'world-job', worldJob: {job: {...job, stepIndex: job.steps.findIndex(row => row.id === id), stepState: {}}}}});
  const raid = townEveningAmount(at('town-raid'));
  assert.equal(raid, 1, 'the raid is lit as dusk from its first moment');
  for (const id of ['kiln-count', 'kiln', 'ships-broken', 'rule', 'rule-reply', 'raid-intro'])
    assert.equal(stepEveningAmount(at(id)), raid, id + ' is lit as the raid is');
  for (const id of ['gate', 'woodpile', 'outing', 'ships-drive', 'haul-girders', 'pie'])
    assert.equal(stepEveningAmount(at(id)), 0, id + ' stays in daylight');
});

// DAY-4-ROAD-AND-RINGS: the hairpin where the ridge spur meets the salt road is signed.
import {DAY_4_SHIPS_BEND as BEND_SIGN, sharpestBend as sharpestBendOf, stepDay4Ships as stepShipsBend} from '../src/world/jobs/day-4-outing.js';
test('the ships road signs its hairpin once, to a car going fast, 450 m short of it', () => {
  const step = day4ShipsStep(world().ledger), bend = step.bend;
  assert.equal(sharpestBendOf(step.path.map(row => row.position)).turn > 1.4, true, 'the sharpest corner of the marked road is a bend of over 80 degrees');
  assert(Math.hypot(bend.position.x - 1213, bend.position.z + 1953) < 150, 'the sign is at the spur\'s join with the salt road');
  assert(step.path.some(row => row.name === BEND_SIGN.name), 'the marker names the bend');
  const before = step.path.filter(row => Math.hypot(row.position.x - bend.position.x, row.position.z - bend.position.z) < bend.warnMetres);
  const spot = before[0].position;
  const at = (kmh, state = {}, position = spot) => stepShipsBend(step, state, {carPosition: position, speedKmh: kmh, actors: [],
    safeKmh: Infinity}, .1);
  const fast = at(120);
  assert.deepEqual(fast.events.filter(event => event.type === 'day4Bend').map(event => event.text), [BEND_SIGN.text]);
  assert.equal(fast.state.bendWarned, true);
  assert.equal(at(120, fast.state).events.some(event => event.type === 'day4Bend'), false, 'it speaks once');
  assert.equal(at(40).events.some(event => event.type === 'day4Bend'), false, 'a careful car is not nagged');
  assert.equal(at(150, {}, step.path[2].position).events.some(event => event.type === 'day4Bend'), false, 'it is silent far from the bend');
  assert.doesNotMatch(BEND_SIGN.text, /—/);
});

// DAY-4-ROAD-AND-RINGS: the loading ring is clear of the wrecks, and the lane to the forge ring is wider than a flatbed and a half.
import {SOLID_GRID as BASE_SOLIDS} from '../src/world/scablands-solids.js';
const distanceToSolid = (solid, x, z) => {
  let best = Infinity;
  for (const sign of [1, -1]) {
    const cos = Math.cos(solid.heading ?? 0), sin = Math.sin(solid.heading ?? 0) * sign, dx = x - solid.x, dz = z - solid.z;
    const u = dx * cos - dz * sin, v = dx * sin + dz * cos;
    best = Math.min(best, Math.hypot(Math.max(Math.abs(u) - solid.halfX, 0), Math.max(Math.abs(v) - solid.halfZ, 0)));
  }
  return best;
};
const clearanceAt = (x, z) => Math.min(...BASE_SOLIDS.near(x - 80, z - 80, x + 80, z + 80, 5)
  .filter(solid => (solid.height ?? 9) > .9).map(solid => distanceToSolid(solid, x, z)));
const FLATBED_WIDTH = 2 * 1.35;

test('the Boneyard loading ring leaves the truck room to drive away forwards, clear of every wreck', () => {
  const step = day4GirdersStep(), ring = step.pile;
  assert.equal(step.path.at(-1).position.x, ring.position.x, 'the road ends in the ring');
  const clear = clearanceAt(ring.position.x, ring.position.z);
  assert(clear >= ring.radius + 20, `the nearest wreck is ${clear.toFixed(1)} m from the ring's centre: a truck stopped anywhere in it has 20 m ahead`);
  // The wreck the truck used to face stands where the ring was.
  assert(clearanceAt(4274, 3062) < 5, 'the old place was against the wreck (3.6 m)');
});

// DAY-4-PILE-AND-PROMPTS: the road turns round in a bay before the pile, so the truck stops facing home, not the Boneyard's bomber.
import {PILE_BAY} from '../src/world/jobs/day-4-outing.js';
test('the road turns round in a bay and reaches the pile heading home, with open ground all round the turn', () => {
  const step = day4GirdersStep(), path = step.path, ring = step.pile;
  const [mouth, far, last] = path.slice(-3).map(row => row.position);
  assert.equal(path.slice(-3).filter(row => /bay-/.test(row.id)).length, 2, 'the road ends with the two points of the bay and the pile');
  // The last leg runs from the bay's far end to the pile: it must point the way the truck goes home (the pile towards the road's last point).
  const heading = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const home = heading(ring.position, step.home[1].position), arrival = heading(far, last);
  const turned = Math.abs(Math.atan2(Math.sin(arrival - home), Math.cos(arrival - home)));
  assert(turned < 35 * Math.PI / 180, `the truck reaches the pile ${(turned * 57.3).toFixed(0)} degrees off the way home`);
  assert(Math.hypot(far.x - last.x, far.z - last.z) >= PILE_BAY.back - 1, 'the last leg is long enough to straighten the truck');
  assert(Math.hypot(far.x - mouth.x, far.z - mouth.z) >= PILE_BAY.across - PILE_BAY.mouth - 1, 'the turn across is wide enough for a flatbed to come round');
  for (const [name, at] of [['mouth', mouth], ['far end', far], ['pile', last]]) {
    const clear = clearanceAt(at.x, at.z);
    assert(clear >= 40, `the bay's ${name} is ${clear.toFixed(1)} m from the nearest wreck: a flatbed needs room to come round`);
  }
  // Out the way the wrecks stand is unchanged: they are still solid, and the old place was still against one.
  assert(clearanceAt(4274, 3062) < 5, 'the bomber stays where it was');
  // The marker on the way home never leads back through the bay.
  assert(step.home.every(row => !/bay-/.test(row.id)), 'the way home skips the bay');
});

test('the lane from the town gate to the forge ring is wider than a flatbed and a half', () => {
  const ring = day4GirdersStep().drop.position, gate = {x: 5975, z: 62};
  let narrowest = Infinity;
  const steps = Math.ceil(Math.hypot(ring.x - gate.x, ring.z - gate.z));
  for (let i = 0; i <= steps; i++) {
    const x = gate.x + (ring.x - gate.x) * i / steps, z = gate.z + (ring.z - gate.z) * i / steps;
    narrowest = Math.min(narrowest, 2 * clearanceAt(x, z));
  }
  assert(narrowest >= 1.5 * FLATBED_WIDTH, `the lane is ${narrowest.toFixed(1)} m wide at its narrowest, a flatbed is ${FLATBED_WIDTH} m`);
  const gateWidth = Math.hypot(5981 - 5969, 0) - 2.2;
  assert(gateWidth >= 1.5 * FLATBED_WIDTH, 'the gate opening is wider than a flatbed and a half');
});

test('the hud shows the pot\u2019s heat and its lumps on the ships road, so a lump can be seen fading', () => {
  const step = day4ShipsStep(world().ledger), pot = {ember: 31, lumps: 2, rate: 0, joltCount: 1, out: false};
  const model = worldHudModel({worldJob: {job: {steps: [step], stepIndex: 0, stepState: {pot}}}, controlOptions: {}});
  assert.deepEqual(model.ember, {value: 31, max: 100, out: false, rate: 0, jolts: 1, lumps: 2, relights: 0});
});


// DAY-4-ARRIVAL-AND-GATE: the ships' ring stands well clear of every hull.
import {SHIPS_RING_BACK} from '../src/world/jobs/day-4-outing.js';

test('the ships ring is 25 m clear of every hull beyond its far edge, so pulling up in it never meets a hull', async () => {
  await prepareShipsSolids({enabled: id => id === 'story-day-4'});
  const step = day4ShipsStep(world().ledger), ring = step.destination.position, radius = step.destination.radius;
  const hulls = shipsHullSolids().filter(row => row.base + row.height > .3);
  const nearest = Math.min(...hulls.map(solid => Math.hypot(Math.max(Math.abs(ring.x - solid.x) - solid.halfX, 0), Math.max(Math.abs(ring.z - solid.z) - solid.halfZ, 0))));
  assert.equal(radius, 36, 'the ring is 36 m across its radius');
  assert(nearest >= radius + 25, `the nearest hull is ${nearest.toFixed(1)} m from the ring's centre; a car pulling up at 56 km/h needs 25 m beyond the ring's far edge (${radius} m)`);
  assert(SHIPS_RING_BACK >= 60);
});

// DAY-4-ARRIVAL-AND-GATE: a girder comes off only for a real jolt or a run above the ground's safe speed, and the screen says which.
import {GIRDER_KNOCKED_TEXT, GIRDER_SHAKEN_TEXT} from '../src/world/jobs/day-4-outing.js';

test('plates at 38 to 55 km/h shake no girder loose, a flat-out run does, and the screen names the cause', () => {
  const step = day4GirdersStep(), start = {x: 5487, y: 0, z: 1015};
  const run = (kmh, metres, extra = {}) => {
    let state = {loaded: 4, picked: 4}, events = [];
    for (let m = 0; m < metres; m += kmh / 3.6 * .05) {
      const result = stepDay4Girders(step, state, {carPosition: start, speedKmh: kmh, difficulty: 'medium', actors: [], hitKmh: 0,
        groundRegion: 'scab-plates', roughness: .55, safeKmh: 50, ...extra}, .05);
      state = result.state;
      events.push(...result.events.filter(event => event.type === 'day4GirderDropped'));
    }
    return {state, events};
  };
  for (const kmh of [38, 45, 50, 55]) assert.equal(run(kmh, 2000).events.length, 0, kmh + ' km/h on plates, two kilometres of it, loses nothing');
  const flat = run(140, 2000);
  assert(flat.events.length > 0, 'a flat-out run over plates shakes a girder loose');
  assert.equal(flat.events[0].text, GIRDER_SHAKEN_TEXT);
  const knock = run(45, 1, {hitKmh: 60, severeHit: true});
  assert.equal(knock.events[0].text, GIRDER_KNOCKED_TEXT, 'a hard knock says so');
  for (const text of [GIRDER_KNOCKED_TEXT, GIRDER_SHAKEN_TEXT]) assert.doesNotMatch(text, /—/);
  assert.match(GIRDER_SHAKEN_TEXT, /rough ground/);
});

import {GATE_PASS_METRES} from '../src/world/jobs/day-4-outing.js';

test('on the way home the marker keeps the flatbed on the gate line until its tail is clear of the gate posts', () => {
  const step = day4GirdersStep(), gate = {x: 5975, z: 62}, TAIL = 3.25, POST = 1.05;
  const marker = z => stepDay4Girders(step, {loaded: 4, picked: 4, index: step.home.length - 1}, {carPosition: {x: 5975, y: 0, z}, speedKmh: 20}, .1)
    .requests.find(request => request.type === 'marker').place;
  let flip = null;
  for (let z = 90; z >= 20; z -= .25) if (marker(z).id === step.drop.id) { flip = z; break; }
  assert(flip !== null, 'the yard is shown once the truck is well in');
  assert(flip + TAIL + POST < gate.z, `the marker turns to the yard at z ${flip}, with the truck's tail at ${(flip + TAIL).toFixed(1)}: the gate posts stand at ${gate.z}`);
  assert.equal(GATE_PASS_METRES, 10);
  assert.equal(marker(gate.z).id, step.path[0].id, 'at the gate line the marker still shows the way straight through');
});

// DAY-4-ARRIVAL-AND-GATE: the real riders, on Medium. A car that stops on the ridge road is closed in on by both riders of the group,
// which the step reads as the surround; a car that keeps moving is not boxed; and the first charge of a group is called once.
import {DAY_4_RIDER_CALLS, DAY_4_SURROUND} from '../src/world/jobs/day-4-surround.js';

async function ridgeStop({seconds = 45} = {}) {
  await prepareShipsSolids({enabled: id => id === 'story-day-4'});
  let seen;
  withApp(rig => {
    const {app, job, step, tick, speak, choose} = rig;
    app.duel.state.cpuDifficulty = 'medium';
    tick(); speak();
    choose("I can't spare any embers"); choose("I'm sorry, Miss Quill"); speak(); choose('Bess will have to stay'); choose('Keep the wood'); choose('Take the embers to the ships');
    tick();
    assert.equal(step().id, 'ships-drive');
    const calls = [], callout = app.duel._storyCallout.bind(app.duel);
    app.duel._storyCallout = (text, ...rest) => { calls.push(text); return callout(text, ...rest); };
    const state = app.duel.state, riders = () => job().actors.filter(actor => actor.id.startsWith('day-4-ships-rider-'));
    // The car comes to rest on the road about 100 m short of the first group; the riders are the game's own.
    const first = step().waitingActors.find(actor => actor.id === 'day-4-ships-rider-0-0').start.position;
    const nearestRow = step().path.reduce((best, row, index) => Math.hypot(row.position.x - first.x, row.position.z - first.z) < best.d ?
      {index, d: Math.hypot(row.position.x - first.x, row.position.z - first.z)} : best, {index: 0, d: Infinity}).index;
    const spot = step().path[Math.max(0, nearestRow - 1)].position;
    const near = app.duel.course.nearest(spot.x, spot.z, state.s);
    Object.assign(state, {s: near.s, prevS: near.s, lateral: near.lateral, prevLateral: near.lateral, speedMph: 0});
    job().job.stepState.pot = {...job().job.stepState.pot, lumps: 2, ember: 90};
    for (let t = 0; t < seconds && step().id === 'ships-drive'; t += .05) {
      tick(.05);
      if (job().job.stepState.pot && t % 1 < .05) job().job.stepState.pot = {...job().job.stepState.pot, lumps: 2, ember: Math.max(job().job.stepState.pot.ember, 60)};
    }
    app.keys = {};
    seen = {step: step().id, calls, spot, riders: riders().length, debug: JSON.stringify({first, nearestRow, spot, car: worldJobPosition(app.duel, state), actors: riders().map(r => [r.position, r.pursuing]), st: job().job.stepState && {slow: job().job.stepState.slowSeconds, closing: job().job.stepState.closingIn, boxed: job().job.stepState.boxed}})};
  });
  return seen;
}

test('a car that stops on the ridge road is boxed by both real riders on Medium, and the call is said once', async () => {
  const seen = await ridgeStop();
  assert.equal(seen.riders >= 2, true, 'the group has two riders');
  assert.equal(seen.step, 'ships-surround', 'the surround is reached ' + seen.debug);
  assert.deepEqual(seen.calls.filter(text => DAY_4_RIDER_CALLS.includes(text)), [DAY_4_RIDER_CALLS[0]], 'the first group is named once');
  assert.equal(DAY_4_SURROUND.holdMetres < DAY_4_SURROUND.boxMetres, true, 'the riders hold inside the box');
  for (const text of DAY_4_RIDER_CALLS) assert.doesNotMatch(text, /—/);
});

test('the riders close in only on a car that has been slow for two seconds with two of them awake near it', () => {
  const step = day4ShipsStep(world().ledger), here = {x: 100, y: 0, z: 100};
  const riderAt = (id, x, pursuing = true) => ({id: 'day-4-ships-rider-0-' + id, position: {x, y: 0, z: 100}, health: 100, pursuing});
  const view = (kmh, actors) => ({carPosition: here, speedKmh: kmh, difficulty: 'medium', actors, safeKmh: Infinity});
  const pair = [riderAt(0, 150), riderAt(1, 50)];
  let result = {state: {}};
  for (let t = 0; t < 1.9; t += .1) result = stepDay4Ships(step, result.state, view(2, pair), .1);
  assert.equal(result.state.closingIn, false, 'not yet: slow for under two seconds');
  for (let t = 0; t < .3; t += .1) result = stepDay4Ships(step, result.state, view(2, pair), .1);
  assert.equal(result.state.closingIn, true, 'slow for two seconds with two awake within 60 m');
  const moving = stepDay4Ships(step, result.state, view(30, pair), .1);
  assert.equal(moving.state.closingIn, false, 'a car that moves again is rammed in turns, not closed in on');
  let lone = {state: {}};
  for (let t = 0; t < 4; t += .1) lone = stepDay4Ships(step, lone.state, view(2, [riderAt(0, 150), riderAt(1, 400, false)]), .1);
  assert.equal(lone.state.closingIn, false, 'one rider awake is not enough');
  const called = stepDay4Ships(step, {}, view(40, pair), .1);
  assert.deepEqual(called.events.filter(event => event.type === 'day4Riders').map(event => event.text), [DAY_4_RIDER_CALLS[0]]);
  assert.equal(stepDay4Ships(step, called.state, view(40, pair), .1).events.some(event => event.type === 'day4Riders'), false, 'once per group');
});

// DAY-4-RIDERS-CALL-PLATE: the riders' call stands on a dark plate that reaches 4.5 to 1 against its letters.
import {readFileSync} from 'node:fs';
test('the riders’ call is drawn on a dark plate, at least 4.5 to 1 against its letters, and the hud marks it', () => {
  const css = readFileSync(new URL('../src/world/world-hud.css', import.meta.url), 'utf8');
  const plate = css.match(/\.race-callout\.rider-call\{[^}]*background:#([0-9a-f]{6})([0-9a-f]{2})?/);
  const letters = css.match(/\.race-callout\.rider-call>b\{[^}]*color:#([0-9a-f]{6})/);
  assert(plate && letters, 'the plate and the letters are styled');
  const light = hex => { const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const [hi, lo] = [light(letters[1]), light(plate[1])].sort((a, b) => b - a);
  const contrast = (hi + .05) / (lo + .05);
  assert(contrast >= 4.5, `letters on the plate are ${contrast.toFixed(1)} to 1`);
  assert(parseInt(plate[2] ?? 'ff', 16) >= 0xe6, 'the plate is nearly opaque, so the sky and the salt do not come through');
});

import {createCaptionQueue} from '../src/story/caption-queue.js';
test('a caption is plated by the option its caller passes, not by its words', () => {
  const queue = createCaptionQueue();
  queue.add('Any reworded line at all.', true, 0, undefined, false, undefined, {plate: true});
  assert.equal(queue.advance(.1), 'Any reworded line at all.');
  assert.equal(queue.plated(), true, 'asked for a plate: plated, whatever it says');
  queue.clear(10);
  queue.add(DAY_4_RIDER_CALLS[0], true, 10);
  assert.equal(queue.advance(10.1), DAY_4_RIDER_CALLS[0]);
  assert.equal(queue.plated(), false, 'the call\u2019s own words with no option are not plated');
  const hud = readFileSync(new URL('../src/screen-hud.js', import.meta.url), 'utf8'), job = readFileSync(new URL('../src/arena/modes/world-job.js', import.meta.url), 'utf8');
  assert.match(hud, /toggle\('rider-call'.*captions\.plated\(\)/);
  assert.match(job, /event\.type === 'day4Riders'\) \{\s+duel\._storyCallout\(event\.text, 6, true, false, \{plate: true\}\)/);
});

// DAY-4-POT-LOST-WORD: each real loss speaks in the cab; the return repeats it at the gate.
test('a lost lump names its cause immediately, including the final frame of a failed ships drive', () => {
  const step = day4ShipsStep(world().ledger);
  for (const [extra, cause] of [
    [{hitKmh: 60}, 'the bumps knocked the heat out of it'],
    [{speedKmh: 220, safeKmh: 45, groundRegion: 'scab-plates'}, 'we drove too fast over rough ground'],
    [{}, 'the cold took the last of its heat'],
  ]) {
    for (const lumps of [2, 1]) {
      const pot = {...step.pot, lumps, ember: .001};
      const view = {carPosition: step.path[2].position, speedKmh: 0, safeKmh: Infinity, actors: [], ...extra};
      const result = stepDay4Ships(step, {pot}, view, .1);
      const losses = result.events.filter(event => event.type === 'day4PotLost');
      assert.equal(losses.length, 1);
      assert.equal(losses[0].text, (lumps === 2 ? 'A lump in the pot has gone out because ' : 'The pot has gone out because ') + cause + '.');
      assert.equal(losses[0].cue, 'night.one.grey');
      assert.equal(day4PotReturn(losses[0].text).lines[0].words, losses[0].text.replace('we drove', 'you drove'));
      if (lumps === 1) {
        assert.equal(result.complete, true);
        assert.equal(result.goto, 'kiln-count');
        assert(result.events.some(event => event.type === 'day4Ships' && !event.delivered));
      } else {
        const quiet = stepDay4Ships(step, result.state, {...view, hitKmh: 0, speedKmh: 0}, .1);
        assert(!quiet.events.some(event => event.type === 'day4PotLost'), 'no new loss is silent');
      }
    }
  }
});

test('Moss reports the empty pot and Auntie repeats its cause at the gate before the unchanged kiln count', () => {
  withApp(({app, job, step, tick, speak, choose}) => {
    tick(); speak();
    choose("I can't spare any embers"); choose("I'm sorry, Miss Quill"); speak();
    choose('Bess will have to stay'); choose('Keep the wood'); choose('Take the embers to the ships');
    tick();
    assert.equal(step().id, 'ships-drive');
    const calls = [], callout = app.duel._storyCallout.bind(app.duel);
    app.duel._storyCallout = (text, ...rest) => { calls.push({text, rest}); return callout(text, ...rest); };
    job().job.stepState.pot = {...step().pot, lumps: 1, ember: .001};
    tick(.1);
    const text = 'The pot has gone out because the cold took the last of its heat.';
    assert(calls.some(row => row.text === 'Moss: ' + text && row.rest[1] === true && row.rest[3]?.plate === true));
    assert.equal(step().id, 'ships-pot-return');
    assert.equal(job().chapter.shipsDelivered, false);
    assert(job().chapter.ledger.marks.includes('day-4/ships-pot-lost'));
    assert.deepEqual(step().chapterStage.carStart, NIGHT_2_SITES.car);
    tick();
    assert.equal(job().job.stepState.screen.line.speaker, 'auntie-solder');
    assert.equal(job().job.stepState.screen.line.words, text);
    speak();
    assert.equal(step().id, 'kiln-count');
    tick(4);
    assert.equal(step().id, 'kiln', 'the gate reminder is not repeated');
  });
});
