import assert from 'node:assert/strict';
import test from 'node:test';
import story from '../src/story/threads/content/the-hangar.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {newWorld} from '../src/world/open/open-record.js';
import {OPEN_THREADS, openThreadSigns, threadsAtBankedHearth, threadsPart} from '../src/world/open/parts/threads.js';
import {missionsPart} from '../src/world/open/parts/missions.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';

const apply = (world, effects) => applyEffects(world, {id: 'fixture/hangar', effects}).world;
const worldAt = (beat, effects = [], night = 7) => apply(newWorld({seed: 1234, night, scrap: 110}),
  [{type: 'thread', id: story.id, to: beat}, ...effects]);
const start = world => beginOpenLand({id: 'open-roam', steps: [{kind: 'roam'}], open: {world}});
const record = open => open.world.open.threads[story.id];
const marked = (open, id) => open.world.ledger.marks.includes(story.id + '/' + id);
const note = id => ({type: 'mark', id: story.id + '/' + id});
const frame = (open, at = {x: 0, z: 0}, view = {}, dt = .1) => stepOpenLand(open, {
  player: {position: at}, fighter: {position: at}, carPosition: at, partOfDay: 'dark',
  openRoam: true, checkpointsEnabled: true, ...view,
}, dt, [threadsPart, missionsPart]);

test('the director loads a dark Hangar sign only when story choices are enabled', () => {
  assert.ok(OPEN_THREADS.includes(story));
  const world = worldAt('lamp');
  const signs = view => openThreadSigns({world, view: {openRoam: true, checkpointsEnabled: true, ...view}});
  assert.ok(signs({partOfDay: 'dark'}).some(sign => sign.id === story.id && sign.at));
  assert.ok(!signs({partOfDay: 'day'}).some(sign => sign.id === story.id));
  assert.ok(!signs({partOfDay: 'dark', checkpointsEnabled: false}).some(sign => sign.id === story.id));
});

test('ignoring the lamp leaves a mark and ends the story', () => {
  const open = start(worldAt('lamp'));
  open.world.ledger.night = 10;
  const next = frame(open).open;
  assert.equal(record(next).end, 'missed');
  assert.ok(marked(next, 'missed-lamp'));
});

const seizedLine = story.beats['spill-seized'].lines[0].words;
const radioCall = result => result.requests.find(request => request.type === 'talk' && request.radio &&
  request.scene.lines.some(row => row.speaker === 'odessa' && row.words === seizedLine));
const answer = (open, call, view = {}) => frame(open, undefined, {...view,
  jobEvents: [{type: 'talkChoice', scene: call.id, id: call.scene.choices[0].id}]});

test('the third night since the spill ends an unfetched purchase away from the culvert', () => {
  let open = start(worldAt('spill-at-the-yard', [note('bought-them-out'), note('bought-load-spilled')]));
  open.world.ledger.night = 10;
  open = frame(open).open;
  assert.equal(record(open).beat, 'spill-seized');
  assert.ok(marked(open, 'lost-bought-load'));
  // Odessa's news comes over the car's radio set, and the storyline ends when the player answers.
  assert.equal(radioCall(frame(open, undefined, {onFoot: true})), undefined, 'the radio waits for the car');
  const called = frame(open);
  const call = radioCall(called);
  assert.ok(call, 'Odessa calls on the radio');
  assert.equal(call.speaker, 'odessa');
  assert.equal(record(called.open).beat, 'spill-seized');
  open = answer(called.open, call).open;
  assert.equal(record(open).end, 'lost-load');
});

