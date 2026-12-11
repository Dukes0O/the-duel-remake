import assert from 'node:assert/strict';
import {App} from '../src/app.js';
import {newWorld} from '../src/world/open/open-record.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {homePart} from '../src/world/open/parts/home.js';
import {newHome, greenhousePots, groundPoint, readableHome} from '../src/world/open/home-rule.js';
import {HOME_CROPS, HOME_CUES, HOME_RAID, HOME_SNEAK} from '../src/world/open/content/home-ground.js';
import {HOME_SIDES} from '../src/world/open/content/home-bounds.js';
import {worldHudModel} from '../src/world/world-hud.js';
import {startHomeRaid, stepHomeRaid, finishHomeRaid} from '../src/world/open/home-raid-rule.js';
import {savedOpenRecord} from '../src/world/open/open-save.js';

const seed = 37;
const glass = {kind: 'greenhouse', i: 8, j: 8, turn: 0, stage: 4};
const tower = {kind: 'tower', i: 12, j: 12, turn: 0, stage: 4};
const ripe = HOME_CROPS.firePeppers.seconds;
const home = {...newHome('Review'), builds: [glass, tower], pots: greenhousePots(glass).map((p, n) =>
  n < 3 ? {...p, crop: 'firePeppers', grown: ripe} : p)};
const view = {openRoam: true, homeGround: true, onFoot: true, partOfDay: 'dark',
  fighter: {position: {...groundPoint(1, 1), y: 0}, yaw: 0, health: 100}, homeKeys: {}, people: []};
const worldOf = record => { const w = newWorld({seed, night: 4}); return {...w, open: {...w.open, home: record}}; };
const outing = (record, raid) => {
  let open = beginOpenLand({id: 'test', open: {world: worldOf(record)}});
  open = stepOpenLand(open, {...view, partOfDay: 'day'}, 0, [homePart]).open;
  open.parts.home.raid = raid;
  return open;
};
const failures = [];
const test = (name, fn) => {
  try { fn(); console.log('PASS ' + name); }
  catch (err) { failures.push(new Error(name + ': ' + err.message)); console.error('FAIL ' + name + ': ' + err.message); }
};

