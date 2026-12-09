// BOWL-INSANE-MODE: Show Night's insane mode. The switch needs its dev switch and the player's choice; with it off a night
// plays as before; the choice is remembered in memory-only storage and an old save reads as off; insane scores are kept
// apart from ordinary records in the save and on the shared board; the purse is paid once either way.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Duel} from '../src/game.js';
import {createFeatureFlags, FEATURE_STATES} from '../src/feature-flags.js';
import {createProfile, loadPlayers, savePlayers} from '../src/progression.js';
import {insaneNight, insaneSwitchOn} from '../src/bowl/bowl-insane.js';
import {bowlInsaneChoice, recordBowlScore, setBowlInsane} from '../src/bowl/bowl-save.js';
import {settleShowNight} from '../src/bowl/bowl-night.js';
import {createTurnShow, recordGo, beginGo, passKeyboard, settleTurnGo, currentTurn} from '../src/bowl/bowl-turns.js';
import {ALL_EVENTS, bestsOf, boardSize, emptyBoard, insaneBestsOf, mergeBests, rankBoard, readBoard, standing} from '../src/show-board.js';
import {createShowBoard} from '../src/show-board-client.js';
import {boardPanel, boardStandingLines} from '../src/bowl/bowl-board-screen.js';
import {BOWL_INSANE_LINES} from '../src/bowl/bowl-lines.js';