const {HANGAR_PLACES: p, HANGAR_YARD: yard, HANGAR_FIND, hangarStepPlace} = await import('../src/world/open/content/the-hangar-places.js');
const {findsPeople} = await import('../src/world/open/content/finds-threads.js');
const {NIGHT_2_SITES} = await import('../src/world/jobs/night-2-sites.js');
const {sitePosition} = await import('../src/world/open/site-rule.js');
const {scablandsFloorsAt} = await import('../src/world/scablands-ground.js');
const {isHeld} = await import('../src/world/open/holds.js');
const {checkThread} = await import('../src/world/open/check-tables.js');
const {walkThread} = await import('./thread-crossings.mjs');
const foot = {onFoot: true};
const at = (open, point, view, dt) => frame(open, point, view, dt).open;
const click = (open, point, option, view = {}) => {
  const scene = story.id + '/' + record(open).beat + '/decision';
  return at(open, point, {...foot, ...view, jobEvents: [{type: 'talkChoice', scene, id: scene + '/' + option}]});
};
const beginAt = (beat, marks = [], night = 7) => start(worldAt(beat, marks.map(note), night));
const missionId = open => open.parts.missions?.active?.mission.id;
const finish = (open, location, view = {}, dt = .1) => {
  const result = frame(open, location, view, dt);
  assert.ok(result.events.some(event => event.type === 'threadMissionOutcome'));
  return at(result.open, location, {...view, combatWrecking: false});
};

test('the lamp has three continuous seconds of unobstructed sight and the site is found in the bay', () => {
  assert.deepEqual(checkThread(story), []);
  assert.deepEqual(walkThread(story).faults, []);
  assert.equal(scablandsFloorsAt(p.approach.x, p.approach.z, []), 1);
  assert.deepEqual(sitePosition('hangar', 1234), p.roof);
  const start = beginAt('lamp');
  const flat = {missionHeightAt: () => 0};
  let open = at(start, p.approach, flat, 2.99);
  assert.equal(record(open).beat, 'lamp');
  const shown = frame(open, p.approach, flat, .02);
  assert.ok(shown.events.some(event => event.cue === 'open.hangar.lamp'));
  assert.equal(record(shown.open).beat, 'east-bay');
  assert.equal(shown.open.world.open.found.includes('hangar'), false);
  open = at(shown.open, p['east-bay'], foot);
  assert.ok(open.world.open.found.includes('hangar'));
  const talk = frame(open, p['east-bay'], {...foot, interact: true});
  assert.ok(talk.requests.some(request => request.scene?.choices.some(row => row.id.endsWith('/share'))));
  const off = frame(start, p.approach, {...flat, checkpointsEnabled: false}, 4);
  assert.equal(record(off.open).beat, 'lamp');
  assert.ok(!off.requests.some(request => request.id === story.id));
});

test('the family choices reach the ruling, bench, departure and loading', () => {
  const fresh = () => at(beginAt('east-bay'), p['east-bay'], foot);
  let open = click(fresh(), p['east-bay'], 'ask-auntie');
  open = at(open, NIGHT_2_SITES.hearthFront.position, foot);
  assert.equal(record(open).end, 'housed');
  assert.ok(marked(open, 'family-housed'));
  const ring = sitePosition('bus-ring', 1234);
  const gasket = hangarStepPlace('gasket', {}, () => ring);
  open = at(click(fresh(), p['east-bay'], 'ask-ring'), gasket, foot);
  assert.equal(record(open).end, 'ring-keeps-it');
  assert.equal(open.world.ledger.words['bus-ring'], 'Friendly');
  assert.ok(marked(open, 'tinkers-moved-in'));
  assert.ok(open.world.ledger.made.includes(story.id + '/west-bench'));
  open = at(fresh(), p.road);
  assert.equal(record(open).end, 'left-alone');
  assert.ok(marked(open, 'left-the-family'));
  assert.ok(frame(open, p['east-bay'], {...foot, interact: true}).requests.some(request => request.id?.endsWith('/engines-stayed')));
  open = click(fresh(), p['east-bay'], 'buy');
  assert.equal(record(open).beat, 'loading');
  assert.equal(open.world.scrap, 20);
  assert.ok(marked(open, 'bought-them-out'));
  open = click(open, p['kit-post'], 'drive-load');
  assert.equal(record(open).beat, 'haul');
});

