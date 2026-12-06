import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {App} from '../src/app.js';
import {arenaResultsScreen} from '../src/screen-arena.js';
import {yardHomeScreen} from '../src/screen-yard-home.js';
import {CHAPTERS, chapterForNight} from '../src/story/chapters.js';
import {bankLedgerHearth, bankOpenHearth, beginLedger, savedLedger} from '../src/story/ledger-save.js';
import {missionNote, refreshMissionBoard} from '../src/story/mission-board.js';
import {NIGHT_2_SITES} from '../src/world/jobs/night-2-sites.js';
import {openMapMarks} from '../src/world/open/map-marks.js';
import {newWorld} from '../src/world/open/open-record.js';
import {routinesPart} from '../src/world/open/parts/routines.js';

const available = new Set(['hidden-road', 'story-choices', 'chapter-check']);
const flags = {enabled: id => available.has(id)};
const off = {enabled: id => id === 'story-choices'};
const firstScene = {name: 'The forge', position: {x: 102, z: 206}, mapMarker: true};
const night = 6;
const fixture = {
  id: 'story-chapter-check', night, switch: 'chapter-check', title: 'Chapter check',
  firstScene, nextUp: 'Meet the crew at the forge.', hearthLine: "Go and see the crew at the forge. We'll bank the hearth when you get back.",
  buildJob: seed => ({id: 'story-chapter-check', name: 'Chapter check', startsAtOnce: true, seed,
    steps: [{id: 'reach-the-forge', kind: 'reach', place: {...firstScene, radius: 5}}]}),
  settle: (profile, chapter) => bankLedgerHearth(profile, chapter.opening.night),
  missionNote: {id: 'chapter-check', title: 'Chapter check', where: 'The forge'},
};

test('the existing nights are dispatched by their chapter rows', () => {
  assert.deepEqual(CHAPTERS.map(row => [row.id, row.night]), [['story-night-1', 1], ['story-night-2', 2], ['story-day-3', 3], ['story-day-4', 4], ['story-night-5', 5]]);
  for (const path of ['story/story-controller.js', 'app.js', 'screen-router.js', 'screen-yard-home.js',
    'story/mission-board.js', 'screen-arena.js', 'arena/modes/world-job.js']) {
    const source = readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
    assert.match(source, /import .*chapters\.js/, path);
    assert.doesNotMatch(source, /['"]story-night-[12]['"]/, path);
  }
});

test('a test chapter uses the same yard, admission, note, results and settlement', () => {
  CHAPTERS.push(fixture);
  try {
    const memory = new Map();
    globalThis.localStorage = {getItem: key => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, String(value)), removeItem: key => memory.delete(key)};
    globalThis.cancelAnimationFrame = () => {};
    const app = new App();
    app.audio.unlock = () => {};
    app.duel.featureFlags = flags;
    const profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true}};
    app.profile = beginLedger(profile, {seed: 19, night}).profile;
    assert(app._saveProfile());
    assert(app.visitWasteland());
    const ledger = savedLedger(app.profile);
    assert.equal(chapterForNight(ledger, flags).chapter, fixture);
    assert.equal(chapterForNight(ledger, flags).finished, false);
    assert.equal(chapterForNight({...ledger, night: night + 1}, flags), null);
    const markup = options => yardHomeScreen({profile: app.profile, playerName: app.player.name,
      escapeHTML: String, featureFlags: flags, ...options});
    assert.match(markup(), /Meet the crew at the forge\./);
    assert.match(markup(), /data-action="story-chapter-check"/);
    assert.match(markup({panel: 'cards'}), /data-action="story-chapter-check"/);
    assert.equal(missionNote('chapter-check').action, fixture.id);
    const facts = {gate: true, storyChoices: true, featureFlags: flags, ledger};
    assert.equal(refreshMissionBoard(null, facts).entries['chapter-check'].status, 'pinned');
    assert.equal(refreshMissionBoard(null, {...facts, featureFlags: off}).entries['chapter-check'], undefined);
    assert.equal(refreshMissionBoard(null, {...facts, ledger: {...ledger, night: night - 1}}).entries['chapter-check'], undefined);
    app.duel.featureFlags = off;
    assert.equal(app._startArenaFight({venueId: 'scablands', mode: 'world-job', opponents: 0, job: fixture.buildJob(19)}), false);
    app.duel.featureFlags = flags;
    assert(app.startChapter(fixture.id));
    const state = app.duel.state;
    const job = state.arena.worldJob;
    assert.equal(job.definition.id, fixture.id);
    const result = {winnerId: 'player'};
    job.chapter = {completed: true, page: {night}, ledger, opening: {night, seed: 19}, remembered: 'Done.'};
    state.status = 'arena_result';
    state.arena.result = result;
    assert.equal(arenaResultsScreen(state, {escapeHTML: String, action: label => label}).title, 'CHAPTER CHECK');
    assert.equal(app._settleArenaResult({result}, state), true);
    assert.deepEqual(result.night2Page, job.chapter.page);
    assert.equal(savedLedger(app.profile).night, night + 1);
  } finally {
    assert.equal(CHAPTERS.pop(), fixture);
  }
});

test('the current chapter owns the hearth and its opening has a map marker', () => {
  CHAPTERS.push(fixture);
  try {
    const makeWorld = number => {
      const world = newWorld({night: number, embers: 3});
      return {...world, open: {...world.open, day: {night: number, seconds: 960}}};
    };
    const world = makeWorld(night);
    const step = (world, featureFlags) => routinesPart.step({}, {world, holds: [], view: {
      featureFlags, openRoam: true, dayClock: true, partOfDay: 'dusk', onFoot: true,
      fighter: {position: NIGHT_2_SITES.hearthFront.position}, interact: true,
    }});
    assert.equal(bankOpenHearth(world, night, {storyChoices: true, featureFlags: flags}), null);
    assert.equal(bankOpenHearth(world, night, {storyChoices: true, featureFlags: off}).ledger.night, night + 1);
    assert.equal(bankOpenHearth(makeWorld(night + 1), night + 1, {storyChoices: true, featureFlags: flags}).ledger.night, night + 2);
    assert.equal(step(world, flags).requests[0].scene.lines[0].words, fixture.hearthLine);
    assert.deepEqual(step(world, flags).requests[0].scene.choices, []);
    assert.equal(step(world, off).requests[0].scene.choices[0].id, 'bank');
    const marks = featureFlags => openMapMarks(world, () => null, {featureFlags}).sites;
    assert.deepEqual(marks(flags).find(mark => mark.id === fixture.id), {id: fixture.id, name: firstScene.name, ...firstScene.position});
    assert.equal(marks(off).some(mark => mark.id === fixture.id), false);
  } finally {
    assert.equal(CHAPTERS.pop(), fixture);
  }
});
