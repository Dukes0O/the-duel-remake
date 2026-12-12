// OPEN-T-SALT-MILE: The Salt Mile in the open land, with no graphics and memory-only saves.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import story from '../src/story/threads/content/salt-mile.js';
import {OPEN_THREADS, createThreadsPart, openThreadSigns, threadsAtBankedHearth} from '../src/world/open/parts/threads.js';
import {abandonOpenMission, missionsPart, prepareThreadMission} from '../src/world/open/parts/missions.js';
import {escortPoint} from '../src/world/open/content/mission-kinds.js';
import {FRIEND_STORIES, friendsPeople} from '../src/world/open/content/friends-threads.js';
import {SALT_MILE_METRES, saltMileDrums, saltMilePlace, saltMileRound} from '../src/world/open/content/salt-mile-places.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {newWorld, feudOf} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {compactOpenJournal, settleOpenWorld, savedOpenRecord} from '../src/world/open/open-save.js';
import {sitePosition} from '../src/world/open/site-rule.js';
import {DARK_START, DUSK_START} from '../src/world/open/day-rule.js';
import {scablandsRegionAt} from '../src/world/scablands-regions.js';
import {scablandsFloorsAt, scablandsSurfaceHeightAt} from '../src/world/scablands-ground.js';
import {onScablandsRoad} from '../src/world/scablands-road.js';
import {openFriendsScenario, pageFunctions, pageSource, playFriendsHeadless} from './open-friends-harness.mjs';
import {createCaptionQueue} from '../src/story/caption-queue.js';
import {addStoryCaption} from '../src/screen-hud.js';
import {placeWorldJobVehicle} from '../src/vehicle-grounding.js';
import {openEveningAmount} from '../src/world-job-camera.js';
import {activeTalkStep} from '../src/world/jobs/steps/talk.js';
import {peoplePart} from '../src/world/open/parts/people.js';
import {paintedSign} from '../src/world/open/sign-view.js';
import {createSaltMileLook, FINISH_GATE} from '../src/world/open/looks/salt-mile-look.js';
import {run as scenario} from './scenarios/open-salt-mile.mjs';

const id = story.id;
const seed = 1234;
const base = ({scrap = 32, night = 3} = {}) => newWorld({seed, night, embers: 8, scrap});
const apply = (world, effects, choice = 'fixture') => applyEffects(world, {id: choice, effects}).world;
const from = (beat, effects = [], world = base()) => apply(world, [{type: 'thread', id, to: beat}, ...effects]);
const nextNight = (world, nights = 1) => ({...world, ledger: {...world.ledger, night: world.ledger.night + nights}});
const spot = name => saltMilePlace(['salt-course', name]);
const start = spot('start'), board = spot('board'), lug = spot('lug'), parrot = spot('parrot');
const diner = saltMilePlace([id, 'dot']);
const readBoard = {x: board.x - 10, z: board.z};
const flat = () => 0;
const begin = (world, open = {}) => beginOpenLand({id: 'roam', steps: [{kind: 'roam'}], open: {world, ...open}});
const parts = [createThreadsPart([story]), missionsPart];
const frame = (open, at, extra = {}, dt = .1) => stepOpenLand(open, {
  openRoam: true, checkpointsEnabled: true, partOfDay: 'dusk', player: {position: at}, carPosition: at, onFoot: true,
  missionHeightAt: flat, ...extra,
}, dt, parts);
const step = (...args) => frame(...args).open;
const record = open => open.world.open.threads[id];
const has = (open, name) => open.world.ledger.marks.includes(id + '/' + name);
const promised = (open, name) => open.world.ledger.obligations.some(row => row.id === id + '/' + name);
const said = (out, text) => out.requests.some(row => row.type === 'say' && row.text.endsWith(text));
const offered = (out, beat) => out.requests.find(row => row.type === 'talk' && row.id === id + '/' + beat + '/decision');
const choice = (open, beat, pick, at, extra = {}) => {
  const scene = id + '/' + beat + '/decision';
  const talk = offered(frame(open, at, {interact: true, ...extra}), beat);
  assert.ok(talk?.scene.choices.some(row => row.id === scene + '/' + pick), beat + ' offers ' + pick);
  return frame(open, at, {jobEvents: [{type: 'talkChoice', scene, id: scene + '/' + pick}], ...extra});
};
const choices = (open, beat, at, extra = {}) =>
  offered(frame(open, at, {interact: true, ...extra}), beat)?.scene.choices.map(row => row.id.split('/').at(-1)) ?? [];
const line = (beat, index) => story.beats[beat].lines[index].words;
// SALT-MILE-AND-TOLL: before the first race Lug says four lines, the stake's terms last; a rematch opens with its own.
const AGAIN = 'Back for another go? Same stake as before.';
const firstStake = story.beats.stake.lines.filter(row => row.words !== AGAIN).map(row => row.words);

// 1. The roster, and the switch: with story-choices off nothing of the Salt Mile loads, begins or is seen.
assert.ok(OPEN_THREADS.includes(story) && FRIEND_STORIES.includes(story), 'the open land loads The Salt Mile');
{
  const world = from('board');
  assert.equal(openThreadSigns({world, view: {checkpointsEnabled: false}}).some(row => row.id === id), false);
  const off = step(begin(world), readBoard, {checkpointsEnabled: false, partOfDay: 'day'}, 4);
  assert.equal(record(off).beat, 'board', 'with the switch off the board is not read');
  const tin = frame(begin(from('stake')), start, {checkpointsEnabled: false});
  assert.equal(said(tin, line('stake', 0)), false, 'with the switch off Lug says nothing');
  assert.equal(tin.requests.some(row => row.type === 'missionLookouts'), false, 'and parks no car');
  for (let night = 1; night <= 12; night++) {
    const banked = threadsAtBankedHearth({world: base({night}), view: {checkpointsEnabled: false}}, [story]);
    assert.equal(banked.open.threads[id], undefined, 'with story-choices off the director never begins it');
  }
}

// 2. The director begins it from the second night at six chances in ten, by a named draw.
{
  let began = 0;
  for (let save = 1; save <= 200; save++) {
    const world = newWorld({seed: save, night: 1, embers: 8});
    assert.equal(threadsAtBankedHearth({world, view: {checkpointsEnabled: true}}, [story]).open.threads[id], undefined,
      'the first night is quiet');
    const second = threadsAtBankedHearth({world: nextNight(world), view: {checkpointsEnabled: true}}, [story]);
    if (second.open.threads[id]) {
      began++;
      assert.equal(second.open.threads[id].beat, 'board');
    }
  }
  assert.ok(began >= 100 && began <= 140, began + ' of 200 saves began it on the second night');
}

