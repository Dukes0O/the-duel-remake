import assert from 'node:assert/strict';
import {applyChoice, createLedger} from '../src/story/ledger.js';
import {townRaidHud, townRaidStep} from '../src/world/jobs/town-raid.js';
import {stepTownRaid, TOWN_RAID} from '../src/world/jobs/town-raid-rule.js';

// NIGHT-5-LAST-NIGHT-MENDS item 2: the Tin Town raid cannot end. On the last night a Walker standing at the pump lamp put her
// body in the Ash Men's throw line and they stood by the lamp until the 300 s dawn timer with six alive. A man who has stood in
// one place for TOWN_RAID.standoffSeconds, with nothing thrown or struck, comes in for the player; if he stands off again for
// TOWN_RAID.chargeSeconds he turns for the gate. The raid ends when the last is gone or down, and the top card says how many are left.
const ledger = applyChoice(createLedger({seed: 29, night: 5, embers: 8}), {id: 'standoff', effects: []}).ledger;
const at = value => value.position ?? value;
const fighterAt = {x: 7000, y: 0, z: 500};

function raid(options = {}) {
  const step = townRaidStep({ledger, skipDusk: true, litLamps: ['pump'], earlyRaid: true, seconds: 300, ...options});
  const man = {}, events = [], requests = [];
  let state = {}, time = 0;
  const advance = (dt, view = {}) => {
    const result = stepTownRaid(step, state, {onFoot: true, fighter: {position: fighterAt, health: 100},
      ashMen: Object.values(man), ...view}, dt);
    state = result.state;
    time += dt;
    events.push(...result.events.map(event => ({...event, time})));
    requests.push(...result.requests.map(request => ({...request, time})));
    for (const request of result.requests) {
      if (request.type === 'spawnBrandAsh') man[request.id] = {id: request.id, position: {...at(request.from)}};
      if (request.type === 'removeBrandAsh') delete man[request.id];
    }
    return result;
  };
  return {step, man, events, requests, advance, get state() {return state;}, get time() {return time;}};
}
const first = 'town-raid-ash-1';

{
  // A man who stands where he came in, far from his lamp, comes in for the player after 20 s and rides off after 14 more.
  const r = raid();
  r.advance(0);
  for (let t = 0; t < TOWN_RAID.standoffSeconds - 1; t++) r.advance(1);
  assert.ok(!r.state.roster[first].charging, 'he is given his twenty seconds');
  r.advance(2);
  assert.equal(r.state.roster[first].charging, true, 'a man who has stood off for twenty seconds comes in');
  const order = r.advance(1).requests.find(request => request.type === 'moveBrandAsh' && request.id === first);
  assert.deepEqual(at(order.place), fighterAt, 'he is ordered to the player');
  for (let t = 0; t < TOWN_RAID.chargeSeconds - 2; t++) r.advance(1);
  assert.equal(r.state.roster[first].phase, 'in');
  r.advance(3);
  assert.equal(r.state.roster[first].phase, 'turned', 'and one who stands off again rides away');
  assert.ok(r.events.some(event => event.type === 'raidStandoffEnds' && event.id === first));
}

{
  // A man who keeps walking is never put down as standing off.
  const r = raid();
  r.advance(0);
  for (let t = 0; t < 90; t++) {
    r.man[first].position.x += 1.2;
    r.advance(1);
  }
  assert.ok(!r.state.roster[first].charging && r.state.roster[first].phase === 'in');
}

{
  // Men who all stand off are all turned out, half of them driven breaks the raid, long before dawn, and the card counts the rest.
  const r = raid({skipDusk: true});
  r.advance(0);
  const left = () => townRaidHud(r.step, r.state, fighterAt).count;
  assert.match(left(), new RegExp(`${r.step.count} Ash Men left$`), 'every man is still to come');
  for (let t = 0; t < r.step.seconds && r.state.phase !== 'closing'; t++) {
    for (const [id, actor] of Object.entries(r.man)) {
      const roster = r.state.roster[id];
      if (roster?.phase === 'turned') actor.position = {...at(r.step.gate)};
      else if (roster?.phase === 'gate') actor.position = {...at(r.step.gateOutside)};
    }
    r.advance(1);
  }
  assert.equal(r.state.phase, 'closing', 'the raid closes');
  assert.ok(r.time < r.step.seconds - 20, `it closed at ${r.time} s, well before the ${r.step.seconds} s dawn timer`);
  assert.equal(r.state.result.outcome, 'broken');
  const closing = {...r.state, roster: {...r.state.roster}};
  assert.doesNotMatch(townRaidHud(r.step, closing, fighterAt).count, /left/, 'the card has no count once the raid is closing');
}

{
  // The count falls as men are turned out and comes back to one when the last man is standing.
  const r = raid();
  r.advance(0);
  const count = () => Number(/(\d+) Ash Men? left/.exec(townRaidHud(r.step, r.state, fighterAt).count)?.[1]);
  assert.equal(count(), r.step.count);
  r.advance(1, {handFlamerHits: [first], fighter: {position: at(r.man[first]), health: 100}});
  assert.equal(r.state.roster[first].phase, 'turned');
  assert.equal(count(), r.step.count - 1, 'a man who is down is not counted');
}

console.log('Night 5 raid stand-off: idle men come in, then leave; the raid ends before dawn; the card counts who is left.');
