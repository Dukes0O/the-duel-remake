// NIGHT-5-FURNACE-WORDS: the furnace fight tells the player the stakes before it, how many falls Bess has left, and at once when the fire is lost; the move from the road to
// Tin Town and back is said, over a cut. Every line is a whole sentence of Moss's, on the screen.
import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import '../src/story/ember-lines.js';
import {newWorld} from '../src/world/open/open-record.js';
import {night5Job} from '../src/world/jobs/night-5.js';
import {night5RoadBattle} from '../src/world/jobs/night-5-last.js';
import {fieldBattleJob} from '../src/world/jobs/gas-run.js';
import {FURNACE_WORDS, FURNACE_WORDS_CAPTIONS, FURNACE_WORDS_SECONDS, furnaceLostLateLines, furnaceRestLines, lastDoorStillOpen} from '../src/world/jobs/night-5-furnace-words.js';
import {NIGHT_5_LAST_SCENES} from '../src/story/scenes/night-5.js';
import {nightLedger} from './nights-things-stand.mjs';

// 1. The words: every id is in the job's captions, each a whole sentence from Moss, and none runs long.
const job5 = night5Job(45, {world: newWorld({night: 5, seed: 45, embers: 2})});
for (const [name, id] of Object.entries(FURNACE_WORDS)) {
  const text = job5.captions[id];
  assert.equal(text, FURNACE_WORDS_CAPTIONS[id], `${name} is in Night 5's captions`);
  assert.match(text, /^Moss: [A-Z].*[.]$/, `${name} is one whole sentence of Moss's`);
  assert.ok(text.split(/[.!?] /).length <= 1, `${name} has one job: a single sentence`);
  assert.ok(text.length < 170, `${name} fits the screen`);
  assert.ok(FURNACE_WORDS_SECONDS[id] >= 3, `${name} is held long enough to read`);
}
assert.match(FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.stakesId], /three times/, 'the stakes say how many falls');
assert.match(FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.lostId], /his fire is lost/, 'the loss is said plainly');
for (const id of ['toTown', 'toRoad']) {
  const [row] = NIGHT_5_LAST_SCENES[id].lines;
  assert.ok(row.radio && row.speaker === 'moss' && /^[A-Z].*[.]$/.test(row.words), `${id} is a whole sentence of Moss's, by radio`);
}

// 2. What is said at each fall.
const battle = {spentAfterRests: 3, doorsToStop: 3};
const furnace = (rests, extra = {}) => ({battle, rests, spent: rests >= 3, dead: false, hits: 0, phase: 'idle', ...extra});
const ids = lines => lines.map(line => line.id);
assert.deepEqual(ids(furnaceRestLines(furnace(1), 'road')), [FURNACE_WORDS.downOnceId]);
assert.deepEqual(ids(furnaceRestLines(furnace(2), 'road')), [FURNACE_WORDS.downTwiceId]);
assert.deepEqual(ids(furnaceRestLines(furnace(3), 'road')), [FURNACE_WORDS.lostId, FURNACE_WORDS.onRoadFirstId], 'the third fall: the fire is lost, and what happens next');
assert.deepEqual(ids(furnaceRestLines(furnace(3), 'town')), [FURNACE_WORDS.lostId, FURNACE_WORDS.onTownFirstId], 'standing in town first, the night ends at the gate');
assert.deepEqual(ids(furnaceRestLines(furnace(3, {hits: 1, phase: 'glow'}), 'road')), [FURNACE_WORDS.lostId, FURNACE_WORDS.onRoadFirstId], 'a door that is not the last cannot save the fire');
assert.deepEqual(ids(furnaceRestLines(furnace(3, {hits: 2, phase: 'glow'}), 'road')), [FURNACE_WORDS.doorOpenId], 'the last door still open: break it now');
assert.ok(lastDoorStillOpen(furnace(3, {hits: 2, phase: 'stoke'})) && !lastDoorStillOpen(furnace(3, {hits: 2, phase: 'shut'})) && !lastDoorStillOpen(furnace(3, {hits: 1, phase: 'glow'})));
assert.deepEqual(ids(furnaceLostLateLines(furnace(3, {hits: 2, phase: 'shut'}), 'road')), [FURNACE_WORDS.lostLateId, FURNACE_WORDS.onRoadFirstId]);
assert.deepEqual(furnaceLostLateLines(furnace(2), 'road'), [], 'a door that shuts on a furnace with coal left says nothing');
assert.deepEqual(furnaceRestLines({...furnace(3), dead: true}, 'road'), [], 'a dead furnace has nothing more to say');

// 3. Played: in a real Duel on the last road, the furnace comes out and Bess falls three times.
const FLAGS = {'hidden-road': true, arsenal: true, 'arsenal-wave3': true, 'warlord-cards': true, 'crew-gear': true};
function play(first) {
  const chapter = {ledger: nightLedger([]), lastNight: {aid: {}, first: 'road'}};
  const road = {...night5RoadBattle(chapter), then: 'done', ambushes: [], roadRiders: []};
  const duel = new Duel({seed: 1, featureFlags: FLAGS});
  duel.state.wastelandGateDiscovered = true;
  const base = fieldBattleJob({runs: 0, difficulty: 'medium'});
  assert.equal(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42', seed: 1, cpuDifficulty: 'medium', opponents: [],
    weaponLoadout: ['bomb', 'crossbow', 'star'], arsenalRank: 9, job: {...base, seed: 1, captions: {...FURNACE_WORDS_CAPTIONS}, steps: [road]}}), true);
  const said = [], callout = duel._storyCallout.bind(duel);
  duel._storyCallout = (text, ...rest) => { said.push(text); return callout(text, ...rest); };
  const world = duel.state.arena.worldJob, mark = () => said.length;
  world.chapter = {lastNight: {first}};
  const idle = {throttle: 0, brake: 1, steer: 0, boost: false, interact: false};
  const bess = () => world.actors.find(actor => actor.id === 'big-bess'), furnaceActor = () => world.actors.find(actor => actor.furnace);
  const run = (seconds, until = () => false) => { for (let tick = 0; tick < seconds * 60 && !until(); tick++) { duel.setInput(idle); duel.step(1 / 60); } };
  run(120, () => furnaceActor());
  assert.ok(furnaceActor(), 'the furnace comes out');
  const out = said.slice();
  const falls = [];
  for (let fall = 1; fall <= 3; fall++) {
    const before = mark();
    bess().health = 0;
    run(8, () => bess().health > 0 && mark() > before);
    falls.push(said.slice(before));
  }
  return {out, falls, furnace: furnaceActor().furnace};
}
const road = play('road');
assert.deepEqual(road.out, [FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.outId], FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.stakesId]], 'the furnace comes out: Moss says so, then what is at stake');
assert.deepEqual(road.falls[0], [FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.downOnceId]]);
assert.deepEqual(road.falls[1], [FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.downTwiceId]]);
assert.ok(road.furnace.spent, 'three falls burn the furnace out');
assert.deepEqual(road.falls[2], [FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.lostId], FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.onRoadFirstId]], 'the third fall: lost, and what comes next');
const townFirst = play('town');
assert.equal(townFirst.falls[2][1], FURNACE_WORDS_CAPTIONS[FURNACE_WORDS.onTownFirstId], 'standing in town first, the road is the last thing of the night');
console.log('PASS Night 5 furnace words: the stakes before, the falls counted, the fire lost said at once, and the move said.');