// 3. The course: a surveyed mile on hard salt, clear of roads, decks and the ships, and the site on the map.
{
  const route = prepareThreadMission(story.beats.mile.mission, place => saltMilePlace(place));
  assert.ok(route, 'the race row finds every mark');
  assert.ok(Math.abs(route.metres.at(-1) - SALT_MILE_METRES) < 1e-6, 'the marked line is one mile long');
  const heights = [];
  for (let along = 0; along <= SALT_MILE_METRES; along += 10) {
    const p = escortPoint(route.path, along);
    for (const side of [-8, 0, 8]) {
      const x = p.x + Math.cos(p.heading) * side, z = p.z - Math.sin(p.heading) * side;
      assert.equal(scablandsRegionAt(x, z), 'salt-pan', 'the strip is on the salt at ' + along + ' m');
      assert.equal(scablandsFloorsAt(x, z, []), 1, 'no deck or bridge over the strip');
      assert.equal(onScablandsRoad(x, z), false, 'no road crosses the strip');
    }
    heights.push(scablandsSurfaceHeightAt(p.x, p.z));
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) < 4, 'the mile is flat salt');
  for (const at of [board, lug, parrot, spot('sump'), ...saltMileDrums()])
    assert.equal(scablandsRegionAt(at.x, at.z), 'salt-pan');
  assert.deepEqual(sitePosition('salt-course', seed), {x: board.x, z: board.z}, 'the map marks the board');
}

// 4. The sign: the board, read by stopping where it can be seen for three seconds, day or dusk, for three nights.
{
  const world = from('board');
  const sign = openThreadSigns({world, view: {checkpointsEnabled: true, partOfDay: 'day'}}).find(row => row.id === id);
  assert.deepEqual({x: sign.at.x, z: sign.at.z}, {x: board.x, z: board.z});
  assert.equal(record(step(begin(world), {x: board.x - 40, z: board.z}, {partOfDay: 'day'}, 4)).beat, 'board',
    'forty metres off, the board is not read');
  let open = step(begin(world), readBoard, {partOfDay: 'day'}, 1);
  open = step(open, readBoard, {partOfDay: 'day'}, 1);
  assert.equal(record(open).beat, 'board', 'two seconds are not enough to read it');
  const read = frame(open, readBoard, {partOfDay: 'day'}, 1);
  assert.equal(record(read.open).beat, 'stake');
  assert.ok(read.open.world.open.found.includes('salt-course'), 'the Salt Mile is on the map when the board is read');
  for (const thought of story.beats.board.thoughts) assert.ok(said(read, thought));
  assert.ok(read.events.some(event => event.type === 'threadCue' && event.cue === 'open.salt.board'));
  assert.equal(read.open.world.scrap, 32, 'reading the board costs nothing');
  assert.equal(openThreadSigns({world: nextNight(world, 3), view: {checkpointsEnabled: true}}).some(row => row.id === id),
    false, 'the board stands for three nights');
}

// 5. Ignoring the sign: three nights without reaching the tin end it as missed, and Dot ties it back at the diner.
{
  for (const beat of ['board', 'stake']) {
    const missed = step(begin(nextNight(from(beat), 3)), {x: start.x - 500, z: start.z}, {partOfDay: 'day'});
    assert.equal(record(missed).end, 'missed', 'three nights at ' + beat + ' end it');
    assert.ok(has(missed, 'passed-board'));
    assert.equal(missed.world.scrap, 32);
  }
  const early = step(begin(nextNight(from('board'), 2)), {x: start.x - 500, z: start.z}, {partOfDay: 'day'});
  assert.equal(record(early).end, null, 'the board still stands on its third night');
  const heard = from('stake', [{type: 'mark', id: id + '/entered/stake'}]);
  assert.equal(record(step(begin(nextNight(heard, 5)), start)).end, null, 'a driver who reached the tin has not missed it');
  const raced = from('rematch', [{type: 'mark', id: id + '/entered/stake'}]);
  assert.equal(record(step(begin(nextNight(raced, 9)), start, {partOfDay: 'day'})).end, null);

  let open = step(begin(nextNight(from('board'), 3)), diner, {partOfDay: 'day'});
  const people = friendsPeople(open.world, {partOfDay: 'day'});
  assert.deepEqual(people.map(row => row.id), ['dot'], 'Dot waits at the diner with the news');
  assert.equal(said(frame(open, {x: diner.x + 30, z: diner.z}, {interact: true}), story.later[1].lines[0].words), false);
  assert.equal(said(frame(open, diner, {interact: true, onFoot: false}), story.later[1].lines[0].words), false);
  const told = frame(open, diner, {interact: true, partOfDay: 'day'});
  assert.ok(said(told, 'Lug put his board away after three dusks. He said he was fed up with racing his own shadow.'));
  open = told.open;
  assert.ok(has(open, 'later/dot-missed-mile'));
  open = step(open, diner, {partOfDay: 'day'});
  assert.equal(said(frame(open, diner, {interact: true}), story.later[1].lines[0].words), false, 'Dot tells it once');
  assert.deepEqual(friendsPeople(open.world, {partOfDay: 'day'}), []);
}

// 6. Lug's tin waits for dusk at the start, on foot. Lug's car is parked there from dusk.
{
  const world = from('stake');
  const day = frame(begin(world), start, {partOfDay: 'day'});
  assert.equal(said(day, line('stake', 0)), false, 'Lug races at dusk');
  assert.equal(day.requests.some(row => row.type === 'missionLookouts'), false);
  assert.equal(said(frame(begin(world), start, {onFoot: false}), line('stake', 0)), false, 'he speaks when you get out');
  assert.equal(said(frame(begin(world), {x: start.x - 40, z: start.z}), line('stake', 0)), false);
  const dusk = frame(begin(world), start);
  // Lug calls the player over with his first line; his talk at the tin holds all four (TALK-READS-WHOLE).
  assert.ok(said(dusk, firstStake[0]), 'Lug calls the player over');
  for (let index = 1; index < 4; index++) assert.equal(said(dusk, firstStake[index]), false, 'line ' + index + ' waits for the talk');
  const atTin = offered(frame(dusk.open, lug), 'stake');
  assert.equal(atTin.scene.lines.length, 4, 'a first talk does not welcome the driver back');
  for (let index = 0; index < 4; index++) assert.ok(atTin.scene.lines[index].words.endsWith(firstStake[index]), 'the talk holds line ' + index);
  assert.ok(atTin.scene.lines.at(-1).words.endsWith('by the third dusk if I win.'),
    "the stake's terms are Lug's last line, so they stand above the choices");
  assert.ok(has(dusk.open, 'entered/stake'));
  const parked = dusk.requests.find(row => row.type === 'missionLookouts' && row.id === id + '/lug');
  assert.equal(parked.posts.length, 1, "Lug's car is parked at the start");
  assert.deepEqual(friendsPeople(dusk.open.world, {partOfDay: 'dusk'}).map(row => row.id), ['lug', 'parrot', 'sump']);
  assert.deepEqual(friendsPeople(dusk.open.world, {partOfDay: 'day'}), []);
  assert.deepEqual(choices(dusk.open, 'stake', lug), ['scrap-stake', 'word-stake', 'keep-the-car-home']);
  const poor = step(begin(apply(world, [{type: 'scrap', by: -25}], 'fixture/poor')), start);
  assert.deepEqual(choices(poor, 'stake', lug), ['word-stake', 'keep-the-car-home'],
    'Lug takes a promise from a driver with less than twelve');
  const home = choice(dusk.open, 'stake', 'keep-the-car-home', lug);
  assert.equal(record(home.open).end, 'walked-away');
  assert.equal(home.open.world.scrap, 32, 'declining costs nothing');
  assert.equal(home.open.world.ledger.obligations.length, 0);
  const gone = frame(home.open, start);
  assert.deepEqual(gone.requests.find(row => row.type === 'missionLookouts').posts, [], 'Lug drives off');
  assert.deepEqual(friendsPeople(gone.open.world, {partOfDay: 'dusk'}), []);
}