test('each drive outcome hands over correctly, with a known spill position and no second charge', () => {
  for (const bought of [false, true]) {
    for (const wrecked of [false, true]) {
      let open = at(beginAt('haul', [bought ? 'bought-them-out' : 'shared-by-the-load']), p['car-stop']);
      assert.equal(missionId(open), story.id + '/haul');
      assert.ok(isHeld(open.holds, 'checkpoints'));
      open = at(open, p.road);
      open = finish(open, yard, {combatWrecking: wrecked});
      assert.ok(marked(open, 'tracks-home'));
      assert.equal(isHeld(open.holds, 'checkpoints'), false);
      assert.equal(record(open).end ?? record(open).beat,
        bought ? wrecked ? 'spill-at-the-yard' : 'bought-out' : 'later-load');
      assert.equal(marked(open, 'engines-home'), !wrecked);
      assert.equal(marked(open, 'load-lost'), wrecked && !bought, 'a shared load left in the ditch is lost');
      assert.equal(marked(open, 'bought-load-spilled'), wrecked && bought);
    }
  }
  for (const beat of ['recover-quiet', 'recover-to-yard']) {
    for (const wrecked of [false, true]) {
      const open = at(beginAt(beat, ['bought-them-out', 'bought-load-spilled']), p['spill-culvert']);
      const done = finish(open, yard, {combatWrecking: wrecked});
      assert.equal(done.world.scrap, 110);
      assert.equal(record(done).end ?? record(done).beat, wrecked ? 'spill-pickup' : 'bought-out');
      assert.equal(marked(done, 'bought-load-recovered'), !wrecked);
    }
  }
});

test('the spill clock is measured since the tow beat even on returning or retrying', () => {
  for (const [night, partOfDay, target] of [[8, 'day', 'recover-quiet'], [9, 'day', 'recover-with-two'],
    [9, 'dusk', 'recover-with-three'], [10, 'day', 'spill-seized']]) {
    let open = beginAt('spill-at-the-yard', ['bought-them-out']);
    open = at(open, yard);
    // The pickup was first reached a night after the tow. Age still starts at the tow.
    open.world.ledger.night = night;
    open = at(open, p['spill-culvert'], {...foot, partOfDay});
    if (target !== 'spill-seized') open = click(open, p['spill-culvert'], 'reload', {partOfDay});
    assert.equal(record(open).beat, target);
  }
});

test('shared follow-ups cover both pursuit sizes, giving up the load, and both bay outcomes', async () => {
  const feud = {type: 'feud', of: 'road-rats', by: 1};
  for (const [cars, beat] of [[2, 'two-riders'], [3, 'three-riders']]) {
    let open = start(worldAt('later-load', cars === 3 ? [feud] : []));
    open.world.ledger.night++;
    open = at(open, p['east-bay'], foot);
    open = click(open, p['east-bay'], 'run');
    assert.equal(record(open).beat, beat);
    for (const chase of [beat, cars === 2 ? 'recover-with-two' : 'recover-with-three']) {
      for (const outcome of ['away', 'caught']) {
        const starting = at(beginAt(chase), p['east-bay']);
        assert.equal(starting.parts.missions.active.mission.cars, cars);
        const location = {x: p['east-bay'].x + 1420, z: p['east-bay'].z};
        const result = finish(starting, location, {combatWrecking: outcome === 'caught'}, 123);
        assert.equal(record(result).end ?? record(result).beat,
          outcome === 'caught' ? 'lost-load' : chase.startsWith('recover') ? 'recover-to-yard' : 'load-safe');
        if (outcome === 'away' && chase === beat) {
          assert.equal(result.world.open.favours['east-bay-family'], 1);
          assert.ok(marked(result, 'outran-the-rats'));
        }
        if (outcome === 'caught') assert.ok(marked(result, chase === beat ? 'load-lost' : 'lost-bought-load'));
      }
    }
  }
  let open = beginAt('later-load');
  open.world.ledger.night++;
  open = click(at(open, p['east-bay'], foot), p['east-bay'], 'give-load');
  assert.equal(record(open).end, 'gave-load');
  assert.ok(marked(open, 'load-surrendered'));
  open = at(beginAt('defend'), p['east-bay'], foot);
  const {feudOf} = await import('../src/world/open/open-record.js');
  const won = holdTheBay(open);
  assert.equal(record(won).end, 'bay-held');
  assert.ok(marked(won, 'held-the-bay'));
  assert.equal(won.world.open.favours['east-bay-family'], 1);
  assert.equal(feudOf(won.world, 'road-rats'), 'Raiding', 'holding the bay raises the Road Rats\' feud a step');
  const lost = finish(open, p['east-bay'], {onFoot: false});
  assert.equal(record(lost).end, 'lost-load');
  assert.ok(marked(lost, 'load-lost'));
});