let checks = 0;
const equal = (actual, expected, label) => { assert.deepEqual(actual, expected, label); checks++; };
const ok = (actual, label) => { assert.ok(actual, label); checks++; };
const memory = (initial = {}) => {
  const values = new Map(Object.entries(initial));
  return {
    get length() { return values.size; },
    key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
};
const escapeHTML = text => String(text).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// The dev switch: off in the released game, and a production address cannot turn it on.
{
  equal(FEATURE_STATES['bowl-insane'], 'dev', 'insane mode starts in development');
  ok(!insaneSwitchOn(createFeatureFlags({storage: null, qa: false})), 'the released game has no insane mode');
  ok(!insaneSwitchOn(createFeatureFlags({storage: null, qa: false, search: '?flags=bowl-insane'})), 'an address cannot open it');
  ok(insaneSwitchOn(createFeatureFlags({storage: null, qa: true, search: '?flags=bowl-insane'})), 'the Preview can');
}

// The one question: true only with the switch and the choice together, and a night without it plays as before.
const showDuel = names => {
  const duel = new Duel({seed: 1989});
  duel.featureFlags = {enabled: name => names.includes(name)};
  return duel;
};
function driven(names, insane, {night = 1, eventIndex = 0} = {}) {
  const duel = showDuel(names), hash = createHash('sha256');
  ok(duel.startBowlNight({night, eventIndex, cpuDifficulty: 'easy', seed: 1989, insane}), 'the night starts');
  for (let step = 0; step < 120 * 20; step++) {
    const t = step / 120;
    duel.setInput({throttle: 1, brake: 0, steer: Math.sin(t * .7) > .4 ? .6 : Math.sin(t * .3) < -.5 ? -.6 : 0, boost: t % 5 > 4});
    duel.step(1 / 120);
    if (step % 60 === 0) {
      const s = duel.state;
      hash.update(JSON.stringify([s.status, +s.s.toFixed(4), +s.lateral.toFixed(4), +s.speedMph.toFixed(4),
        s.bowlNight.event.score, s.opponents.map(r => [+r.s.toFixed(4), +r.lateral.toFixed(4)])]));
    }
  }
  return {duel, digest: hash.digest('hex')};
}
{
  const released = driven(['titan-bowl'], false), asked = driven(['titan-bowl'], true);
  ok(!insaneNight(released.duel.state) && !insaneNight(asked.duel.state), 'without the switch no night is insane');
  ok(!('insane' in asked.duel.state.bowlNight), 'and the night carries nothing new');
  equal(asked.digest, released.digest, 'with the switch off a night plays as before, whatever the choice says');
  const off = driven(['titan-bowl', 'bowl-insane'], false);
  ok(!insaneNight(off.duel.state) && !('insane' in off.duel.state.bowlNight), 'with the choice off no night is insane');
  equal(off.digest, released.digest, 'and it plays as before');
  const on = showDuel(['titan-bowl', 'bowl-insane']);
  ok(on.startBowlNight({night: 1, cpuDifficulty: 'easy', insane: true}) && insaneNight(on.state), 'switch and choice together make the night insane');
  on.state.bowlNight.phase = 'result';
  ok(on.continueBowlNight() && insaneNight(on.state), 'the next event of the night stays insane');
  ok(on.retryBowlEvent() && insaneNight(on.state), 'and so does a restarted one');
  const school = showDuel(['titan-bowl', 'bowl-insane']);
  ok(school.startBowlNight({school: {completed: []}, insane: true}) && insaneNight(school.state), 'Trick School follows the same switch');
}

// The choice: an old save reads as off, only that field changes, and a newer save is left alone.
{
  const old = {...createProfile(), credits: 55, bowl: {version: 1, nightsWon: [1], bestScores: {freestyle: 900}, keep: {a: 1}}};
  equal(bowlInsaneChoice(old), false, 'a save without the field reads as off');
  equal(bowlInsaneChoice(createProfile()), false, 'and so does a save without a Show Night record');
  ok(setBowlInsane(old, false).profile === old && !setBowlInsane(old, false).changed, 'choosing off again writes nothing');
  const on = setBowlInsane(old, true);
  ok(on.ok && on.changed && bowlInsaneChoice(on.profile), 'the choice is recorded');
  equal(on.profile, {...old, bowl: {...old.bowl, insane: true}}, 'nothing else changes');
  equal(old.bowl.insane, undefined, 'and the profile it was given is untouched');
  const newer = {bowl: {version: 2, insane: false}};
  ok(!setBowlInsane(newer, true).ok && setBowlInsane(newer, true).profile === newer, 'a newer record is read only');
  ok(!setBowlInsane({bowl: 'broken'}, true).ok, 'a damaged record is refused');
  const storage = memory();
  ok(savePlayers({version: 2, activePlayerId: 'a', players: [{id: 'a', name: 'A', profile: on.profile},
    {id: 'b', name: 'B', profile: old}]}, storage), 'two players saved in memory');
  equal(loadPlayers(storage).players.map(player => bowlInsaneChoice(player.profile)), [true, false], 'the choice survives a reload, for its player only');
}

// Records: an insane score never replaces an ordinary one, and the night pays once whichever way it was won.
{
  const start = {...createProfile(), bowl: {version: 1, bestScores: {freestyle: 1000, 'car-crush': 400}}};
  const wild = recordBowlScore(start, 'freestyle', 5000, {insane: true});
  ok(wild.changed, 'an insane score is recorded');
  equal(wild.profile.bowl.bestScores.freestyle, 1000, 'the ordinary record stays');
  equal(wild.profile.bowl.insaneScores, {freestyle: 5000}, 'the insane score is in its own list');
  ok(!recordBowlScore(wild.profile, 'freestyle', 4000, {insane: true}).changed, 'a lower insane score changes nothing');
  const plain = recordBowlScore(wild.profile, 'freestyle', 1200);
  equal([plain.profile.bowl.bestScores.freestyle, plain.profile.bowl.insaneScores.freestyle], [1200, 5000], 'and an ordinary score stays out of the insane list');
  equal([bestsOf(plain.profile), insaneBestsOf(plain.profile)], [{freestyle: 1200, 'car-crush': 400}, {freestyle: 5000}], 'the board reads both lists');
  equal(recordBowlScore(start, 'freestyle', 1100).profile.bowl.insaneScores, undefined, 'an ordinary night adds no insane list');
  const result = {night: 1, won: true, bests: {freestyle: 3000, carCrush: 900}, insane: true};
  const settled = settleShowNight(start, result);
  ok(settled.ok && settled.purse > 0, 'an insane night won pays its purse');
  equal(settled.profile.bowl.bestScores, start.bowl.bestScores, 'without touching the ordinary records');
  equal(settled.profile.bowl.insaneScores, {freestyle: 3000, 'car-crush': 900}, 'its scores are insane scores');
  equal(settled.profile.bowl.nightsWon, [1], 'and the night is won');
  const again = settleShowNight(settled.profile, {night: 1, won: true, bests: {freestyle: 1500}});
  ok(again.ok && again.purse === 0 && again.alreadyPaid, 'the same night played the ordinary way pays nothing more');
  equal([again.profile.bowl.bestScores.freestyle, again.profile.bowl.insaneScores.freestyle], [1500, 3000], 'each kind keeps its own best');
}

// A Turn Show plays one way for everyone and records each go that way.
{
  const players = [{id: 'a', name: 'Kyle', profile: createProfile()}, {id: 'b', name: 'Gratian', profile: createProfile()}];
  let show = createTurnShow({night: 1, players, insane: true}).show;
  ok(show.insane, 'the show keeps the choice');
  ok(!('insane' in createTurnShow({night: 1, players}).show), 'an ordinary show carries nothing new');
  show = beginGo(show).show;
  const turn = currentTurn(show);
  const recorded = recordGo(show, {playerId: turn.playerId, event: turn.event, eventIndex: turn.eventIndex, won: true, score: 700});
  const settled = settleTurnGo(players[0].profile, recorded.show, recorded.go, 'a');
  ok(settled.ok && settled.changed, 'the go settles');
  equal([settled.profile.bowl.bestScores, settled.profile.bowl.insaneScores], [{}, {'car-crush': 700}], 'into the insane list only');
  ok(passKeyboard(recorded.show).show.insane, 'and the next go is insane too');
}

// The shared board keeps the two kinds apart, and a board without insane scores is written as it was before.
{
  const ordinary = mergeBests(emptyBoard(), {name: 'Kyle', bests: {freestyle: 1000, 'car-crush': 300}}, '2026-12-08T10:00:00.000Z').board;
  ok(!('insane' in ordinary.players[0]), 'an ordinary row has no insane list');
  equal(readBoard(JSON.parse(JSON.stringify(ordinary))), ordinary, 'and reads back exactly');
  let board = mergeBests(ordinary, {name: 'Gratian', bests: {}, insane: {freestyle: 9000}}, '2026-12-08T10:01:00.000Z').board;
  board = mergeBests(board, {name: 'kyle', bests: {freestyle: 1000}, insane: {freestyle: 2000}}, '2026-12-08T10:02:00.000Z').board;
  equal(readBoard(JSON.parse(JSON.stringify(board))), board, 'insane scores survive the file, with a player who has only those');
  equal(boardSize(board), 2 + 2 + 2, 'every score counts towards what must not be lost');
  equal(rankBoard(board, 'freestyle').map(row => [row.name, row.score]), [['kyle', 1000]], 'the ordinary ranking is as it was');
  equal(rankBoard(board, 'freestyle', {insane: true}).map(row => [row.name, row.score, row.rank]),
    [['Gratian', 9000, 1], ['kyle', 2000, 2]], 'insane scores have their own ranking');
  equal(rankBoard(board, ALL_EVENTS).map(row => [row.name, row.score]), [['kyle', 1300]], 'all events adds ordinary scores only');
  equal(rankBoard(board, ALL_EVENTS, {insane: true}).map(row => row.score), [9000, 2000], 'and insane ones apart');
  equal([standing(board, 'Kyle', 'freestyle').rank, standing(board, 'Kyle', 'freestyle', {insane: true}).rank], [1, 2], 'a player stands on both');
  const same = mergeBests(board, {name: 'Gratian', insane: {freestyle: 10}});
  ok(same.ok && !same.changed && same.board === board, 'a lower insane score changes nothing');
  ok(!mergeBests(board, {name: 'Kyle', bests: {}, insane: {}}).ok, 'a message with no scores is refused');

  const panel = boardPanel({board, status: 'ready', event: 'freestyle', name: 'Kyle', escapeHTML});
  ok(panel.includes('INSANE MODE</h3>') && (panel.match(/class="bowl-board-bolt"/g) ?? []).length === 2, 'the screen marks each insane score');
  ok(panel.indexOf('bowl-board-bolt') > panel.indexOf('INSANE MODE</h3>'), 'and no ordinary score');
  const quiet = boardPanel({board: ordinary, status: 'ready', event: 'freestyle', name: 'Kyle', escapeHTML});
  ok(!quiet.includes('INSANE') && !quiet.includes('bolt'), 'with no insane scores the screen is as before');
  const onlyWild = boardPanel({board, status: 'ready', event: 'freestyle', name: 'Gratian', escapeHTML});
  ok(onlyWild.includes('You are first in insane mode on this board.'), 'a player with insane scores alone is told where they stand');

  const live = createShowBoard();
  await live.submit('Gratian', {}, {freestyle: 100});
  equal(live.board.players[0].insane.freestyle.score, 100, 'the game sends insane scores to the board');
  equal(boardStandingLines(live, 'Gratian', ['freestyle'], {insane: true}), ['You are first on the Freestyle board in insane mode.'], 'and says where one stands');
}

// In the app: one switch on the Show Night screen, remembered for each player, that every night started after it asks.
{
  const store = globalThis.localStorage = memory();
  globalThis.window = new EventTarget(); window.location = {search: ''};
  globalThis.Element ??= class {};
  globalThis.requestAnimationFrame = () => 1; globalThis.cancelAnimationFrame = () => {};
  const {App} = await import('../src/app.js');
  const open = (...extra) => {
    const app = new App();
    app.audio.unlock = app.audio.setPaused = () => {};
    const released = app.duel.featureFlags.base || app.duel.featureFlags;
    const flags = {...released, enabled: name => ['titan-bowl', ...extra].includes(name) || released.enabled(name)};
    flags.base = flags;
    app.duel.featureFlags = flags;
    return app;
  };
  const first = open('bowl-insane');
  ok(first.addPlayer('Gratian').ok, 'a player');
  first.profile = {...first.profile, wasteland: {...first.profile.wasteland, discoveredGate: true}};
  ok(first._saveProfile(), 'the Wasteland gate is open (the show night waits for it)');
  equal(first.showNightChoices().insane, false, 'the switch is off until the player turns it on');
  ok(first.setShowNightInsane(true) && first.showNightChoices().insane === true, 'one press turns it on');
  ok(bowlInsaneChoice(loadPlayers(store).players.find(player => player.name === 'Gratian').profile), 'and the save has it');
  first.dispose?.();

  const reloaded = open('bowl-insane');
  equal([reloaded.player.name, reloaded.showNightChoices().insane], ['Gratian', true], 'after a reload it is still on');
  ok(reloaded.startShowNight(1, {cpuDifficulty: 'easy'}) && insaneNight(reloaded.duel.state), 'and the night is insane');
  ok(!reloaded.setShowNightInsane(false), 'the switch cannot be changed in the middle of a night');
  reloaded.leaveShowNight('menu');
  ok(reloaded.addPlayer('Kyle').ok, 'another player');
  reloaded.profile = {...reloaded.profile, wasteland: {...reloaded.profile.wasteland, discoveredGate: true}};
  ok(reloaded._saveProfile() && reloaded.showNightChoices().insane === false, 'the other player has their own choice (their gate open)');
  const kyle = reloaded.player.id, gratian = reloaded.players.players.find(player => player.name === 'Gratian').id;
  equal(reloaded.turnShowChoices([kyle, gratian]).insane, undefined, 'a Turn Show follows the one who sets it up');
  ok(reloaded.selectPlayer(gratian) && reloaded.turnShowChoices([kyle, gratian]).insane === true, 'here with insane mode on');
  ok(reloaded.startTurnShow(1, [kyle, gratian]), 'the show starts');
  equal(reloaded.turnShowView().show.insane, true, 'and keeps the choice');
  ok(reloaded.beginTurn() && insaneNight(reloaded.duel.state), 'every go is insane, whoever drives it');
  reloaded.leaveTurnShow();
  reloaded.dispose?.();

  const released = open();
  ok(released.selectPlayer(gratian), 'the same player in the released game');
  ok(!('insane' in released.showNightChoices()), 'sees no switch');
  ok(!released.setShowNightInsane(false), 'cannot change it');
  ok(released.startShowNight(1, {cpuDifficulty: 'easy'}) && !insaneNight(released.duel.state), 'and plays an ordinary night');
  ok(bowlInsaneChoice(released.profile), 'the saved choice is kept for later');
  released.dispose?.();
}
ok(BOWL_INSANE_LINES.button(true) === 'INSANE MODE: ON' && BOWL_INSANE_LINES.button(false) === 'INSANE MODE: OFF', 'the switch says which way it is');
ok(!/stands|crowd|ramp|tow|bonus|fire ?work|missile/i.test(BOWL_INSANE_LINES.note + BOWL_INSANE_LINES.turnNote), 'the switch gives no secret away');

console.log(`test-bowl-insane: ${checks} checks passed`);