test('lookout explains the unlit tower once, including after reload', () => {
  const first = stepOpenLand(outing(home, startHomeRaid(home, seed, false)), view, .1, [homePart]);
  const spoken = first.requests.filter(r => r.type === 'say' && /crossbow.*lamp/.test(r.text));
  assert.equal(spoken.length, 1);
  assert.match(spoken[0].text, /Wren.*I can't see a thing out there, so the crossbow is no use until we put a lamp up on the tower\./);
  const saved = JSON.parse(JSON.stringify(first.open.world.open.home));
  assert(readableHome(saved));
  assert.equal(saved.version, 24);
  assert.equal(saved.towerDarkTold, true);
  assert.equal(savedOpenRecord({story: {version: 1, open: {...worldOf(saved).open}}}).home.towerDarkTold, true);
  const again = stepOpenLand(outing(saved, startHomeRaid(saved, seed, false)), view, .1, [homePart]);
  assert(!again.requests.some(r => /crossbow.*lamp/.test(r.text)));
  assert(!readableHome({...saved, towerDarkTold: 'yes'}));
});

test('daylight, the lesson and a lamp on the tower do not spend the warning', () => {
  for (const [record, phase, lesson] of [[home, 'day', false], [home, 'dusk', false], [home, 'dark', true],
    [{...home, lamps: [{i: 12, j: 12}]}, 'dark', false], [{...home, builds: [glass]}, 'dark', false]]) {
    const out = stepOpenLand(outing(record, startHomeRaid(record, seed, lesson)), {...view, partOfDay: phase}, .1, [homePart]);
    assert(!out.requests.some(r => /crossbow.*lamp/.test(r.text)));
    assert(!out.open.world.open.home.towerDarkTold);
  }
});

// Let the real sneak reach and pick the pots, then fell him before he escapes.
let carried = {home, raid: startHomeRaid(home, seed, false)};
for (let n = 0; n < 600 && !carried.raid.sneaks?.some(s => s.foods.length); n++)
  carried = stepHomeRaid(carried.home, carried.raid, {...view, partOfDay: 'dusk'}, .25, seed);
const sneak = carried.raid.sneaks.find(s => s.foods.length);
assert(sneak, 'fixture must use a real harvest');
const down = stepHomeRaid(carried.home, carried.raid, {...view, actors: [{id: sneak.id, health: 0}]}, .25, seed);
assert.equal(down.raid.sacks.length, 1);
assert.equal(down.home.pots.filter(p => p.crop && p.grown < ripe).length, 2);

test('raid finishes and departures return only the dropped sack to its pots once', () => {
  for (const outcome of ['left', 'won', 'lost']) {
    const before = JSON.stringify(down);
    const end = finishHomeRaid(down.home, down.raid, outcome, seed);
    assert.deepEqual(end.home.pots, home.pots);
    assert.deepEqual(end.home.foods, home.foods);
    assert.equal(end.raid.sacks.length, 0);
    assert.equal(JSON.stringify(down), before, 'settlement does not mutate its input');
    assert.deepEqual(finishHomeRaid(end.home, end.raid, outcome, seed).home, end.home);
  }
  const left = stepHomeRaid(down.home, down.raid, {...view, leaving: true}, .1, seed);
  assert.deepEqual(left.home.pots, home.pots);
  const timeout = stepHomeRaid(down.home, {...down.raid, seconds: HOME_RAID.seconds - .1}, view, .1, seed);
  assert.deepEqual(timeout.home.pots, home.pots);
  const knockout = stepHomeRaid(down.home, down.raid,
    {...view, fighter: {...view.fighter, health: 0, knockedDown: true}}, 2.5, seed);
  assert.deepEqual(knockout.home.pots, home.pots);
});

test('pickup goes to the store once and a live or escaped sneak keeps his food', () => {
  const picked = stepHomeRaid(down.home, down.raid, {...view, sneakUse: true,
    fighter: {...view.fighter, position: down.raid.sacks[0].position}}, .1, seed);
  const end = finishHomeRaid(picked.home, picked.raid, 'left', seed);
  assert.equal(end.home.foods.firePeppers, 2);
  assert.deepEqual(end.home.pots, down.home.pots);
  assert.deepEqual(finishHomeRaid(carried.home, carried.raid, 'left', seed).home.pots, carried.home.pots);
  let escaped = carried;
  for (let n = 0; n < 400 && !escaped.raid.sneaks[0].fled; n++)
    escaped = stepHomeRaid(escaped.home, escaped.raid, view, .25, seed);
  assert(escaped.raid.sneaks[0].fled);
  assert.deepEqual(finishHomeRaid(escaped.home, escaped.raid, 'left', seed).home.pots, carried.home.pots);
});

test('quitting through App saves the dropped food back in its pots', () => {
  const memory = new Map();
  globalThis.localStorage = {getItem: k => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k)};
  globalThis.cancelAnimationFrame = () => {};
  const app = new App();
  app.audio.unlock = () => {};
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true},
    story: {...app.profile.story, version: 1, open: worldOf(home).open}};
  assert(app._saveProfile());
  app.duel.featureFlags = {enabled: id => ['hidden-road', 'crew-gear', 'warlord-cards', 'story-choices', 'home-ground'].includes(id)};
  assert(app.visitWasteland());
  app.advance(8);
  assert(app.startOpenRoam());
  app.advance(4);
  const job = app.duel.state.arena.worldJob;
  job.open.world.open.home = down.home;
  job.open.parts.home = {...job.open.parts.home, raid: down.raid};
  assert(app.leaveWorldJob());
  assert.equal(app.duel.state.arena.result.settlementSaved, true);
  assert(app.returnToYard());
  assert.deepEqual(savedOpenRecord(app.profile).home.pots, home.pots);
  assert.deepEqual(savedOpenRecord(app.profile).home.foods, home.foods);
});