// Up to the start line: the stake, the offer and the race begun. `deal` takes Parrot's deal.
function toTheLine({stake = 'scrap-stake', deal = false, world = from('stake'), view = {}} = {}) {
  let open = step(begin(world), start);
  const staked = choice(open, 'stake', stake, lug);
  open = staked.open;
  assert.equal(record(open).beat, 'offer');
  assert.equal(said(frame(open, lug), line('offer', 0)), false, 'Parrot waits by the driver\'s door');
  const offer = frame(open, parrot);
  // TALK-READS-WHOLE: Parrot's two terms are in the talk that asks for the answer, both said low.
  const terms = offered(offer, 'offer').scene.lines;
  assert.ok([0, 1].every(index => terms[index].words.endsWith(line('offer', index)) && terms[index].low === true),
    'Parrot speaks low at the start');
  assert.equal(said(offer, line('offer', 0)), false, "Parrot's terms are not captioned under the talk");
  assert.deepEqual(offered(offer, 'offer').scene.choices.map(row => row.id.split('/').at(-1)), ['race-for-it', 'take-the-deal']);
  open = choice(offer.open, 'offer', deal ? 'take-the-deal' : 'race-for-it', parrot).open;
  assert.equal(record(open).beat, 'mile');
  assert.equal(step(open, start).parts.missions.active, undefined, 'the race waits for the car');
  open = step(open, start, {onFoot: false, ...view});
  assert.equal(open.parts.missions.active?.id, id + '/race');
  return {open, staked};
}

// Run the race to its end. `place` puts the car for each tenth of a second after the count. `raceLog` also keeps each
// step's requests with the race as it stood after the step.
function raceLog(open, place, view = {}) {
  const along = {player: -3}, log = [];
  for (let tick = 0; tick < 3000; tick++) {
    const active = open.parts.missions.active;
    if (!active) return {open, log};
    const {state} = active;
    const car = state.elapsed < 3 ? {...state.previous, mph: 0} : place(state, along, tick);
    const out = frame(open, car, {onFoot: false, carSpeedMph: car.mph ?? 40, ...view}, .1);
    log.push({requests: out.requests, state: out.open.parts.missions.active?.state, beat: record(out.open).beat});
    open = out.open;
  }
  throw Error('The race did not end.');
}
const race = (open, place) => raceLog(open, place).open;
const onLine = (state, metres, side = 0) => {
  const p = escortPoint(state.route.path, metres);
  return {x: p.x + Math.cos(p.heading) * side, z: p.z - Math.sin(p.heading) * side};
};
const ahead = (state, along) => onLine(state, along.player += 4.5, -2);
const behind = gap => state => onLine(state, Math.max(-3, state.along - gap), -2);