// The bay is held with Maud's brand: two Rats in front of the player, swung at until both are driven out.
function holdTheBay(open) {
  const bay = p['east-bay'];
  const fighter = {position: bay, yaw: 0, health: 100};
  const actors = [.95, 1.4].map((gap, i) => ({id: story.id + '/defend/' + i, position: {...bay, z: bay.z + gap},
    x: bay.x, z: bay.z + gap, health: 40, knockedDown: false}));
  for (let i = 0; i < 80; i++) {
    const result = frame(open, bay, {...foot, fighter, actors, brandSwing: true});
    if (result.events.some(event => event.type === 'threadMissionOutcome'))
      return at(result.open, bay, {...foot, fighter});
    open = result.open;
  }
  assert.fail('the brand never drove both Rats out of the bay');
}

test('a banked hearth records seizure even before the player leaves town again', () => {
  const world = worldAt('spill-pickup', [note('bought-them-out')]);
  const entry = applyEffects(world, {id: 'fixture/tow-date', effects: [
    {type: 'thread', id: story.id, to: 'spill-at-the-yard'},
    {type: 'thread', id: story.id, to: 'spill-pickup'},
  ]}).world;
  entry.ledger.night += 3;
  const banked = threadsAtBankedHearth({world: entry, view: {checkpointsEnabled: true}}, [story]);
  assert.ok(banked.ledger.marks.includes(story.id + '/lost-bought-load'));
  assert.equal(banked.open.threads[story.id].beat, 'spill-seized');
  // Out in the land again, the seizure is told over the radio and is not written a second time.
  const seized = effect => effect.type === 'mark' && effect.id === story.id + '/lost-bought-load';
  let state = {}, written = 0, now = banked, call;
  const input = (world, jobEvents = []) => ({world, holds: [], seconds: 0, seed: world.seed, changes: [], events: [],
    previousEvents: [], view: {player: {position: yard}, carPosition: yard, partOfDay: 'day', openRoam: true,
      checkpointsEnabled: true, jobEvents}});
  for (let i = 0; i < 4 && !now.open.threads[story.id].end; i++) {
    const out = threadsPart.step(state, input(now, call ? [{type: 'talkChoice', scene: call.id, id: call.id}] : []), .1);
    state = out.state;
    call = out.requests?.find(request => request.type === 'talk' && request.radio) ?? call;
    for (const choice of out.choices ?? []) {
      written += choice.effects.filter(seized).length;
      now = applyEffects(now, choice).world;
    }
  }
  assert.ok(call, 'Odessa tells the player on the radio');
  assert.equal(now.open.threads[story.id].end, 'lost-load');
  assert.equal(written, 0, 'the mark was written once, at the hearth');
  assert.equal(now.ledger.history.filter(row => row.key === story.id + '/lost-bought-load').length, 1);
});

