import assert from 'node:assert/strict';
import {applyChoice, bankHearth, createLedger, FEUD_WORDS, hearthHeatNeeded} from '../src/story/ledger.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {townRaidEffects, townRaidHud, townRaidMapMarks, townRaidStep} from '../src/world/jobs/town-raid.js';
import {stepTownRaid, TOWN_RAID, TOWN_RAID_LINES, townRaidDawnClock, townRaidSize} from '../src/world/jobs/town-raid-rule.js';

const makeLedger = (effects = [], seed = 29) => applyChoice(createLedger({seed, night: 4, embers: 8}),
  {id: 'raid-fixture', effects}).ledger;
const mark = id => ({type: 'mark', id});
const watch = {type: 'debt', person: 'walkers', id: 'walkers-watch', text: 'The Walkers owe you two nights’ watch.'};
const forge = 'forge-yard', pump = 'pump', west = 'west-fence';
const at = value => value.position ?? value;

function raid(options = {}) {
  const step = townRaidStep({ledger: makeLedger(), ...options});
  const man = {};
  const collected = [];
  let state = {}, time = 0;
  const advance = (dt, view = {}) => {
    const result = stepTownRaid(step, state, {onFoot: true, fighter: {position: {x: 7000, y: 0, z: 500}, health: 100},
      ashMen: Object.values(man), ...view}, dt);
    state = result.state;
    time += dt;
    for (const event of result.events) {
      collected.push({...event, time});
      if (event.type === 'footEnemyHit' && man[event.id]) man[event.id].health = event.health;
    }
    for (const request of result.requests) {
      if (request.type === 'spawnBrandAsh') man[request.id] = {id: request.id, position: {...at(request.from)}};
      if (request.type === 'removeBrandAsh') delete man[request.id];
    }
    return result;
  };
  const use = place => {
    const fighter = {position: at(place), health: 100};
    advance(0, {fighter});
    return advance(0, {fighter, interact: true});
  };
  const position = (id, place) => {man[id].position = {...at(place)};};
  return {step, man, collected, advance, use, position, get state() {return state;}};
}
const BRAND_SECONDS = 2;
const first = 'town-raid-ash-1';
const next = 'town-raid-ash-2';
const lines = raid => raid.collected.filter(event => event.type === 'raidLine').map(event => event.id);

for (const [index, feud] of FEUD_WORDS.entries()) {
  assert.equal(townRaidSize(feud), 4 + index * 2);
  assert.equal(townRaidSize(feud, true), 6 + index * 2);
  const r = raid({ledger: makeLedger([{type: 'feud', by: index}]), earlyRaid: true, skipDusk: true});
  for (let i = 0; i <= 160; i++) r.advance(1);
  assert.equal(Object.keys(r.man).length, 6 + index * 2, feud);
}
for (const id of ['fought-the-bridge', 'ash-took-fire']) assert.equal(raid({ledger: makeLedger([mark(id)])}).step.count, 6);
assert.equal(raid({ledger: makeLedger([mark('ash-saw-pot')])}).step.count, 4);
assert.deepEqual(raid().step.places.map(lamp => lamp.name), ['Gate lamp', 'Pump lamp', 'Mast lamp', 'Forge yard lamp', 'West fence lamp']);

{
  const r = raid();
  const lamp = r.step.places.find(lamp => lamp.id === forge);
  assert.equal(r.use(lamp).state.lamps[forge], true);
  assert.equal(r.advance(0, {fighter: {position: at(lamp)}, interact: true}).state.lamps[forge], true, 'held use does not keep toggling');
  assert.equal(r.use(lamp).state.lamps[forge], false);
  r.use(r.step.hearth);
  assert.equal(r.state.arrived, 0);
  r.advance(0);
  assert.ok(r.man[first], 'with every lamp dark the first raider comes to the store immediately');
}

function smother(r, id, lamp) {
  r.position(id, {x: lamp.position.x + 4, y: lamp.position.y, z: lamp.position.z});
  r.advance(0);
  assert.equal(r.state.brandAsh.men[id].ash.targetId, lamp.id);
  r.advance(1);
  assert.equal(r.state.lamps[lamp.id], false);
}

