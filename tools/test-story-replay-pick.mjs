import assert from 'node:assert/strict';
import {activePlayer, createPlayerRegistry, createProfile, loadPlayers, savePlayers} from '../src/progression.js';
import {SOUND_BANK} from '../src/sound-bank.js';
import {applyChoice, bankHearth, causeOf, createLedger, ledgerPageData, recordedTellCause} from '../src/story/ledger.js';
import {bankLedgerHearth, beginLedger, recordLedgerChoice, savedLedger} from '../src/story/ledger-save.js';
import {bindLedgerReplayKeys, ledgerPageMarkup, ledgerReplayMarkup, night2DawnMarkup, night2JournalMarkup, playJournalNote,
  playLedgerChoice} from '../src/story/ledger-ui.js';
import {night2Remembered} from '../src/world/jobs/night-2.js';
import {keepNight2Replay, settleNight2} from '../src/story/night-2-save.js';
import {NIGHT_2_CHOICES, NIGHT_2_EFFECTS} from '../src/story/scenes/night-2.js';
import {pageFunctions, pageSource} from './scenarios/story-night-2.mjs';

const seed = 2381;
const opening = {seed, night: 2, embers: 4};
const scene = (id, effects) => ({id, effects});
const meetDace = scene('meet-dace', [{type: 'met', person: 'dace', text: 'You met at Tin Town’s gate.'}]);
const salt = scene('salt', NIGHT_2_EFFECTS.salt);
const debt = scene('escaped', NIGHT_2_EFFECTS.escaped);
const gift = [NIGHT_2_CHOICES[0], salt, meetDace, debt];
const inside = [NIGHT_2_CHOICES[2], scene('invite-promise', [
  {type: 'promise', id: 'dot-fire', person: 'dot', text: 'You promised Dot a fire by Night 4.', due: 4},
  {type: 'stock', stock: 'gas', by: 7},
  {type: 'made', id: 'watch-bench'},
]), scene('meet-wim', [{type: 'met', person: 'wim', text: 'Wim slept by the hearth.'}])];

function finished(journal, scrap = 0) {
  const ledger = journal.reduce((entry, choice) => applyChoice(entry, choice).ledger, createLedger(opening));
  return {opening, journal, ledger: bankHearth(ledger).ledger, scrap, completed: true};
}

const base = {...createProfile(), credits: 327, story: {version: 1, elsewhere: {kept: 9}}};
const first = settleNight2(base, finished(gift, 10)).profile;
assert.equal(first.wasteland.scrap, 10);
const legacyLedger = structuredClone(savedLedger(first));
const modernHistory = legacyLedger.history;
legacyLedger.history = modernHistory.map(change => {
  // Original v1 recorded only the keys of a debt and an encounter.
  if (change.type !== 'debt' && change.type !== 'met') return change;
  const {before, after, ...legacy} = change;
  return legacy;
});
const old = {...first, story: {...first.story, ledger: legacyLedger}};
const replay = finished(inside, 50);
const bytes = new Map();
const storage = {getItem: key => bytes.get(key) ?? null, setItem: (key, value) => bytes.set(key, value)};
const durableBefore = JSON.stringify(old);
assert(savePlayers(createPlayerRegistry(old), storage));
const diskBefore = [...bytes.values()][0];
const comparing = settleNight2(old, replay);
assert.strictEqual(comparing.profile, old);
assert.equal(comparing.changed, false);
assert.equal(JSON.stringify(old), durableBefore);
assert.equal([...bytes.values()][0], diskBefore);
const reloaded = activePlayer(loadPlayers(storage)).profile;
assert.deepEqual(savedLedger(reloaded), legacyLedger);
assert.equal(keepNight2Replay(old, {...replay, completed: false}, comparing.replay.expected).ok, false);
assert.equal(settleNight2(old, {...replay, completed: false}).replay, undefined);