// 7. The stake and the offer write what the page says; the race ends in each outcome it names.
{
  const {open, staked} = toTheLine();
  assert.equal(open.world.scrap, 20, 'twelve scrap goes into the tin');
  assert.ok(staked.events.some(event => event.type === 'threadCue' && event.cue === 'open.salt.stake'));
  assert.ok(open.holds.some(hold => hold.systems.includes('checkpoints') && hold.systems.includes('signs')));
  assert.deepEqual(frame(open, start, {onFoot: false}).requests.find(row => row.type === 'missionLookouts' &&
    row.id === id + '/lug')?.posts, [], "the parked car makes way for Lug's racing car");
  assert.deepEqual(friendsPeople(open.world, {partOfDay: 'dusk', threadMission: {thread: id}}).map(row => row.id),
    ['parrot', 'sump'], 'Lug is in his car while the race runs');

  const won = race(open, ahead);
  assert.equal(record(won).beat, 'rematch');
  assert.equal(won.world.scrap, 44, 'a clean win pays the pot of twenty-four');
  assert.ok(has(won, 'won-clean'));
  assert.equal(won.world.ledger.words.lug, 'Friendly', 'Lug goes up a word');
  assert.equal(feudOf(won.world, 'road-rats'), 'Raiding', 'the Rats\' feud rises one step');
  assert.equal(won.world.ledger.obligations.length, 0);
}
{
  const {open} = toTheLine({stake: 'word-stake', deal: true});
  assert.equal(open.world.scrap, 32);
  assert.ok(promised(open, 'stake') && promised(open, 'parrots-deal'));
  const close = race(open, behind(4));
  assert.ok(has(close, 'threw-it') && !has(close, 'lost-fairly'));
  assert.equal(close.world.scrap, 56, 'Parrot pays twenty-four for a close loss');
  assert.ok(promised(close, 'stake') && !promised(close, 'parrots-deal'), 'the stake is still owed to Lug');
  assert.equal(record(close).beat, 'rematch');

  // Dot hears of it from Parrot while the storyline still runs.
  assert.deepEqual(friendsPeople(close.world, {partOfDay: 'day'}).map(row => row.id), ['dot']);
  const told = frame(close, diner, {interact: true, partOfDay: 'day'});
  assert.ok(said(told, story.later[0].lines[0].words));
  assert.ok(has(told.open, 'later/dot-heard'));
  assert.equal(record(told.open).beat, 'rematch');
}
{
  const {open} = toTheLine({deal: false});
  const close = race(open, behind(4));
  assert.ok(has(close, 'lost-fairly') && !has(close, 'threw-it'), 'the same gap without a deal is a fair loss');
  assert.equal(close.world.scrap, 20);
}
{
  const {open} = toTheLine({deal: true});
  const lost = race(open, behind(60));
  assert.ok(has(lost, 'lost-fairly') && !has(lost, 'threw-it'));
  assert.equal(lost.world.scrap, 20, 'Parrot keeps her scrap after a wide loss');
  assert.equal(promised(lost, 'parrots-deal'), false);
}
{
  const {open} = toTheLine({deal: true});
  const won = race(open, ahead);
  assert.ok(has(won, 'won-clean'), 'a win stands even after a deal');
  assert.equal(won.world.scrap, 44);
  assert.equal(promised(won, 'parrots-deal'), false);
}
{
  const {open} = toTheLine({stake: 'word-stake'});
  const left = race(open, state => ({...state.previous, mph: 0}));
  assert.ok(has(left, 'left-mile'));
  assert.ok(promised(left, 'stake'), 'after leaving, the promise to Lug remains due');
  assert.equal(record(left).beat, 'rematch');
}
{
  const {open} = toTheLine();
  // Two shoves on the door put Lug off the strip; then the car drives clear.
  const {open: fouled, log: foulLog} = raceLog(open, (state, along, tick) => {
    if (!state.foul && state.elapsed < 12) {
      const sideways = tick % 2 ? -1 : -3;
      const {x, z, heading} = state.rival;
      along.player = state.along;
      return {x: x + Math.cos(heading) * sideways, z: z - Math.sin(heading) * sideways, mph: 30};
    }
    return ahead(state, along);
  });
  assert.equal(record(fouled).end, 'door-shut');
  assert.ok(has(fouled, 'won-by-a-foul'));
  // SALT-MILE-FOUL-STUCK: the race leaves Lug's car where the shove left it, empty and sunk in the soft salt, through
  // the night; by day it is gone.
  const {path} = open.parts.missions.active.state.route;
  const stuck = foulLog.at(-1).requests.findLast(row => row.type === 'missionLookouts' && row.id === id + '/race')?.posts;
  assert.equal(stuck?.length, 1, "Lug's car stays after the foul");
  assert.ok(stuck[0].empty === true && stuck[0].sunk > .2, 'empty and sunk in the salt');
  const fouledAt = foulLog.find(row => row.state?.foul).state.rival;
  assert.ok(Math.hypot(stuck[0].x - fouledAt.x, stuck[0].z - fouledAt.z) < 1e-6, 'it stopped where the shove left it');
  const offStrip = Math.min(...path.slice(1).map((b, i) => {
    const a = path[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((stuck[0].x - a.x) * dx +
      (stuck[0].z - a.z) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(stuck[0].x - a.x - dx * t, stuck[0].z - a.z - dz * t);
  }));
  assert.ok(offStrip > 6, 'it stands off the strip, in the soft salt: ' + offStrip.toFixed(1) + ' m from its line');
  const clears = (out) => out.requests.some(row => row.type === 'missionLookouts' && row.id === id + '/race');
  assert.equal(clears(frame(fouled, start, {partOfDay: 'dark'})), false, 'it stands through the night');
  const day = frame(fouled, start, {partOfDay: 'day'});
  assert.deepEqual(day.requests.find(row => row.type === 'missionLookouts' && row.id === id + '/race')?.posts, [],
    'by day it is gone');
  assert.equal(clears(frame(day.open, start, {partOfDay: 'day'})), false, 'and the day says so once');
  assert.equal(fouled.world.ledger.words['road-rats'], 'Cold');
  assert.equal(feudOf(fouled.world, 'road-rats'), 'Raiding');
  assert.equal(fouled.world.scrap, 44, 'Lug keeps his word about the finish');
}

// 8. The rematch: on a later dusk Lug has his tin out again, and an old promise can be paid before a new stake.
{
  const {open} = toTheLine({stake: 'word-stake'});
  const lost = race(open, behind(60));
  assert.equal(saltMileRound(lost.world), '/1');
  assert.equal(said(frame(lost, start), line('stake', 0)), false, 'not again the same night');
  let later = step(begin(nextNight(lost.world)), start, {partOfDay: 'day'});
  assert.equal(record(later).beat, 'rematch');
  const back = frame(begin(nextNight(lost.world)), start);
  assert.equal(record(back.open).beat, 'stake');
  later = frame(back.open, start);
  assert.ok(said(later, AGAIN) && !said(later, firstStake[0]), 'Lug welcomes the driver back without his name');
  const rematchTalk = offered(frame(later.open, lug), 'stake').scene.lines.map(row => row.words);
  assert.ok(rematchTalk[0].endsWith(AGAIN) && rematchTalk.length === 3 && rematchTalk[2].endsWith('by the third dusk if I win.'),
    'the rematch talk is the welcome, the soft-salt warning and the terms');
  assert.ok(has(later.open, 'entered/stake/1'));
  assert.deepEqual(choices(later.open, 'stake', lug), ['pay-lug', 'keep-the-car-home']);
  const paid = choice(later.open, 'stake', 'pay-lug', lug).open;
  assert.equal(paid.world.scrap, 20);
  assert.equal(promised(paid, 'stake'), false, 'the old stake is settled');
  assert.equal(record(paid).beat, 'stake');
  assert.deepEqual(choices(paid, 'stake', lug), ['scrap-stake', 'word-stake', 'keep-the-car-home']);
  const again = toTheLine({world: paid.world});
  assert.equal(again.open.world.scrap, 8);

  // The rounds are counted after the save folds old arrivals into a summary.
  let rounds = apply(from('mile'), [{type: 'thread', id, to: 'rematch'}], 'fixture/first');
  rounds = apply(nextNight(rounds), [{type: 'thread', id, to: 'stake'}], 'fixture/stake');
  rounds = apply(rounds, [{type: 'thread', id, to: 'rematch'}], 'fixture/second');
  assert.equal(saltMileRound(rounds), '/2');
  const folded = compactOpenJournal(rounds.open, rounds.ledger.night + 2, {atBank: true}).record;
  assert.ok(folded.journal.some(row => row.type === 'summary' && row.thread === id && row.beat === 'rematch'));
  assert.equal(saltMileRound({...rounds, open: folded}), '/2');
}

// 9. A race takes the day's outing. The board and the tin can be reached with it spent.
{
  const spent = {outingAvailable: false};
  const read = frame(step(step(begin(from('board')), readBoard, spent, 1), readBoard, spent, 1), readBoard, spent, 1);
  assert.equal(record(read.open).beat, 'stake', 'the board is read with the outing spent');
  const heard = frame(begin(from('stake')), start, spent);
  assert.ok(said(heard, line('stake', 0)), "Lug's lines can be heard with the outing spent");
  assert.equal(offered(frame(heard.open, lug, {interact: true, ...spent}), 'stake'), undefined, 'his tin waits');
  const offer = from('offer', [{type: 'mark', id: id + '/entered/stake'}]);
  assert.equal(said(frame(begin(offer), parrot, spent), line('offer', 0)), false);
  assert.ok(offered(frame(begin(offer), parrot), 'offer').scene.lines[0].words.endsWith(line('offer', 0)), "Parrot's talk holds his terms");
  const mile = from('mile');
  assert.equal(step(begin(mile), start, {onFoot: false, ...spent}).parts.missions.active, undefined);
  assert.equal(step(begin(mile), start, {onFoot: false, partOfDay: 'day'}).parts.missions.active, undefined,
    'a race agreed at dusk is run at dusk or after it');
  assert.equal(step(begin(mile), start, {onFoot: false, partOfDay: 'dark'}).parts.missions.active?.id, id + '/race');

  const night = mile.ledger.night;
  const clocked = {...mile, open: {...mile.open, day: {night, seconds: DUSK_START + 20}}};
  const opened = begin(clocked, {dayClock: true});
  assert.equal(opened.partOfDay, 'dusk');
  const raced = stepOpenLand(opened, {openRoam: true, checkpointsEnabled: true, player: {position: start},
    carPosition: start, onFoot: false, missionHeightAt: flat}, .1, parts).open;
  assert.equal(raced.parts.missions.active?.id, id + '/race');
  assert.equal(raced.world.open.outingNight, night, "the race takes the day's outing");
}

// 10. What the storyline writes survives a memory-only save.
{
  const {open} = toTheLine({stake: 'word-stake', deal: true});
  const close = race(open, behind(4));
  const saved = settleOpenWorld({}, close.world);
  assert.ok(saved.ok, saved.reason);
  const profile = JSON.parse(JSON.stringify(saved.profile));
  assert.deepEqual(savedOpenRecord(profile).threads[id], record(close));
  assert.ok(profile.story.ledger.marks.includes(id + '/threw-it'));
}

// 11. The people part shows Lug, Parrot and Sump at dusk with the switch on; the look draws the board and drums.
{
  const world = from('stake');
  const castAt = (extra) => stepOpenLand(begin(world), {player: {position: start}, carPosition: start, openRoam: true,
    onFoot: true, checkpointsEnabled: true, partOfDay: 'dusk', ...extra}, .1, [peoplePart]).open.parts.people.cast
    .filter(row => ['lug', 'parrot', 'sump'].includes(row.id)).map(row => row.id).sort();
  assert.deepEqual(castAt(), ['lug', 'parrot', 'sump']);
  assert.deepEqual(castAt({checkpointsEnabled: false}), [], 'with the switch off nobody waits at the start');
  assert.deepEqual(castAt({partOfDay: 'day'}), []);
  // Parrot keeps a post at the Pocket once it is found. While Lug races at dusk she is at the start, and only there.
  const pocket = apply(world, [{type: 'find', site: 'the-pocket'}], 'fixture/pocket');
  const parrots = extra => stepOpenLand(begin(pocket), {player: {position: start}, carPosition: start, openRoam: true,
    onFoot: true, checkpointsEnabled: true, partOfDay: 'dusk', ...extra}, .1, [peoplePart]).open.parts.people.cast
    .filter(row => row.id === 'parrot');
  assert.equal(parrots().length, 1, 'one Parrot in the cast');
  assert.ok(Math.hypot(parrots()[0].position.x - parrot.x, parrots()[0].position.z - parrot.z) < 1);
  assert.equal(parrots({partOfDay: 'day'}).length, 1, 'by day she keeps her post at the Pocket');

  const look = createSaltMileLook(paintedSign);
  const shown = open => look.update(open, board);
  const drawn = name => look.group.getObjectByName(name).visible;
  shown({...begin(world), parts: {threads: {places: {checkpointsEnabled: true}}}});
  assert.ok(drawn("Lug's board") && drawn('Salt Mile oil drums'));
  assert.equal(look.group.getObjectByName('Salt Mile oil drums').count, saltMileDrums().length);
  // RAID-AND-RACE-SIGNALS: the finish gate stands over the line, square to the last leg, with the drums, its posts outside
  // the last pair of drums and its banner reading FINISH both ways; it is drawn from the bend, 800 m short of it.
  {
    const gate = look.group.getObjectByName('Salt Mile finish gate'), finish = spot('finish');
    assert.ok(gate.visible && Math.hypot(gate.position.x - finish.x, gate.position.z - finish.z) < 1e-9 &&
      Math.abs(gate.rotation.y - finish.heading) < 1e-9, 'the gate stands on the line, square to the last leg');
    const banners = gate.children.filter(child => child.name === 'FINISH painted shed sign');
    assert.equal(banners.length, 2, 'the banner reads FINISH on both faces');
    assert.ok(banners.every(banner => banner.visible && banner.position.y >= 9.5), 'the banner hangs 10 m up');
    // At the line the camera passes under the banner: its foot is above the highest driving camera, the wide camera
    // behind a tall truck 7.5 m above the truck's feet (render3d.js), with half a metre to spare.
    gate.updateMatrixWorld(true);
    const foot = Math.min(...gate.children.filter(child => child.position.y >= FINISH_GATE.bannerHeight - .5 &&
      child.position.y <= FINISH_GATE.bannerHeight + .5).map(child => new THREE.Box3().setFromObject(child).min.y)) - gate.position.y;
    assert.ok(foot >= 8, `the banner's foot is ${foot.toFixed(2)} m up, above every driving camera`);
    assert.ok(Math.abs(banners[0].rotation.y - banners[1].rotation.y) === Math.PI);
    const lastDrums = saltMileDrums().filter(drum => Math.hypot(drum.x - finish.x, drum.z - finish.z) < 8);
    assert.equal(lastDrums.length, 2);
    assert.ok(Math.abs(FINISH_GATE.postSide) > Math.max(...lastDrums.map(drum => Math.hypot(drum.x - finish.x, drum.z - finish.z))),
      'its posts stand outside the last pair of drums');
    assert.ok(gate.getObjectByName('Salt Mile finish squares').count === 25, 'a chequered band lies across the strip');
    look.update({...begin(world), parts: {threads: {places: {checkpointsEnabled: true}}}}, spot('drum-two'));
    assert.ok(gate.visible, 'the gate is drawn from the bend');
  }
  shown({...begin(world), parts: {threads: {places: {checkpointsEnabled: false}}}});
  assert.ok(!drawn("Lug's board") && !drawn('Salt Mile oil drums') && !drawn('Salt Mile finish gate'), 'with the switch off nothing is drawn');
  shown({...begin(from('stake', [{type: 'thread', id, end: 'walked-away'}])), parts: {threads: {places: {checkpointsEnabled: true}}}});
  assert.ok(!drawn("Lug's board"), 'the board comes down when the storyline ends');
  look.dispose();
}

// 12. The browser scenario: every string it sends parses, and it plays through the production game.
for (const name of Object.keys(pageFunctions)) new Function('return ' + pageSource(name, 'sample'));
const parse = source => new Function('return (' + source + ')');
const captures = [];
await scenario({navigate: async path => assert.match(path, /harness=open-salt-mile/), command: async () => {},
  evaluate: async source => parse(source), waitFor: async source => parse(source),
  screenshot: async name => captures.push(name)});
assert.ok(captures.length >= 2);
const played = await playFriendsHeadless(scenario);
for (const beat of ['board', 'stake', 'offer', 'mile'])
  assert.ok(played.ledger.marks.includes(id + '/entered/' + beat), beat + ' played through the browser script');
assert.equal(played.open.threads[id].beat, 'rematch');
assert.ok(played.ledger.marks.includes(id + '/left-mile'));

// 13. Round 2. With story-choices on, the open land's light follows its own clock: the evening comes on through dusk
// and holds at dark. With the switch off the light is as it was.
{
  const light = (daySeconds, checkpointsEnabled = true) => openEveningAmount({arena: {mode: 'world-job',
    worldJob: {open: {daySeconds, parts: {threads: {places: {checkpointsEnabled}}}}}}});
  assert.equal(light(300), 0, 'by day the light is the day');
  assert.equal(light(DUSK_START), 0, 'dusk begins in the day light');
  assert.equal(light(DUSK_START + (DARK_START - DUSK_START) / 2), .5, 'the evening comes on through dusk');
  assert.equal(light(DARK_START), 1, 'and holds at dark');
  assert.equal(light(DARK_START, false), 0, 'with story-choices off the light is as before');
  assert.equal(openEveningAmount({arena: {mode: 'world-job', worldJob: {open: {parts: {threads: {places:
    {checkpointsEnabled: true}}}}}}}), 0, 'a world job without the day clock keeps its own light');
}

// 14. Round 2, in the production game with memory-only saves. A driver reads the board on the way in at dusk and walks
// up to Lug's tin: Lug's talk opens on his own first line, and the board's line is gone from under it; Lug's parked car
// stands on the salt as the board does; and the light is the evening's.
{
  const captions = createCaptionQueue(), seen = {};
  await playFriendsHeadless(async context => {
    const {duel} = globalThis.window.__qaApp;
    duel.onStoryCaption = (...args) => addStoryCaption(captions, ...args);
    const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, from('board', [], base({night: 7})),
      readBoard, board);
    await evaluate('setClock', DUSK_START + 120);
    await evaluate('advance', 4);
    await wait('phase', id, 'stake');
    seen.board = captions.advance(duel.state.stageTimeSec);
    // Out of the car and on foot to the start: about four seconds at a walk.
    await use(.6);
    await evaluate('advance', 3);
    await walk({x: lug.x - 1.5, z: lug.z});
    seen.talking = !!activeTalkStep(duel.state);
    seen.lug = captions.advance(duel.state.stageTimeSec);
    seen.spoken = duel.state.arena.worldJob.job.stepState.screen?.line?.words ?? '';
    // SALT-MILE-AND-TOLL: read on to the choices; with no line on the screen Lug is still the speaker, so he keeps
    // facing the driver.
    const talkScreen = () => duel.state.arena.worldJob.job.stepState.screen;
    for (let tries = 0; tries < 8 && !talkScreen()?.options?.length; tries++) {
      duel.talkInput({type: 'advance'}, talkScreen());
      globalThis.window.__qaApp.advance(.05);
    }
    seen.choosing = !!talkScreen()?.options?.length && !talkScreen().line;
    seen.speaker = duel.state.arena.worldJob.storySpeaker;
    // TALK-READS-WHOLE: the talk opened within 3 m stays open a step back from it, and closes a metre beyond.
    await walk({x: lug.x - 3.6, z: lug.z});
    seen.stepBack = !!activeTalkStep(duel.state);
    await walk({x: lug.x - 4.5, z: lug.z});
    seen.walkedOff = !!activeTalkStep(duel.state);
    const job = duel.state.arena.worldJob, actor = job.actors.find(row => row.id === id + '/lug/lookout/0');
    const drawn = {position: {set(x, y, z) { Object.assign(this, {x, y, z}); }}, rotation: {}, userData: {}};
    placeWorldJobVehicle(drawn, actor, duel.course, duel.state.s);
    seen.lift = drawn.position.y - scablandsSurfaceHeightAt(actor.position.x, actor.position.z);
    seen.evening = openEveningAmount(duel.state);
  });
  assert.match(seen.board, /The board says/, "the board's line is read on the way in");
  assert.ok(seen.talking, "Lug's talk is open");
  // TALK-READS-WHOLE: Lug's words are in his talk, and the caption under it holds neither the board's line nor his call.
  assert.match(seen.spoken, /^I'm Lug\./, "the talk opens on Lug's first line: " + seen.spoken);
  assert.equal(seen.lug, '', "the board's line and Lug's call give way when his talk opens: " + seen.lug);
  assert.ok(seen.choosing, "Lug's talk shows its choices");
  assert.equal(seen.speaker, 'lug', 'while the choices show, Lug is still the speaker');
  assert.ok(seen.stepBack, 'a step back from Lug keeps the talk open');
  assert.equal(seen.walkedOff, false, 'walking a metre beyond the reach closes the talk');
  assert.ok(Math.abs(seen.lift) < .05, "Lug's parked car stands on the salt, not " + seen.lift.toFixed(2) + ' m above it');
  assert.ok(seen.evening > .4 && seen.evening < .7, 'the evening light is coming on: ' + seen.evening);
}

// 15. The caption queue: a line that gives way is replaced when a later line of its own storyline comes, whether it is
// on screen or waiting. Lines handed over together still play in order, and other storylines' lines are untouched.
{
  const queue = createCaptionQueue();
  queue.add('Board one.', false, 0, undefined, false, 'Board one.', {group: 'salt-mile', givesWay: true});
  queue.add('Board two.', false, 0, undefined, false, 'Board two.', {group: 'salt-mile', givesWay: true});
  queue.add('Somebody else.', false, 0, undefined, false, 'Somebody else.', {group: 'night-mail'});
  assert.equal(queue.advance(.5), 'Board one.');
  queue.add('Lug: one.', false, 1, undefined, false, 'Lug: one.', {group: 'salt-mile'});
  queue.add('Lug: two.', false, 1, undefined, false, 'Lug: two.', {group: 'salt-mile'});
  assert.equal(queue.advance(1), 'Somebody else.', "the board's two lines are gone; the other storyline's line stays");
  assert.equal(queue.advance(3.6), 'Lug: one.');
  assert.equal(queue.advance(6.1), 'Lug: two.');
  const plain = createCaptionQueue();
  plain.add('A line.', false, 0, undefined, false, 'A line.');
  plain.add('Lug: one.', false, 1, undefined, false, 'Lug: one.', {group: 'salt-mile'});
  assert.equal(plain.advance(1), 'A line.', 'a line that names no storyline never gives way');
}

// 16. Round 2. The browser game does not step while its renderer gets ready (the night mail's hut beat brings such a
// pause), and it lets go of held keys then. The friends scenes' steps and key presses wait until the game is ready.
{
  let ready = true;
  const sent = [];
  const named = source => Object.keys(pageFunctions).find(name => source.startsWith('(' + pageFunctions[name] + ')('));
  const context = {
    navigate: async () => {},
    evaluate: async source => { sent.push({step: named(source), ready}); return true; },
    // The pause ends while the scene waits for it.
    waitFor: async source => { if (named(source) === 'visualReady') ready = true; return true; },
    command: async (_name, {type}) => { sent.push({step: type, ready}); },
  };
  const {evaluate, use, walk} = await openFriendsScenario(context, id, from('board', [], base({night: 7})),
    readBoard, board);
  for (const step of [() => evaluate('advance', .5), () => walk(lug), () => use(.6)]) {
    ready = false;
    await step();
  }
  const early = sent.filter(row => ['advance', 'walkAt', 'keyDown'].includes(row.step) && !row.ready);
  assert.deepEqual(early, [], 'no step or key press reaches a game that is not ready');
}

// 17. SALT-MILE-AND-TOLL. The race calls the gap every second, each call taking the place of the one before it on the
// screen at once, and it names a missed gate, a missed finish and the soft salt once each. Lug's pace is a share of the
// car's own top speed on the salt: a car driven flat out as the game's own car was (a run of 8 December) beats him on
// every level, and one a tenth slower loses on Medium. Once the race is decided he drives on over the line and pulls up
// 200 m past it before the outcome comes, and his empty car stands there for the rest of the night.
{
  const PAN_TOP_KMH = 64.4 * 3.6;
  // The game's own Heritage on the salt, flat out from the line: metres per second at each 2 s, then 66.8 to the end.
  const MEASURED = [0, 30.4, 54, 66.7, 66.8];
  const flatOut = (share = 1, side = () => -2) => (state, along) => {
    const t = Math.max(0, state.elapsed + .05 - 3), i = Math.min(MEASURED.length - 2, Math.floor(t / 2));
    const speed = share * (t >= 8 ? MEASURED.at(-1) : MEASURED[i] + (MEASURED[i + 1] - MEASURED[i]) * (t / 2 - i));
    along.player += speed * .1;
    return {...onLine(state, along.player, side(along.player, state)), mph: speed / .44704};
  };
  const says = (log, ending) => log.flatMap(({requests}) => requests.filter(row => row.type === 'say' &&
    row.lineId?.endsWith(ending)));
  const lugAt = log => log.at(-1).requests.find(row => row.type === 'missionLookouts' && row.id === id + '/race')
    ?.posts?.[0];
  const decidedAt = log => log.findIndex(row => row.state?.decided);

  // The clean run beats Lug on every level (his mile is about 31 s on Easy, 30 s on Medium and 27.5 s on Hard, the
  // clean run 26.5 s). A run a tenth slower still wins on Easy and loses on Hard; one 15 per cent slower loses on Medium.
  const runs = {};
  for (const [difficulty, share] of [['easy', 1], ['medium', 1], ['hard', 1], ['easy', .9], ['hard', .9], ['medium', .85]]) {
    const view = {difficulty, panTopKmh: PAN_TOP_KMH};
    const {open} = toTheLine({view});
    runs[difficulty + share] = raceLog(open, flatOut(share), view);
  }
  const pace = runs.medium1.log[0].state.pace;
  assert.ok(Math.abs(pace / (PAN_TOP_KMH / 3.6 * .97) - 1) <= .02 + 1e-9, "Lug's pace on Medium is near 0.97 of the car's top: " + pace);
  for (const difficulty of ['easy', 'medium', 'hard'])
    assert.ok(has(runs[difficulty + 1].open, 'won-clean'), 'a clean flat-out run beats Lug on ' + difficulty);
  assert.ok(has(runs['easy0.9'].open, 'won-clean'), 'a run a tenth slower still wins on Easy');
  assert.ok(has(runs['hard0.9'].open, 'lost-fairly'), 'and loses on Hard');
  assert.ok(has(runs['medium0.85'].open, 'lost-fairly'), 'a run 15 per cent slower loses on Medium');
  const firstSecond = runs.medium1.log.find(row => row.state.elapsed > 4 - 1e-6).state.along + 3;
  assert.ok(firstSecond > 4 && firstSecond < 7, 'Lug pulls away from the line as a car does, not at full pace: ' +
    firstSecond.toFixed(1) + ' m in the first second');

  // The gap is called once a second, each call in its own group, giving way to the next.
  const gaps = says(runs.medium1.log, id + '/race/gap');
  assert.ok(gaps.length >= 20, 'the gap is called through the race: ' + gaps.length);
  assert.ok(gaps.every(row => row.group === id + '/race/gap' && row.givesWay === true), 'each gap call gives way to the next');
  assert.ok(gaps.every(row => row.urgent === false), 'and never cuts short the words for a fault');
  const called = runs.medium1.log.filter(row => row.requests.some(request => request.lineId === id + '/race/gap'))
    .map(row => Math.floor(row.state.elapsed + 1e-6));
  assert.equal(new Set(called).size, called.length, 'never twice in one second');

  // The finish: the end line is said when the race is decided, Lug drives on and pulls up 200 m past the line, and
  // the outcome waits for him.
  const won = runs.medium1.log, decided = decidedAt(won);
  assert.ok(decided > 0 && won[decided].requests.some(row => row.lineId === id + '/race/won'), 'the end line comes at once');
  assert.equal(won[decided].beat, 'mile', 'the outcome waits');
  assert.ok(won.at(-1).state === undefined && won.at(-2).state.coast.past > 199.9, 'Lug stops 200 m past the line');
  const pulledUp = spot('lug-pulled-up'), last = lugAt(won);
  assert.ok(Math.hypot(last.x - pulledUp.x, last.z - pulledUp.z) < .5, 'he stops where his car is parked afterwards');
  const winding = (won.length - 1 - decided) / 10;
  assert.ok(winding > 5 && winding < 20, 'the outcome comes when he has stopped: ' + winding + ' s');
  // When Lug wins he coasts down from his pace over the 200 m.
  const lost = runs['medium0.85'].log, lugWon = decidedAt(lost);
  assert.ok(lost[lugWon].requests.some(row => row.lineId === id + '/race/lost'));
  const coasting = (lost.length - 1 - lugWon) / 10, expected = 2 * 200 / lost[lugWon].state.pace;
  assert.ok(Math.abs(coasting - expected) < .35, 'he coasts to a stop in ' + coasting + ' s, not ' + expected);
  // A car parked in his way holds him; the outcome comes 20 s after the race was decided.
  {
    const {open} = toTheLine({view: {difficulty: 'medium', panTopKmh: PAN_TOP_KMH}});
    const run = flatOut(.9);
    const blocked = raceLog(open, (state, along) => state.decided
      ? {x: state.rival.x + Math.sin(state.rival.heading) * 6, z: state.rival.z + Math.cos(state.rival.heading) * 6, mph: 0}
      : run(state, along), {difficulty: 'medium', panTopKmh: PAN_TOP_KMH});
    const at = decidedAt(blocked.log);
    assert.ok(Math.abs((blocked.log.length - 1 - at) / 10 - 20) < .15, 'the outcome comes 20 s after the finish at most');
    assert.ok(has(blocked.open, 'won-clean'), 'and it is the outcome decided at the line');
  }
  // A race decided at the line keeps its result when it is cut short while Lug pulls up; one not yet decided does not.
  {
    const view = {difficulty: 'medium', panTopKmh: PAN_TOP_KMH};
    for (const decided of [true, false]) {
      let {open} = toTheLine({view});
      const run = flatOut(), along = {player: -3};
      for (let tick = 0; tick < 600; tick++) {
        const {state} = open.parts.missions.active;
        if (decided ? state.decided : state.elapsed > 10) break;
        const car = state.elapsed < 3 ? {...state.previous, mph: 0} : run(state, along);
        open = step(open, car, {onFoot: false, carSpeedMph: car.mph, ...view}, .1);
      }
      const cut = frame(open, start, {onFoot: false, missionLeaving: true, ...view});
      assert.equal(cut.open.parts.missions.active, undefined, 'the race is over');
      assert.equal(has(cut.open, 'won-clean'), decided, decided ? 'a race won at the line is paid when cut short' :
        'a race cut short before the line is not');
      assert.equal(cut.open.world.scrap, decided ? 44 : 20);
      // Leaving the open land from the pause menu closes the arena without a step; the result is kept the same way.
      const closed = abandonOpenMission(open);
      assert.equal(closed.parts.missions.active, undefined);
      assert.equal(has(closed, 'won-clean'), decided, 'closing the arena keeps a decided result');
      assert.equal(closed.world.scrap, decided ? 44 : 20);
      assert.equal(record(closed).beat, decided ? 'rematch' : 'mile');
    }
  }

  // After the race his car stands there empty for the rest of the night, Lug at its door and Parrot by the line.
  const after = frame(runs.medium1.open, start);
  const parked = after.requests.find(row => row.type === 'missionLookouts' && row.id === id + '/lug').posts;
  assert.ok(parked.length === 1 && parked[0].empty === true &&
    Math.hypot(parked[0].x - pulledUp.x, parked[0].z - pulledUp.z) < 1e-6, "Lug's empty car stands where he pulled up");
  const standing = Object.fromEntries(friendsPeople(after.open.world, {partOfDay: 'dusk'}).map(row => [row.id, row.position]));
  for (const [who, at] of [['lug', 'lug-at-door'], ['parrot', 'parrot-at-car']])
    assert.ok(Math.hypot(standing[who].x - spot(at).x, standing[who].z - spot(at).z) < 1e-6, who + ' stands at ' + at);
  // The next dusk it is back at the start.
  const home = spot('lug-car');
  // A driver who left the race left Lug's car at the start.
  {
    const {open} = toTheLine();
    const left = race(open, state => ({...state.previous, mph: 0}));
    assert.ok(has(left, 'left-mile'));
    const atStart = frame(left, start).requests.find(row => row.type === 'missionLookouts' && row.id === id + '/lug').posts[0];
    assert.ok(Math.hypot(atStart.x - spot('lug-car').x, atStart.z - spot('lug-car').z) < 1e-6, 'his car stays at the start');
  }
  const second = frame(begin(nextNight(runs.medium1.open.world)), start);
  const startCar = second.requests.find(row => row.type === 'missionLookouts' && row.id === id + '/lug')?.posts?.[0];
  assert.ok(startCar && Math.hypot(startCar.x - home.x, startCar.z - home.z) < 1e-6 && startCar.empty === true,
    'the next dusk his car is back at the start');

  // A missed gate is named once, however often the car crosses its line outside the drums; so is the soft salt.
  {
    const {open} = toTheLine();
    const gateOne = open.parts.missions.active.state.route.metres[1];
    const wobble = raceLog(open, (state, along, tick) => {
      if (state.elapsed > 30) return {...state.previous, mph: 0};
      along.player = gateOne + (tick % 40 < 20 ? -6 : 6);
      return {...onLine(state, along.player, -10), mph: 20};
    });
    assert.equal(says(wobble.log, id + '/race/missed/1').length, 1, 'the missed gate is named once');
    assert.equal(says(wobble.log, id + '/race/missed/1')[0].text, 'You went outside the drums. Turn back and drive between them.');
    assert.equal(says(wobble.log, id + '/race/soft').length, 1, 'the soft salt is named once');
    assert.equal(says(wobble.log, id + '/race/soft')[0].text, 'The salt is soft outside the drums. Get back between them.');
  }
  // A missed finish has its own words.
  {
    const {open} = toTheLine();
    const finish = open.parts.missions.active.state.route.metres.at(-1);
    const wide = raceLog(open, flatOut(.5, metres => metres > finish - 30 ? -10 : -2));
    const missed = says(wide.log, id + '/race/missed/4');
    assert.equal(missed.length, 1);
    assert.equal(missed[0].text, 'You missed the finish. Turn back and cross between the last drums.');
    assert.ok(has(wide.open, 'lost-fairly'), 'a missed finish is not a win');
  }
}

// 17. RAID-AND-RACE-SIGNALS, in the production game with memory-only saves, reading the caption on the screen a tenth
// of a second at a time: the count and GO each show the moment they are said, Parrot's thought gives way to the count,
// a car down the mile is told where the finish is and has the result at the line, and a car that sits still is warned
// and then told why the race ended.
{
  const raceCaptions = async drive => {
    const captions = createCaptionQueue(), shown = [];
    await playFriendsHeadless(async context => {
      const app = globalThis.window.__qaApp, {duel} = app;
      const said = {};
      duel.onStoryCaption = (...args) => {
        if (args[0]) said[args[0]] ??= duel.state.stageTimeSec;
        addStoryCaption(captions, ...args);
      };
      const {evaluate, wait, use, walk} = await openFriendsScenario(context, id, from('stake', [], base({night: 7})),
        {x: start.x - 10, z: start.z + 6}, start);
      await evaluate('setClock', DUSK_START + 180);
      await evaluate('advance', .5);
      await use(.6);
      await walk({x: lug.x - 1.5, z: lug.z});
      await wait('choose', "I'll put up my word for twelve scrap.");
      await evaluate('advance', 10.4);
      await walk({x: parrot.x - 1.5, z: parrot.z});
      await wait('choose', "I'll race Lug for the pot.");
      await evaluate('advance', .4);
      await wait('phase', id, 'mile');
      // Straight back into the car beside Parrot, while her thought is still on the screen.
      await evaluate('placeCar', {x: start.x - 10, z: start.z + 6}, start);
      let along = -3, last = null;
      for (let tick = 0; tick < 450; tick++) {
        const active = duel.state.arena.worldJob.open.parts.missions?.active;
        if (drive && active && active.state.elapsed >= 3.05) {
          along += 7;
          const p = escortPoint(active.state.route.path, along), q = escortPoint(active.state.route.path, along + 5);
          const side = point => ({x: point.x - Math.cos(p.heading) * 2, z: point.z + Math.sin(p.heading) * 2});
          await evaluate('placeCar', side(p), side(q));
        }
        app.advance(.1);
        const text = captions.advance(duel.state.stageTimeSec);
        if (text !== last) shown.push({text, at: duel.state.stageTimeSec, said: said[text]});
        last = text;
        if (!active && tick > 40 && !text) break;
      }
    });
    return shown;
  };
  const showing = (shown, text) => shown.find(row => row.text === text);
  const prompt = (shown, text) => {
    const row = showing(shown, text);
    assert.ok(row, 'shown: ' + text + ' in ' + JSON.stringify(shown.map(entry => entry.text)));
    assert.ok(row.at - row.said < .15, text + ' shows when it is said, not ' + (row.at - row.said).toFixed(2) + ' s later');
    return row;
  };
  const still = await raceCaptions(false);
  const count = ['3', '2', '1', 'Go! Drive for the first pair of drums.'].map(text => prompt(still, text));
  assert.ok(count.every((row, index) => !index || row.at > count[index - 1].at), 'the count reads 3, 2, 1 and GO in order');
  assert.equal(still.filter(row => count.some(word => word.text === row.text)).length, 4, 'each count word shows once');
  const thought = "If I beat him, I'll have done it in front of everybody who backed him.";
  assert.ok(!still.some(row => row.text === thought && row.at > count[0].at), "Parrot's thought does not come back after the count");
  const warned = prompt(still, 'You have not gained any ground for ten seconds, so drive on or the race will count you out.');
  const ended = prompt(still, 'You have not gained any ground for twenty seconds, so the race counts you as having left it.');
  assert.ok(Math.abs(warned.at - count[3].at - 10) < .3 && Math.abs(ended.at - count[3].at - 20) < .3,
    'the warning comes ten seconds after GO and the reason at twenty');
  const after = still.slice(still.indexOf(ended) + 1);
  assert.ok(!after.some(row => /lengths? (ahead|behind)|level with/.test(row.text)), 'no gap call comes back over the reason');
  assert.ok(after[0].text.startsWith('Lug: You left the mile'), "Lug's line follows the reason");
  const driven = await raceCaptions(true);
  const ahead = prompt(driven, 'The finish line is under the banner at the last pair of drums.');
  const won = prompt(driven, 'You crossed the line first.');
  assert.ok(won.at > ahead.at, 'the finish ahead comes before the line');
}

console.log('The Salt Mile: switch, director, course, board, ignoring, tin, offer, six race ends, rematch, outing, ' +
  'saves, people, look, the browser script, the dusk light, the parked car, the board\'s line, the scenes\' wait ' +
  'for the game, the gap call, the fault words, Lug\'s pace and the pull-up, and the count, the finish and the stop on ' +
  'the screen passed.');
