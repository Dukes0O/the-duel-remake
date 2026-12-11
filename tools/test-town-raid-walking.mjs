import assert from 'node:assert/strict';
import {Duel} from '../src/game.js';
import {applyBrandRequest, moveJobRaiders} from '../src/arena/modes/world-job.js';
import {townRaidTrial} from '../src/world/jobs/town-raid.js';
import {FOOT_FIGHT_RULE, footFightGap} from '../src/world/jobs/foot-fight-rule.js';
import {canUseFrom} from '../src/world/jobs/steps/reach.js';
import {TOWN_RAID} from '../src/world/jobs/town-raid-rule.js';

const dt = 1 / 30;
function startRaid(name) {
  const duel = new Duel({seed: 29,
    featureFlags: {enabled: id => ['hidden-road', 'crew-gear', 'story-choices'].includes(id)}});
  duel.state.wastelandGateDiscovered = true;
  const job = townRaidTrial(name);
  assert.ok(duel.startArenaEvent({venueId: 'scablands', mode: 'world-job', car: 'falcone_f42',
    opponents: [], cpuDifficulty: 'medium', job}));
  duel.state.status = 'racing';
  duel.step(dt);
  const world = duel.state.arena.worldJob;
  return {duel, world, step: world.job.steps[0]};
}

const failures = [];
const check = (label, run) => {
  try { run(); } catch (cause) { failures.push(label + ': ' + cause.message); }
};

// Uses the arena's real measured town grid, real actors, and the same movement
// requests as the raid. There is one raider, so combat can't hide a dead end.
{
  const {duel, world, step} = startRaid('watching');
  const origins = [...step.entries, ...step.westEntries, ...step.darkEntries];
  assert.equal(origins.length, 15);
  let checked = 0, longestIdle = 0;
  for (const from of origins) {
    for (const place of [...step.places, step.store, step.gate, step.gateOutside, from.escape]) {
      checked++;
      check(from.id + ' to ' + place.id, () => {
        const id = 'walking-raid-raider';
        applyBrandRequest(duel, world, {type: 'removeBrandAsh', id});
        applyBrandRequest(duel, world, {type: 'spawnBrandAsh', id, kind: 'ash-thrower', from});
        const man = world.actors.find(row => row.id === id);
        const reached = () => place.useSolidId
          ? canUseFrom(man, place, FOOT_FIGHT_RULE.kinds['ash-thrower'].throws.reach, world.footFightWalking)
          : place === step.store ? canUseFrom(man, place, place.radius, world.footFightWalking)
            : footFightGap(man, place.position) <= TOWN_RAID.exitReach;
        let last = {x: man.x, z: man.z}, idle = 0;
        for (let tick = 0; tick < 90 / dt && !reached(); tick++) {
          applyBrandRequest(duel, world, {type: 'moveBrandAsh', id, place});
          // A raider's route is worked out over a few steps (DAY-4-RAID-STALLS): until it is done he has a search under way.
          assert.ok(man.brandAlley ? man.brandAlley.route.length : man.brandSearch, 'the walking route is empty');
          world.clockSec += dt;
          moveJobRaiders(duel, world, dt);
          if (Math.hypot(man.x - last.x, man.z - last.z) >= .08) {
            idle = 0;
            last = {x: man.x, z: man.z};
          } else {
            idle += dt;
            longestIdle = Math.max(idle, longestIdle);
            assert.ok(idle < 5, 'the raider stood still for five seconds');
          }
        }
        assert.ok(reached(), 'the raider never reached the target');
      });
    }
  }
  console.log(`Checked ${checked} walking routes from ${origins.length} landings. Longest observed idle: ${longestIdle.toFixed(2)} s.`);
}

// Stay at the hearth with the three authored lamps selected. Let the real
// game step its own opponents through the exact point where hand play stalled.
for (const name of ['watching', 'hunting']) check(name + ' three-lamp raid', () => {
  const {duel, world} = startRaid(name);
  duel.setInput({interact: true});
  duel.step(dt);
  duel.setInput({interact: false});
  const smothered = [];
  for (let tick = 0; tick < 60 / dt && smothered.length < 2; tick++) {
    duel.step(dt);
    for (const event of world.job.events) if (event.type === 'lampSmothered') smothered.push(event.id);
  }
  assert.equal(smothered[0], 'forge-yard', 'the forge lamp goes out first');
  assert.equal(smothered.length, 2,
    'a second lamp goes out inside the first minute; actors ' + JSON.stringify(world.actors.map(({id, x, z, walkedMetres}) => ({id, x, z, walkedMetres}))));
});

assert.deepEqual(failures, [], 'Tin Town walking failures');
console.log('The Medium Watching and Hunting raids both kept moving after the forge lamp went out.');