const replacement = keepNight2Replay(old, replay, comparing.replay.expected);
assert(replacement.ok && replacement.changed);
assert.equal(replacement.profile.credits, 327);
assert.deepEqual(replacement.profile.story.elsewhere, old.story.elsewhere);
assert.deepEqual(replacement.profile.wasteland, old.wasteland, 'no career pay on replacement');
assert.deepEqual({...savedLedger(replacement.profile), version: undefined}, {...replay.ledger, version: undefined});
assert.equal(keepNight2Replay(replacement.profile, replay, comparing.replay.expected).ok, false, 'stale confirmation');
assert.equal(settleNight2(replacement.profile, finished(gift, 10)).profile.wasteland.scrap, 10);
const unpayable = settleNight2(base, finished(inside)).profile;
const reopen = settleNight2(unpayable, finished(gift, 10)).replay;
assert.equal(keepNight2Replay(unpayable, finished(gift, 10), reopen.expected).profile.wasteland.scrap, 0);

// STORY-NIGHT-2-FLOW: the end of the night is one remembered line from the telling that stands, not the journal page.
assert.equal(night2Remembered(savedLedger(first)), 'Remembered: the Walkers owe you a great favour.');
assert.equal(night2Remembered(legacyLedger), 'Remembered: the Walkers owe you a great favour.',
  'a first-version debt keeps its words on the ledger list');
assert.equal(night2Remembered(savedLedger(replacement.profile)), 'Remembered: you promised Dot a fire by Night 4.',
  'the replacement telling is the one remembered');
assert.equal(night2Remembered(finished([NIGHT_2_CHOICES[3], scene('unseen-scout', NIGHT_2_EFFECTS['unseen-scout'])]).ledger),
  'Remembered: the Walkers will not forget that you turned them away.', 'an unseen scout is never named');