test('the sign is a lamp seen within 1,100 metres after dark, from the roads, for three nights, and needs two nights to play', async () => {
  const {witnessSign, isSignAlive} = await import('../src/story/threads/signs.js');
  const {directThreads} = await import('../src/story/threads/director.js');
  const {HANGAR_GLOW, HANGAR_SEEN_WITHIN} = await import('../src/world/open/content/the-hangar-places.js');
  const {ROAD_NET} = await import('../src/world/scablands-road.js');
  const {scablandsSurfaceHeightAt} = await import('../src/world/scablands-ground.js');
  assert.equal(story.sign.kind, 'lights');
  assert.equal(story.sign.seenWithin, HANGAR_SEEN_WITHIN, 'the lamp counts as seen only as far as its glow is drawn');
  const world = worldAt('lamp');
  const [sign] = openThreadSigns({world, view: {openRoam: true, checkpointsEnabled: true, partOfDay: 'dark'}})
    .filter(row => row.id === story.id);
  const lamp = p['east-lamp'];
  const sees = (point, heightAt = () => 0) => witnessSign(sign, {player: {position: point}, partOfDay: 'dark',
    missionHeightAt: heightAt}, 0, 3.1).witnessed;
  const seen = (x, z) => sees({x: HANGAR_GLOW.x + x, z: HANGAR_GLOW.z + z});
  // The lamp counts as seen as far as its glow is drawn, from any side, and no farther (HANGAR-LAMP-READS).
  assert.equal(seen(0, -1090), true, 'from the north');
  assert.equal(seen(0, -1110), false, 'not beyond its glow');
  assert.equal(seen(1090, 0), true, 'from the side');
  // A driver on either road past the Hangar can find it by the lamp, over the land as it lies.
  for (const id of ['boneyard-road', 'mall-boneyard-road']) {
    const nearest = ROAD_NET.road(id).points.reduce((best, point) =>
      Math.hypot(point.x - lamp.x, point.z - lamp.z) < Math.hypot(best.x - lamp.x, best.z - lamp.z) ? point : best);
    assert.ok(Math.hypot(nearest.x - lamp.x, nearest.z - lamp.z) < HANGAR_SEEN_WITHIN - 100, id + ' passes within sight');
    assert.equal(sees(nearest, scablandsSurfaceHeightAt), true, 'the lamp is seen from the ' + id);
  }
  const began = record({world}).began;
  assert.deepEqual([0, 1, 2, 3].map(n => isSignAlive(story, record({world}), began + n)), [true, true, true, false]);
  const fresh = newWorld({seed: 1989, night: 2, scrap: 110});
  fresh.ledger.stocks.embers = 5;
  const weighed = lastNight => directThreads([story], {world: fresh, placeAt: () => lamp, allowsCast: () => true,
    view: {lastNight, outingAvailable: true}}, 'test').some(choice => choice.effects.some(effect => effect.id === story.id + '/director/eligible-2'));
  assert.equal(weighed(3), false, 'one night before the act ends is too few');
  assert.equal(weighed(4), true);
});

test('the director weighs the Hangar only after dark, so the dawn arrival in Tin Town is left to the Runaway', () => {
  const {allowsStart} = HANGAR_FIND;
  assert.deepEqual(['dawn', 'day', 'dusk', 'dark', undefined].map(partOfDay => allowsStart({view: {partOfDay}})),
    [false, false, false, true, false]);
  const fresh = start(newWorld({seed: 1989, night: 2, scrap: 110}));
  const eligible = open => open.world.ledger.marks.includes(story.id + '/director/eligible-2');
  assert.equal(eligible(frame(fresh, {x: 0, z: 0}, {partOfDay: 'day', groundRegion: 'boneyard'}).open), false);
  assert.equal(eligible(frame(fresh, {x: 0, z: 0}, {partOfDay: 'dark', groundRegion: 'boneyard'}).open), true);
  assert.equal(eligible(frame(fresh, {x: 0, z: 0}, {partOfDay: 'dark', groundRegion: 'boneyard', checkpointsEnabled: false}).open), false);
});

