// GAS-RUN-OFFER: what offers the gas run. A new save reaches it by banking Night 2; an older save keeps its offer from the sixth
// Everburn job. Pure profile objects only: no storage, no browser, nothing saved.
import assert from 'node:assert/strict';
import {createProfile} from '../src/progression.js';
import {createStoryController} from '../src/story/story-controller.js';
import {EMBER_JOBS, EMBER_KEY, applyArrivedRun, applyBattleEnding, emberFeud, emberOf, emberRuns} from '../src/story/ember-save.js';
import {writeStory} from '../src/story/story-save.js';
import {savedLedger} from '../src/story/ledger-save.js';
import {night2Banked, night2Opening} from '../src/world/jobs/night-2.js';

let checks = 0;
const same = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (value, label) => { assert.ok(value, label); checks++; };

const gate = profile => ({...profile, wasteland: {...profile.wasteland, version: 1, discoveredGate: true}});
const step = (profile, ...args) => { const result = writeStory(profile, ...args); assert.ok(result.ok, `${args.slice(0, 2).join(' ')}: ${result.reason}`); return result.profile; };
const begun = profile => step(profile, 'ledger', 'begin', night2Opening(7));
const banked = profile => step(begun(profile), 'ledger', 'bank', 2);
const withJobs = (profile, count) => {
  let current = step(profile, EMBER_KEY, 'read');
  for (const id of EMBER_JOBS.slice(0, count)) current = step(current, EMBER_KEY, 'job', id);
  return current;
};
const offered = (profile, on = true) => createStoryController({profile, _switches: () => ({enabled: name => name === 'scablands-runs' && on})}).gasRunAvailable(profile);

const fresh = gate(createProfile());
ok(night2Banked(savedLedger(banked(fresh))), 'a save that banks Night 2 reads as banked');
ok(!night2Banked(savedLedger(begun(fresh))), 'a save in the middle of Night 2 is not banked');

// A new save: no Everburn marks at all.
same(offered(fresh), false, 'a new save with no ledger is not offered the run');
same(offered(begun(fresh)), false, 'Night 2 begun but not banked is not offered the run');
same(offered(banked(fresh)), true, 'Night 2 banked offers the run to a new save');
same(emberOf(banked(fresh)), {}, 'and the new save holds no Everburn mark');
same(offered(banked(fresh), false), false, 'the run stays behind its own switch');
same(offered(banked(createProfile())), false, 'and behind the Hidden Road gate');

// An older save: the sixth job is marked, there is no ledger.
same(offered(withJobs(fresh, 6)), true, 'an older save with all six jobs keeps the offer');
same(offered(withJobs(fresh, 5)), false, 'an older save with five jobs is not offered the run');
same(offered(withJobs(fresh, 0)), false, 'an older save that only read the note is not offered the run');
same(offered(withJobs(fresh, 6), false), false, 'an older save is still behind the switch');
same(offered(banked(withJobs(fresh, 6))), true, 'a save with both is offered the run');

// An arrived run counts for a new save, because the offer is what gates it.
{
  const start = banked(fresh);
  let result = applyArrivedRun(start, 'boneyard');
  ok(result.ok && result.changed, 'a Boneyard run arriving is saved for a new save');
  same([result.feudBefore, result.feudAfter, emberRuns(result.profile)], [2, 3, 1], 'the feud rises one step and one run counts');
  same(emberOf(result.profile).jobs, undefined, 'no job mark is written');
  result = applyArrivedRun(start, 'long');
  same([emberFeud(result.profile), emberRuns(result.profile)], [1, 1], 'the long road lowers the feud');
  ok(!applyArrivedRun(start, 'sideways').ok, 'an unknown road is refused');
  const marked = {...start, story: {...start.story, [EMBER_KEY]: {feud: 4, runs: 3}}};
  const won = applyBattleEnding(marked, 'won');
  ok(won.ok && won.furnaceDead === true && won.feudAfter === 1, 'a won battle kills the furnace and drops the feud for a new save');
}
// An older save still counts exactly as before.
{
  const old = withJobs(fresh, 6);
  const result = applyArrivedRun(old, 'boneyard');
  same([result.ok, result.feudAfter, emberRuns(result.profile)], [true, 3, 1], 'an older save counts a run as before');
  same(emberOf(result.profile).jobs, EMBER_JOBS.slice(), 'and keeps its six job marks');
}
console.log(`PASS test-gas-run-offer: ${checks} checks passed`);
