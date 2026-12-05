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

test('the third night since the spill ends an unfetched purchase away from the culvert', () => {
  let open = start(worldAt('spill-at-the-yard', [note('bought-them-out'), note('bought-load-spilled')]));
  open.world.ledger.night = 10;
  open = frame(open).open;
  open = frame(open).open;
  assert.equal(record(open).end, 'lost-load');
  assert.ok(marked(open, 'lost-bought-load'));
});

const {HANGAR_PLACES: p, HANGAR_YARD: yard, hangarPlace} = await import('../src/world/open/content/the-hangar-places.js');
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
  const gasket = hangarPlace('gasket', {}, () => ring);
  open = at(click(fresh(), p['east-bay'], 'ask-ring'), gasket, foot);
  assert.equal(record(open).end, 'ring-keeps-it');
  assert.equal(open.world.ledger.words['bus-ring'], 'Friendly');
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

test('shared follow-ups cover both pursuit sizes, giving up the load, and both bay outcomes', () => {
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
        if (outcome === 'away' && chase === beat) assert.equal(result.world.open.favours['east-bay-family'], 1);
      }
    }
  }
  let open = beginAt('later-load');
  open.world.ledger.night++;
  open = click(at(open, p['east-bay'], foot), p['east-bay'], 'give-load');
  assert.equal(record(open).end, 'gave-load');
  assert.ok(marked(open, 'load-surrendered'));
  open = at(beginAt('defend'), p['east-bay'], foot);
  const actors = [0, 1].map(i => ({id: story.id + '/defend/' + i, position: p['east-bay']}));
  const won = finish(open, p['east-bay'], {...foot, actors, brandSwing: true, brandSwingHot: true});
  assert.equal(record(won).end, 'bay-held');
  assert.equal(won.world.open.favours['east-bay-family'], 1);
  assert.equal(record(finish(open, p['east-bay'], {onFoot: false})).end, 'lost-load');
});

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
});

test('every browser-side Hangar expression parses', async () => {
  const {pageFunctions, pageSource} = await import('./scenarios/open-the-hangar.mjs');
  for (const name of Object.keys(pageFunctions)) assert.doesNotThrow(() => new Function('return ' + pageSource(name)));
});