test('a lamp left alone goes out: the family is gone, nothing stands in the bay, and Dot hears of it', () => {
  let open = start(worldAt('lamp'));
  open.world.ledger.night = 10;
  open = frame(open).open;
  assert.equal(record(open).end, 'missed');
  assert.ok(marked(open, 'missed-lamp'));
  open = frame(open).open;
  const view = {openRoam: true, checkpointsEnabled: true, partOfDay: 'dark'};
  assert.ok(!openThreadSigns({world: open.world, view}).some(sign => sign.id === story.id), 'the lamp is out');
  assert.deepEqual(findsPeople(open.world), [], 'Maud and Kit are gone');
  assert.equal(open.parts.threads.finds[story.id].solids, null, 'the bay holds no engines');
  const town = {x: 6000, z: 0};
  const told = frame(open, town, {...foot, interact: true, people: [{id: 'dot', position: town}]});
  const dot = told.requests.find(request => request.id === story.id + '/later/lost-lamp');
  assert.equal(dot?.speaker, 'dot');
  assert.equal(dot.scene.lines[0].words, story.later.find(row => row.id === 'lost-lamp').lines[0].words);
});

test('the load rides on the truck only while one of the Hangar\'s drives or chases is running', () => {
  const cargo = open => open.parts.threads.finds[story.id].cargo;
  let open = click(at(beginAt('loading', ['shared-by-the-load']), p['kit-post'], foot), p['kit-post'], 'drive-load');
  assert.equal(record(open).beat, 'haul');
  open = at(open, p['kit-post'], {...foot, carPosition: p['car-stop']});
  assert.equal(cargo(open), undefined, 'the truck is empty until the drive starts');
  open = at(open, p['car-stop']);
  assert.equal(missionId(open), story.id + '/haul');
  open = at(open, p['car-stop']);
  assert.ok(cargo(open), 'the engines ride on the truck');
  open = finish(at(open, p.road), yard);
  assert.equal(cargo(open), undefined, 'the engines are unloaded at the yard');
  let back = at(beginAt('spill-pickup', ['bought-them-out']), yard);
  back = at(back, p['spill-culvert']);
  assert.equal(cargo(back), undefined, 'the truck goes back to the culvert empty');
});

test('every browser-side Hangar expression parses', async () => {
  const {pageFunctions, pageSource} = await import('./scenarios/open-the-hangar.mjs');
  for (const name of Object.keys(pageFunctions)) assert.doesNotThrow(() => new Function('return ' + pageSource(name)));
});