const dawn = night2DawnMarkup({remembered: 'Remembered: <a & b>.'}, text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
assert.match(dawn, /<p class="story-dawn-note" role="status">Remembered: &lt;a &amp; b&gt;\.<\/p>/);
assert.match(dawn, /data-action="night-2-continue">Continue</);
assert(!/What people remember|aria-modal/.test(dawn), 'the dawn does not stop play with the journal page');
const journal = night2JournalMarkup(ledgerPageData(savedLedger(first)), String);
assert(/What people remember/.test(journal) && /data-action="story-journal-close">Back</.test(journal),
  'the journal opens from the pause card as the same page');
const noted = [];
playJournalNote({context: {state: 'running'}, muted: false, _playCue: cue => noted.push(cue)});
assert.deepEqual(noted, ['story.journal.note']);
assert.equal(SOUND_BANK['story.journal.note'].flag, 'story-choices');

const source = causeOf(legacyLedger, 'mark', 'dace-kept-watch');
let later = recordLedgerChoice(old, 3, scene('night-3/wim', [
  {type: 'read', fact: 'mark', key: 'dace-kept-watch'},
  {type: 'tell', source: source.index, text: 'Dace kept watch once.', because: 'The gate stayed lit.'},
  {type: 'stock', stock: 'embers', by: 2}, {type: 'settle', id: 'walkers-great-favour'},
  {type: 'mark', id: 'night-3-left-town'},
  {type: 'met', person: 'dace', text: 'Dace left town.'},
])).profile;
later = bankLedgerHearth(later, 3).profile;
later = recordLedgerChoice(later, 4, scene('night-4/toll', [
  {type: 'debt', id: 'bridge', person: 'dot', text: 'Dot owes you a plank.'},
])).profile;
later = bankLedgerHearth(later, 4).profile;
const oldLater = savedLedger(later).history.filter(change => change.night > 2);
const replacingLater = settleNight2(later, replay).replay;
const laterResult = keepNight2Replay(later, replay, replacingLater.expected).profile;
const laterLedger = savedLedger(laterResult);
assert.equal(laterLedger.version, 1);
assert.equal(laterLedger.night, 5);
assert.deepEqual(laterLedger.history.filter(change => change.night > 2), oldLater);
assert.equal(laterLedger.stocks.embers, 3, 'carry the later nights’ actual gains and burns');
assert.equal(laterLedger.stocks.gas, 7);
assert.equal(laterLedger.encounters.dace, 'Dace left town.');
assert(laterLedger.marks.includes('night-3-left-town'));
assert(!laterLedger.marks.includes('dace-kept-watch'));
assert.deepEqual(laterLedger.obligations.map(item => item.id).sort(), ['bridge', 'dot-fire']);
assert.deepEqual(laterLedger.toldBeforeChange, [3, 4]);
assert.match(ledgerPageMarkup(ledgerPageData(laterLedger), String), /Night 3 was told before this changed/);

let independent = beginLedger(base, {...opening, embers: 0}).profile;
independent = recordLedgerChoice(independent, 2, scene('night-2/gas', [{type: 'stock', stock: 'gas', by: 5}])).profile;
independent = bankLedgerHearth(independent, 2).profile;
independent = bankLedgerHearth(independent, 3).profile;
const gasChanged = finished([scene('night-2/gas', [{type: 'stock', stock: 'gas', by: 8}])]);
const gasReplay = settleNight2(independent, gasChanged).replay;
assert.deepEqual(savedLedger(keepNight2Replay(independent, gasChanged, gasReplay.expected).profile).toldBeforeChange, undefined,
  'an independent night did not read the changed gas');

const ordinary = finished([]);
const shareHeat = finished([scene('share-hearth', [{type: 'shareHearth'}])]);
let heated = settleNight2(base, shareHeat).profile;
heated = bankLedgerHearth(heated, 3).profile;
heated = bankLedgerHearth(heated, 4).profile;
const heatReplay = settleNight2(heated, ordinary).replay;
const unheated = keepNight2Replay(heated, ordinary, heatReplay.expected).profile;
assert.deepEqual(savedLedger(unheated).toldBeforeChange, [3], 'only the extra-burn night depended on sharing the hearth');

let settled = settleNight2(base, finished([NIGHT_2_CHOICES[1]])).profile;
settled = recordLedgerChoice(settled, 3, scene('night-3/done-watch', [{type: 'settle', id: 'walkers-watch'}])).profile;
settled = bankLedgerHearth(settled, 3).profile;
const oldSettlement = structuredClone(settled);
for (const item of oldSettlement.story.ledger.history.filter(change => ['debt', 'settle'].includes(change.type))) {
  delete item.before;
  delete item.after;
}
const watch = finished([NIGHT_2_CHOICES[1]]);
const again = settleNight2(oldSettlement, watch).replay;
assert.deepEqual(again.differences, [], 'an identical legacy debt still stands as originally paid');
const stillSettled = savedLedger(keepNight2Replay(oldSettlement, watch, again.expected).profile);
assert.deepEqual(stillSettled.obligations, []);
assert.equal(stillSettled.toldBeforeChange, undefined);
const noWatch = settleNight2(oldSettlement, ordinary).replay;
assert.match(noWatch.differences.find(change => change.key === 'walkers-watch').kept.text, /two nights/);

const oldNarrator = structuredClone(later);
const originalTell = oldNarrator.story.ledger.history.find(change => change.type === 'tell');
const originalCause = originalTell.cause;
delete originalTell.cause;
const oldNarratorCompare = settleNight2(oldNarrator, replay).replay;
const cutCause = keepNight2Replay(oldNarrator, replay, oldNarratorCompare.expected).profile;
const cutLedger = savedLedger(cutCause);
const cutTell = cutLedger.history.find(change => change.type === 'tell');
assert.deepEqual(cutTell, originalTell);
assert.deepEqual(recordedTellCause(cutLedger, cutTell), originalCause);
const restore = settleNight2(cutCause, finished(gift, 10)).replay;
const restored = savedLedger(keepNight2Replay(cutCause, finished(gift, 10), restore.expected).profile);
const restoredTell = restored.history.find(change => change.type === 'tell');
assert.deepEqual(restoredTell, originalTell);
assert.deepEqual(recordedTellCause(restored, restoredTell), originalCause);
assert.equal(causeOf(restored, 'mark', 'dace-kept-watch').choiceId, originalCause.choiceId);

const rawMarkup = ledgerReplayMarkup(comparing.replay, String);
assert.match(rawMarkup, /As it stands.+This time/);
assert.match(rawMarkup, /2 embers in store/);
assert.match(rawMarkup, /3 embers in store/);
assert.match(rawMarkup, /7 gas in store/);
assert.match(rawMarkup, /Keep how it stands.+Keep this time/);
assert.match(rawMarkup, /<td>The Walkers owe you a great favour\.<\/td><td>No debt\.<\/td>/);
assert.match(rawMarkup, /<td>No promise\.<\/td><td>You promised Dot a fire by Night 4\.<\/td>/);
assert.match(rawMarkup, /Dace: You met at Tin Town’s gate\./);
assert.match(rawMarkup, /role="region" aria-label="Compare tellings" tabindex="0"/);
const confirmation = ledgerReplayMarkup({...comparing.replay, confirming: true}, String);
assert.match(confirmation, /aria-describedby="ledger-replay-warning"/);
assert.match(confirmation, /<\/div><p id="ledger-replay-warning" class="story-replay-warning">The first telling will be forgotten\.<\/p><footer>/,
  'warning precedes the choices and stays outside the scroll region');

const windowEvents = new EventTarget();
const keyboardEvents = new AbortController();
let replayPage = null;
bindLedgerReplayKeys(windowEvents, () => replayPage, keyboardEvents.signal);
const key = (type, code, repeat = false) =>
  windowEvents.dispatchEvent(Object.assign(new Event(type, {cancelable: true}), {code, repeat}));
assert(key('keydown', 'Enter'));
replayPage = {};
assert.equal(key('keydown', 'Enter', true), false, 'Enter held from the closing line');
assert.equal(key('keydown', 'Enter'), false, 'a second press still needs a release');
assert.equal(key('keyup', 'Enter'), false);
assert(key('keydown', 'Enter'), 'fresh native activation');
assert.equal(key('keydown', 'Enter', true), false);
assert(key('keyup', 'Enter'));
assert(key('keydown', 'Space'));
replayPage = {};
assert.equal(key('keyup', 'Space'), false, 'Space begun on the comparison cannot activate confirmation');
assert(key('keydown', 'Space'));
assert.equal(key('keydown', 'Space', true), false);
assert(key('keyup', 'Space'), 'fresh Space activates on release');
windowEvents.dispatchEvent(new Event('blur'));
assert.equal(key('keydown', 'NumpadEnter', true), false, 'the first repeat after focus returns still requires release');
assert.equal(key('keyup', 'NumpadEnter'), false);
assert(key('keydown', 'NumpadEnter'));
assert(key('keydown', 'Escape'));
assert.equal(key('keydown', 'Escape', true), false, 'repeated Escape cannot cancel a new page');
keyboardEvents.abort();
const cues = [];
playLedgerChoice({context: {state: 'running'}, _playCue: cue => cues.push(cue)});
assert.deepEqual(cues, ['story.ledger.choose']);
assert.equal(SOUND_BANK[cues[0]].flag, 'story-choices');
assert(SOUND_BANK[cues[0]].layers.length > 0);
for (const name of Object.keys(pageFunctions)) assert.doesNotThrow(() => new Function('return ' + pageSource(name)));
{
  const {createStoryController} = await import('../src/story/story-controller.js');
  const {chapterById} = await import('../src/story/chapters.js');
  const {night5Count, night5ReplayWorld} = await import('../src/story/night-5-save.js');
  const {newWorld} = await import('../src/world/open/open-record.js');
  const {savedOpenRecord} = await import('../src/world/open/open-save.js');
  const {createNight5, night5Midnight} = await import('../src/world/jobs/night-5-rule.js');
  const {chooseLastNightEnding, finishLastNight, finishLastNightFight, seeLastNightChoices, startLastNight} =
    await import('../src/world/jobs/night-5-last-rule.js');
  const {replacePlayerProfile} = await import('../src/progression.js');

  const opening = newWorld({seed: 75, night: 5, embers: 2});
  const initial = {...createProfile(), story: {version: 1, ledger: {version: 1, ...opening.ledger}},
    wasteland: {...createProfile().wasteland, discoveredGate: true, scrap: 7}};
  const firstNight = startLastNight(night5Midnight(createNight5({...opening, ledger: initial.story.ledger})));
  const finish = (chapter, choice) => finishLastNight(chooseLastNightEnding(seeLastNightChoices(chapter, [choice])));
  const telling = finish(firstNight, 'stand-in-town');
  const replayed = finish(finishLastNightFight(firstNight, 'town', {hearthSmothered: true}), 'stand-on-road');

  const local = new Map();
  let writes = 0, deny = false;
  const disk = {getItem: key => local.get(key) ?? null, setItem(key, value) {
    if (deny) throw new Error('QA store refused this write');
    writes++;
    local.set(key, value);
  }};
  const registry = createPlayerRegistry(initial);
  assert(savePlayers(registry, disk));
  const beforeLocal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: disk});
  try {
    const slot = activePlayer(registry).id;
    const admitted = profile => ({ownerId: slot, ledger: savedLedger(profile), open: savedOpenRecord(profile)});
    const job = {definition: {id: 'story-night-5'}, job: {stepIndex: 0, steps: []}, chapter: telling};
    const state = {status: 'arena_result', cpuDifficulty: 'medium', playerId: slot, arena: {version: 1,
      mode: 'world-job', venueId: 'scablands', phase: 'over', participants: [{id: 'player'}], worldJob: job}};
    const result = () => ({winnerId: 'player', reason: 'job-complete', placings: ['player']});
    const app = {duel: {state}, runId: 'night-5-test', _runPlayerId: slot, profileSaved: true,
      _refreshPlayer() { this._adoptWarlordRegistry(loadPlayers(disk)); },
      _adoptWarlordRegistry(saved) { this.player = activePlayer(saved); this.profile = this.player.profile; },
      _saveShopProfile(previous) {
        const candidate = replacePlayerProfile(loadPlayers(disk), slot, this.profile);
        if (savePlayers(candidate, disk)) { this._adoptWarlordRegistry(candidate); return true; }
        this.profile = previous;
        return false;
      },
    };
    app._refreshPlayer();
    job.chapter = {...telling, savedAtStart: admitted(app.profile)};
    const story = createStoryController(app, {});
    const row = chapterById('story-night-5');
    state.arena.result = result();
    deny = true;
    assert.equal(story.settleNight(state.arena.result, job, row), false);
    assert.ok(state.arena.result.night2SaveIssue);
    assert.equal(writes, 1, 'a refused first completion writes nothing');
    assert.equal(app.profile.wasteland.scrap, 7);
    deny = false;
    assert.equal(story.night2Continue(), true, 'the same owner can retry the first save');
    assert.equal(writes, 2);
    assert.equal(state.arena.result.night2SaveIssue, '');
    assert.equal(state.arena.result.settlementSaved, true);
    assert.deepEqual(night5Count(app.profile), {endings: 1, choices: 1});
    const paid = app.profile.wasteland.scrap;
    assert.ok(paid > 7);
    assert.equal(night5ReplayWorld(app.profile, telling.world).ledger.night, 5);
    const original = JSON.stringify(savedLedger(app.profile));

    state.arena.result = result();
    job.chapter = {...replayed, savedAtStart: admitted(app.profile)};
    deny = true;
    assert.equal(story.settleNight(state.arena.result, job, row), false);
    assert.equal(state.arena.result.night2Replay.discoveryPending, true);
    assert.ok(ledgerReplayMarkup(state.arena.result.night2Replay, String).includes('Retry save'));
    assert.equal(story.chooseNight2Replay('review'), false);
    assert.equal(writes, 2);
    assert.deepEqual(night5Count(app.profile), {endings: 1, choices: 1});
    deny = false;
    assert.equal(story.chooseNight2Replay('discover'), true);
    assert.equal(writes, 3);
    assert.deepEqual(night5Count(activePlayer(loadPlayers(disk)).profile), {endings: 2, choices: 2});
    assert.equal(JSON.stringify(savedLedger(app.profile)), original, 'closing the replay page still keeps the telling');
    assert.equal(story.chooseNight2Replay('keep'), true);
    assert.equal(writes, 3, 'keeping the old telling makes no second write');

    state.arena.result = result();
    story.settleNight(state.arena.result, job, row);
    assert.equal(writes, 3, 'opening the same discovery twice is a no-op');
    assert.equal(story.chooseNight2Replay('review'), true);
    assert.equal(writes, 3, 'asking for confirmation makes no write');
    deny = true;
    assert.equal(story.chooseNight2Replay('replace'), false);
    assert.equal(JSON.stringify(savedLedger(app.profile)), original);
    assert.equal(writes, 3);
    deny = false;
    assert.equal(story.chooseNight2Replay('replace'), true);
    assert.equal(writes, 4);
    assert.ok(savedLedger(app.profile).marks.includes('long-cold-ending/cold-town'));
    assert.deepEqual(night5Count(app.profile), {endings: 2, choices: 2});
    assert.equal(app.profile.wasteland.scrap, paid, 'replays never add pay');
  } finally {
    if (beforeLocal) Object.defineProperty(globalThis, 'localStorage', beforeLocal);
    else delete globalThis.localStorage;
  }
}

console.log('PASS story replay pick: v1 save, original bytes, replacement, career pay, later nights and comparison.');