// RAID-AND-RACE-SIGNALS: the raid's start is said in words naming its side, also after Hetty's early call; the marker
// stands where the riders come in and goes with the raid; the compass points there; the sneak is out 8 s in.
test('the raid is called by its side, marked where the riders come in, and the sneak is out within ten seconds', () => {
  const due = {...home, raids: {...home.raids, sittings: 4, testDone: true, nextDue: 0}};
  const inYard = {...view, fighter: {...view.fighter, position: {...groundPoint(10, 10), y: 0}}};
  const atDusk = mast => {
    let open = beginOpenLand({id: 'test', open: {world: worldOf(due)}});
    open = stepOpenLand(open, {...inYard, partOfDay: 'day'}, 0, [homePart]).open;
    if (mast) open.parts.home = {...open.parts.home, mastNight: open.world.ledger.night};
    return stepOpenLand(open, {...inYard, partOfDay: 'dusk'}, .1, [homePart]);
  };
  for (const mast of [false, true]) {
    const out = atDusk(mast), raid = out.open.parts.home.raid;
    assert(raid, 'the raid starts at dusk');
    const side = HOME_SIDES[raid.side];
    const call = out.requests.find(r => r.type === 'say' && r.lineId === 'open/home-ground/raid-call');
    assert.equal(call?.text, `Rats are on the road from the ${side}, so get up the tower!`, 'a finished tower sends him up it');
    assert.equal(call.urgent, true);
    assert.equal(out.events.some(e => e.cue === HOME_CUES.raidCall), !mast, "Hetty's early call has its own sound");
    const marker = out.requests.find(r => r.type === 'marker');
    assert.ok(marker?.place && Math.hypot(marker.place.x - raid.entry.x, marker.place.z - raid.entry.z) < 1e-9 &&
      marker.place.radius === 6, 'the marker stands where the riders come in');
    assert.equal(out.open.parts.home.raidMarked, true);
    // The compass points there, named, while nothing else gives it a place.
    const worldJob = {open: out.open, job: {steps: [{kind: 'roam'}], stepIndex: 0, stepState: {}}, definition: {steps: [{kind: 'roam'}]}};
    const hud = worldHudModel({worldJob, player: inYard.fighter.position, onFoot: true});
    assert.equal(hud.target?.name, 'The Rats');
    assert.ok(Math.hypot(hud.target.x - raid.entry.x, hud.target.z - raid.entry.z) < 1e-9 && hud.bearing !== null);
    // The raid's end clears the marker, once.
    const open = out.open;
    open.parts.home = {...open.parts.home, raid: {...raid, seconds: HOME_RAID.seconds - .05}};
    const ended = stepOpenLand(open, {...inYard, partOfDay: 'dusk'}, .1, [homePart]);
    assert.equal(ended.open.parts.home.raid, null, 'the raid has ended');
    assert.deepEqual(ended.requests.filter(r => r.type === 'marker'), [{type: 'marker', place: null}]);
    assert.equal(ended.open.parts.home.raidMarked, false);
    assert.equal(worldHudModel({worldJob: {...worldJob, open: ended.open}, player: inYard.fighter.position}).target, null);
  }
  // Without a tower the call sends him to the fence on that side.
  const bare = {...due, builds: [glass]};
  let open = beginOpenLand({id: 'test', open: {world: worldOf(bare)}});
  open = stepOpenLand(open, {...inYard, partOfDay: 'day'}, 0, [homePart]).open;
  const out = stepOpenLand(open, {...inYard, partOfDay: 'dusk'}, .1, [homePart]);
  const side = HOME_SIDES[out.open.parts.home.raid.side];
  assert.ok(out.requests.some(r => r.text === `The Rats are coming from the ${side}, so meet them at the ${side} fence.`));
  // The sneak is out 8 s into the raid, 62 m beyond the far fence, and a sneak walking back out is gone at 60 m.
  assert.equal(HOME_SNEAK.dropSeconds, 8);
  assert.ok(HOME_SNEAK.dropMetres > HOME_SNEAK.lostMetres);
  let raid = startHomeRaid(home, seed, false), record = home;
  for (let n = 0; n < 80 && !raid.sneaks.length; n++) ({home: record, raid} = stepHomeRaid(record, raid, {...view, partOfDay: 'dusk'}, .1, seed));
  assert.ok(Math.abs(raid.seconds - 8) < .11, 'the sneak drops at 8 s: ' + raid.seconds);
});

if (failures.length) throw new AggregateError(failures, failures.map(e => e.message).join('\n'));
console.log('HOME-SNEAKS-2: all checks passed (memory-only saves).');