// The family lives in Dace's lattice-ribbed ruin: there is one ruin at the site, and the bays are under its standing ribs.
test('the Hangar and Dace\'s ruin are one ruin, with the bays under its standing ribs', async () => {
  const THREE = await import('three');
  const {DACE_SITE_LAYOUT} = await import('../src/world/open/looks/dace-sites-look.js');
  const {createDaceLook} = await import('../src/world/open/looks/dace-goes-looking-look.js');
  const {createHangarLook} = await import('../src/world/open/looks/the-hangar-look.js');
  const {HANGAR_ENGINES, HANGAR_GLOW, HANGAR_SEEN_WITHIN, hangarStands} = await import('../src/world/open/content/the-hangar-places.js');
  const H = DACE_SITE_LAYOUT.hangar, roof = p.roof, local = key => ({x: p[key].x - roof.x, z: p[key].z - roof.z});
  const standing = H.front - (H.fallen.findIndex(fallen => fallen > 0) - 1) * H.bay;
  for (const key of ['east-bay', 'west-bay', 'east-lamp']) {
    const {x, z} = local(key);
    assert.ok(z < H.front && z > standing && Math.abs(x) < H.half - 1, key + ' is under the standing ribs');
  }
  assert.ok(local('east-bay').x > 0 && local('west-bay').x < 0, 'the east bay and the west bay are on their own sides');
  for (const key of ['kit-post', 'car-stop', 'left-door', 'right-door'])
    assert.ok(local(key).z > H.front, key + ' is outside the open end');
  assert.ok(HANGAR_ENGINES.z > H.front - (H.arches - 1) * H.bay && HANGAR_ENGINES.z + 4.2 + .8 < H.front &&
    Math.abs(HANGAR_ENGINES.x) + 2.25 + 1 < H.half, 'the engines are under the roof');

  const world = worldAt('lamp');
  const open = world => ({parts: {threads: {places: {checkpointsEnabled: true}}}, events: [], seconds: 10, partOfDay: 'dark', world});
  const land = new THREE.Group(), placeAt = (mesh, at) => mesh.position.set(at.x, 0, at.z);
  const dace = createDaceLook(land, placeAt), ruin = land.getObjectByName('The Hangar');
  const away = metres => ({x: roof.x + metres, z: roof.z});
  dace.update(open(world), null, away(HANGAR_SEEN_WITHIN - 10), 0);
  assert.ok(ruin.visible, 'the ruin stands as far off as the lamp can be seen');
  dace.update(open(world), null, away(HANGAR_SEEN_WITHIN + 10), 0);
  assert.ok(!ruin.visible, 'and not beyond it');
  const missed = worldAt('lamp', [{type: 'thread', id: story.id, end: 'missed'}]);
  assert.equal(hangarStands(missed, roof), false, 'a missed Hangar leaves the ruin to Dace\'s own rule');
  dace.update(open(missed), null, away(1000), 0);
  assert.ok(!ruin.visible);
  dace.dispose();

  // The Hangar's own look adds the beds, the engines and the lamp, and no roof of its own.
  // After dark the lamp glows as far as it counts as seen, and fog does not swallow it (HANGAR-LAMP-READS).
  const glowing = createHangarLook(placeAt);
  const night = world => ({...open(world), parts: {threads: {places: {checkpointsEnabled: true, partOfDay: 'dark'}}}});
  const far = glowing.group.getObjectByName('The Hangar lamp seen from afar');
  glowing.update(night(world), null, {x: roof.x, z: roof.z - 900}, 10, 0);
  assert.ok(far.visible && far.material.fog === false, 'the lamp glows from the roads north of the ruin');
  assert.ok(Math.abs(far.position.x - HANGAR_GLOW.x) < 1e-9 && Math.abs(far.position.z - HANGAR_GLOW.z) < 1e-9 &&
    far.position.y === HANGAR_GLOW.y, 'in the middle of the standing bays');
  glowing.update(night(world), null, {x: roof.x, z: roof.z - HANGAR_SEEN_WITHIN - 50}, 10, 0);
  assert.ok(!far.visible, 'not beyond the distance it counts as seen');
  glowing.update(open(world), null, {x: roof.x, z: roof.z - 900}, 10, 0);
  assert.ok(!far.visible, 'and not by day');
  glowing.dispose();
  const hangar = createHangarLook(placeAt);
  hangar.update(open(world), null, roof, 10, 0);
  assert.ok(hangar.group.visible);
  hangar.group.updateWorldMatrix(true, true);
  for (const name of ['The Hangar east bay']) {
    const size = new THREE.Box3().setFromObject(hangar.group.getObjectByName(name)).getSize(new THREE.Vector3());
    assert.ok(size.x < H.half && size.y < 1 && size.z < H.bay, name + ' holds only the family\'s beds');
  }
  hangar.group.traverse(node => {
    if (!node.isMesh) return;
    const size = new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());
    assert.ok(Math.max(size.x, size.z) < 4, node.name + ' is no second roof or wall');
  });
  hangar.dispose();
});