{
  const r = raid({litLamps: [forge, pump], skipDusk: true});
  r.advance(0);
  const lamps = r.step.places.filter(lamp => r.state.lamps[lamp.id]);
  const forgeLamp = lamps.find(lamp => lamp.id === forge);
  const pumpLamp = lamps.find(lamp => lamp.id === pump);
  r.position(first, r.step.store);
  const start = r.advance(.1);
  assert.equal(r.state.embersTaken, 0, 'the store is safe with lights burning');
  assert.ok(start.requests.some(request => request.id === first && request.place.id === forge));
  smother(r, first, forgeLamp);
  r.position(first, r.step.store);
  assert.equal(r.advance(3).state.embersTaken, 0, 'the last lamp still protects the store');
  smother(r, first, pumpLamp);
  r.position(first, r.step.store);
  const theft = r.advance(.2);
  assert.equal(theft.state.embers, 7);
  assert.ok(theft.events.some(event => event.type === 'storeRobbed' && event.cue === 'story.store.robbed'));
  assert.equal(r.advance(.2).state.embers, 7, 'one ember per raider');
  r.advance(34);
  r.position(next, r.step.store);
  assert.equal(r.advance(.01).state.embers, 6, 'both carried embers are out of the store');
  const used = {fighter: {position: at(forgeLamp), health: 100}, heldTool: 'burning-brand'};
  r.advance(BRAND_SECONDS / 2, used);
  assert.equal(r.state.lamps[forge], false);
  assert.equal(r.advance(BRAND_SECONDS / 2, used).state.lamps[forge], true);
}

{
  const r = raid({skipDusk: true});
  r.advance(0);
  r.position(first, r.step.store);
  assert.equal(r.advance(.01).state.roster[first].phase, 'carrying');
  assert.equal(r.state.embers, 7, 'the carried ember leaves the store count immediately');
  assert.match(townRaidHud(r.step, r.state, at(r.step.store)).count, /^7 embers in the store/);
  assert.equal(r.state.embersTaken, 0, 'a carried ember is not lost before the thief escapes');

  const fighter = {position: at(r.step.store), health: 100};
  const caught = r.advance(1, {handFlamerHits: [first], fighter});
  assert.equal(caught.state.roster[first].phase, 'turned');
  assert.equal(caught.state.embers, 8, 'turning a thief inside the wall restores the ember');
  assert.match(townRaidHud(r.step, r.state, at(r.step.store)).count, /^8 embers in the store/);
  assert.deepEqual(caught.events.filter(event => event.type === 'storeEmberReturned'),
    [{type: 'storeEmberReturned', id: first, position: at(r.step.store), cue: 'world.ember.scoop'}]);
  assert.equal(r.advance(.01, {handFlamerHits: [first], fighter}).state.embers, 8,
    'the ember is returned once');

  r.advance(35);
  r.position(next, r.step.store);
  assert.equal(r.advance(.01).state.roster[next].phase, 'carrying');
  r.position(next, r.state.roster[next].escape);
  assert.equal(r.advance(.01).state.roster[next].phase, 'gone');
  assert.equal(r.state.embersTaken, 1);
  assert.equal(r.state.embers, 7);
  r.advance(TOWN_RAID.seconds);
  assert.equal(applyChoice(makeLedger(), {id: 'town-raid', effects: townRaidEffects(r.state.result)}).ledger.stocks.embers, 7);
}

{
  const r = raid({skipDusk: true});
  r.advance(0);
  r.position(first, r.step.store);
  r.advance(.01);
  assert.equal(r.state.roster[first].phase, 'carrying');
  r.advance(TOWN_RAID.seconds);
  assert.equal(r.state.result.embersLeft, 8, 'a carrier still inside at dawn does not take the ember');
  assert.equal(r.state.result.embersTaken, 0);
}

