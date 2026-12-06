import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {Duel} from '../src/game.js';
import {makeRng} from '../src/rng.js';
import {heldFootItem} from '../src/onfoot-weapons.js';
import {RUNAWAY_PLACES} from '../src/world/open/content/runaway-places.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {newWorld} from '../src/world/open/open-record.js';

const dt = 1 / 30;
const playerReach = 1.75;
const playerCooldown = .6;
const wallId = 'runaway/the-wall-fight';

export function startWestGap({seed = 37, count = 4, difficulty = 'medium', offset = {x: 0, z: 0}, belt = false, peopleHarm = false} = {}) {
  const effects = [{type: 'thread', id: 'runaway', to: 'wall-fight'}];
  if (count === 6) effects.push({type: 'mark', id: 'runaway/raiding-at-gate'});
  const {world} = applyEffects(newWorld({night: 3, seed}), {id: 'test/stand', effects});
  const flags = ['hidden-road', 'crew-gear', 'story-choices', ...(belt ? ['belt'] : []), ...(peopleHarm ? ['people-harm'] : [])];
  const duel = new Duel({seed, featureFlags: {enabled: id => flags.includes(id)}});
  duel.state.wastelandGateDiscovered = true;
  const {x, z} = RUNAWAY_PLACES['west-entry'];
  const footStart = {x: x + offset.x, z: z + offset.z, heading: 0};
  const carStart = {...RUNAWAY_PLACES.gate, heading: 0};
  const job = {id: 'open-roam', startsAtOnce: true, open: {world}, steps: [{kind: 'roam', footStart, carStart}]};
  assert(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42',
    cpuDifficulty: difficulty, opponents: [], job}));
  return duel;
}

// A stationary brand player faces the nearest searcher. Each swing has a seeded
// reaction delay and aim error. The arena applies the real terrain, reach and
// hits, including the old stand when this file is run in the baseline checkout.
export function playStand(seed, difficulty, count) {
  const rng = makeRng(seed);
  const offset = {x: rng.range(-2, 2), z: rng.range(-2, 2)};
  const duel = startWestGap({seed, count, difficulty, offset, belt: true});
  const {state} = duel, arena = state.arena.worldJob;
  const wallActors = () => arena.actors.filter(actor => actor.id.startsWith(wallId + '/'));
  duel.step(dt);
  duel.step(dt);
  assert.equal(wallActors().length, count);
  assert.equal(heldFootItem(state)?.id, 'burning-brand');
  let readyAt = 2, swingAt = null, swings = 0, missed = 0;
  for (let tick = 2; tick <= 121 / dt; tick++) {
    const fighter = state.fighter;
    let nearest, gap = Infinity;
    for (const foe of wallActors()) {
      if (foe.missionRetreat) continue;
      const distance = Math.hypot(foe.x - fighter.x, foe.y - fighter.y, foe.z - fighter.z);
      if (distance < gap) { nearest = foe; gap = distance; }
    }
    if (tick >= readyAt && gap <= playerReach) swingAt ??= tick + Math.ceil(rng.range(.03, .18) / dt);
    const fire = swingAt !== null && tick >= swingAt && gap <= playerReach;
    if (gap > playerReach) swingAt = null;
    if (nearest) {
      let yaw = Math.atan2(nearest.x - fighter.x, nearest.z - fighter.z);
      if (fire) yaw += rng.range(-1.35, 1.35);
      const turn = Math.atan2(Math.sin(fighter.yaw - yaw), Math.cos(fighter.yaw - yaw));
      duel.setFighterInput({lookX: turn / .0022, fire: Boolean(fire)});
    } else duel.setFighterInput({fire: false});
    if (fire) {
      swings++;
      swingAt = null;
      readyAt = tick + Math.ceil(playerCooldown / dt) + 1;
    }
    duel.step(dt);
    if (fire && arena.open.parts.missions.active?.state.fight?.strikeCues.missed) missed++;
    const ending = arena.open.world.open.threads.runaway.end;
    if (ending) {
      assert(['kept', 'taken'].includes(ending));
      return {won: ending === 'kept', swings, missed};
    }
  }
  throw Error('Runaway’s stand did not finish for seed ' + seed);
}

const difficulties = ['easy', 'medium', 'hard'];
// Bounds from the 100-seed arena replay. The Medium four-searcher floor
// also preserves the card's ten-win margin against the legacy stand.
const winRanges = {
  4: {easy: [95, 100], medium: [90, 98], hard: [86, 96]},
  6: {easy: [93, 100], medium: [83, 93], hard: [83, 93]},
};

export function measureStand(difficulty, count) {
  const trials = Array.from({length: 100}, (_, index) => playStand(index + 1, difficulty, count));
  return {
    wins: trials.filter(trial => trial.won).length,
    swings: trials.reduce((total, trial) => total + trial.swings, 0),
    missed: trials.reduce((total, trial) => total + trial.missed, 0),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const selected = process.argv.find(arg => arg.startsWith('--difficulty='))?.split('=')[1];
  assert(selected === undefined || difficulties.includes(selected), 'Choose easy, medium or hard');
  const checking = !process.argv.includes('--measure-only');
  for (const count of [4, 6]) for (const difficulty of selected ? [selected] : difficulties) {
    const {wins, swings, missed} = measureStand(difficulty, count);
    const trial = `${count} searchers, ${difficulty}`;
    console.log(`${trial}: ${wins}/100, ${swings} swings, ${missed} shared-rule misses`);
    if (!checking) continue;
    const [min, max] = winRanges[count][difficulty];
    assert(wins >= min && wins <= max, `${trial} won ${wins}/100, expected ${min} to ${max}`);
    assert(missed > 0 && missed < swings, `${trial} must include hits and misses`);
  }
}