{
  const r = raid({skipDusk: true});
  r.advance(0);
  for (let i = 1; i <= 4; i++) {
    const id = 'town-raid-ash-' + i;
    if (i > 1) r.advance(34);
    r.position(id, r.step.store);
    r.advance(.01);
    assert.equal(r.state.roster[id].phase, 'carrying');
    r.position(id, r.state.roster[id].escape);
    r.advance(.01);
    assert.equal(r.state.roster[id].phase, 'gone');
    assert.equal(r.state.embersTaken, i);
  }
  const goneId = 'town-raid-ash-4';
  const gone = {id: goneId, position: at(r.step.store)};
  r.state.brandAsh.men[goneId].health = 1;
  const staleHit = r.advance(0, {ashMen: [gone], bopHit: goneId});
  assert.equal(staleHit.state.roster[goneId].phase, 'gone', 'a late hit cannot return a departed raider');
  assert.ok(!staleHit.events.some(event => event.type === 'footEnemyHit'), 'the man has already left the town');
  const departure = r.state.elapsed;
  const fullClockShare = (r.step.seconds - departure) / r.step.seconds;
  const atDeparture = townRaidDawnClock(r.step, r.state);
  assert.equal(atDeparture.value, 4);
  assert.ok(Math.abs(atDeparture.value / atDeparture.max - fullClockShare) < 1e-9, 'the bar starts at its old fill');
  const lamp = r.step.places.find(lamp => lamp.id === forge);
  r.advance(0, {fighter: {position: at(r.step.hearth), health: 100}, heldTool: 'burning-brand'});
  const holdingBrand = {fighter: {position: at(lamp), health: 100}, heldTool: 'burning-brand'};
  r.advance(0, holdingBrand);
  r.advance(BRAND_SECONDS, holdingBrand);
  assert.equal(r.state.lamps[forge], true, 'the player can still relight a lamp during the quiet');
  assert.equal(r.state.phase, 'fight', 'dawn does not jump ahead when the last thief leaves');
  const halfway = townRaidDawnClock(r.step, r.state);
  assert.ok(Math.abs(halfway.value / halfway.max - fullClockShare / 2) < 1e-9, 'the bar drains steadily');
  r.advance(1.99);
  assert.equal(r.state.phase, 'fight');
  r.advance(.01);
  assert.equal(r.state.result?.outcome, 'dawn', 'the empty town closes four seconds after the last departure');
  assert.ok(r.state.elapsed - departure < 5);
  assert.equal(r.state.result.embersTaken, 4);
  assert.equal(r.state.result.embersLeft, 4);
  assert.deepEqual(r.state.result.lampsStillLit, [], 'the closing count is held at the moment of departure');
  assert.match(townRaidHud(r.step, r.state, at(lamp)).count, /0 of 5 lamps lit/);
  assert.equal(r.state.result.familiesLeft, 2);
}

function turnAndDrive(r, id) {
  const target = at(r.step.decline);
  r.position(id, target);
  const fighter = {position: {x: target.x, y: target.y, z: target.z - 1.4}, yaw: 0, health: 100};
  r.advance(.01, {brandSwing: true, fighter});
  assert.equal(r.state.brandAsh.men[id].health, 20);
  assert.equal(r.state.roster[id].phase, 'in', 'a full-health thrower stands after one brand hit');
  r.advance(.25, {handFlamerHits: [id], fighter});
  assert.equal(r.state.brandAsh.men[id].health, 10);
  r.advance(.25, {handFlamerHits: [id], fighter});
  assert.equal(r.state.roster[id].phase, 'turned');
  r.position(id, r.step.gate);
  r.advance(.01);
  r.position(id, r.step.gateOutside);
  r.advance(.01);
  assert.equal(r.state.roster[id].phase, 'driven');
}
{
  const r = raid({litLamps: [west], skipDusk: true});
  r.advance(0);
  turnAndDrive(r, first);
  assert.equal(r.state.phase, 'fight');
  r.advance(35);
  turnAndDrive(r, next);
  assert.equal(r.state.phase, 'closing');
  assert.equal(r.state.result.outcome, 'broken');
  assert.deepEqual(r.state.result.lampsStillLit, [west]);
  const written = applyChoice(makeLedger(), {id: 'town-raid', effects: townRaidEffects(r.state.result)}).ledger;
  assert.ok(written.marks.includes('ash-raid-lamp/4/west-fence'));
}

function witness(options = {}) {
  const r = raid({litLamps: [west, forge],
    ledger: makeLedger([mark('night-2-lamps-counted'), mark('dace-sent-away'), mark('walkers-with-clinker'),
      mark('walkers-inside'), mark('paid-ash-toll'), watch, {type: 'made', id: 'tower-west-fence'}]), ...options});
  r.use(r.step.hearth);
  return r;
}
{
  const r = witness();
  assert.equal(r.state.phase, 'offer');
  assert.deepEqual(lines(r), ['dusk', 'offer']);
  r.use(r.step.decline);
  assert.ok(r.collected.some(event => event.type === 'raidTower' && event.side === 'west'));
  assert.ok(r.step.storyPeople.some(person => person.id === 'dace' && person.position.y === r.step.wall.position.y));
  r.advance(0);
  const heard = r.collected.find(event => event.type === 'raidWhistle');
  assert.deepEqual(heard.position, r.step.whistle.position);
  r.advance(TOWN_RAID.warningSeconds - 1);
  assert.equal(r.state.arrived, 0);
  r.advance(1);
  assert.equal(r.collected.find(event => event.type === 'raidArrival').time - heard.time, 20);
  r.position(first, r.step.store);
  const known = r.advance(0);
  assert.ok(known.requests.some(request => request.id === first && request.place.id === west));
  const westLamp = r.step.places.find(lamp => lamp.id === west);
  smother(r, first, westLamp);
  r.advance(6);
  assert.deepEqual(lines(r), ['dusk', 'offer', 'dace', 'scout', 'walkers']);
  assert.equal(r.state.lamps[west], true);
  r.advance(30);
  assert.equal(r.state.roster[next].side, 'west');
  assert.ok(lines(r).includes('paths'));
  const map = townRaidMapMarks(r.step, r.state, [{id: next, x: 5810, z: 5}]);
  assert.equal(map[0].id, next, 'the tower marks its own side even away from a lamp');
  for (const event of r.collected.filter(event => event.id && TOWN_RAID_LINES[event.id])) {
    const line = TOWN_RAID_LINES[event.id];
    assert.deepEqual([event.speaker, event.text], [line.speaker, line.text]);
  }
  r.advance(240);
  assert.equal(r.state.result.towerBurned, 'tower-west-fence');
}
{
  const r = witness();
  r.use(r.step.hearth);
  assert.equal(r.state.result.outcome, 'paid');
  assert.equal(r.state.result.embersPaid, 2);
  assert.equal(r.state.result.embersTaken, 0);
  assert.equal(r.state.result.embersLeft, 6);
  assert.equal(r.state.result.towerBurned, null);
  assert.deepEqual(r.state.result.marks, ['paid-over-wall']);
  assert.equal(r.state.arrived, 0);
}
{
  const r = raid();
  r.use(r.step.hearth);
  for (let i = 0; i < 300; i++) {
    if (r.advance(1).complete) break;
  }
  assert.equal(r.state.result.outcome, 'dawn');
  assert.equal(r.state.result.familiesLeft, 2);
  assert.deepEqual(r.state.result.marks, ['ash-raid', 'families-left']);
  assert.deepEqual(lines(r), ['dusk', undefined, 'families']);
  assert.ok(r.collected.find(event => event.id === 'families').text.includes('East Road'));
  for (const type of ['raidWhistle', 'raidTower']) assert.ok(!r.collected.some(event => event.type === type));
  assert.ok(!r.step.storyPeople.some(person => person.id === 'dace'));
}

const run = seed => {
  const ledger = makeLedger([{type: 'feud', by: 3}, {type: 'made', id: 'tower-wash'}, {type: 'shareHearth'}], seed);
  ledger.extraHeatFrom = 3;
  const r = raid({ledger, towerKeepers: {'tower-wash': 'rell'}, skipDusk: true});
  for (let i = 0; i < 290; i++) {
    for (const [id, actor] of Object.entries(r.man)) if (r.state.roster[id].phase === 'in') {
      if (i % 4 === 2) actor.position = at(r.step.store);
    }
    if (r.advance(1).complete) break;
  }
  const receipt = applyChoice(ledger, {id: 'town-raid', effects: townRaidEffects(r.state.result)});
  assert.equal(receipt.ledger.stocks.embers, r.state.result.embersLeft);
  assert.equal(bankHearth(receipt.ledger).ledger.stocks.embers, r.state.result.embersAfterBank);
  assert.equal(r.state.result.towerBurned, null);
  assert.equal(ledger.stocks.embers, 8);
  return {state: r.state, events: r.collected};
};
assert.deepEqual(run(29), run(29));
assert.notDeepEqual(run(29).events, run(33).events);
for (const id of ['story.store.robbed', 'story.tower.raised', 'story.rule.shouted', 'story.furnace.doors',
  'story.lights.far', 'story.hearth.out']) {
  assert.equal(SOUND_BANK[id].flag, 'story-choices');
  assert.ok(!SOUND_BANK[id].loop && SOUND_BANK[id].layers.length > 0);
}
// After the town's rule a raid's bank burns what the hearth needs that night, the same count the dawn bank burns.
for (const [night, rule, embers] of [[4, null, 1], [6, 'rule-fire-for-work', 1], [6, 'rule-fire-for-anyone', 2],
  [5, 'rule-fire-for-tin-town', 2]]) {
  const ledger = applyChoice(createLedger({seed: 29, night, embers: 8}),
    {id: 'raid-rule-fixture', effects: rule ? [mark(rule)] : []}).ledger;
  assert.equal(townRaidStep({ledger}).bankCost, hearthHeatNeeded(ledger), `${night} ${rule}`);
  assert.equal(townRaidStep({ledger}).bankCost, embers, `${night} ${rule}`);
}
console.log('Town raid: dusk, lamps, store, fight, the seven memories, toll, dawn and repeatable ledger effects passed.');
