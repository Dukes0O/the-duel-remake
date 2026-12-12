// ARCADE-CABINET-1: the cabinet in the forge shed and its game, HOLD THE WALL (docs/board/cards/ARCADE-CABINET-1.md and
// docs/ARCADE.md). The card's checks: scrap taken once per go and never with too
// little, the high-score board with initials, and the launcher's side of the contract with a game. Everything here is
// headless, and the boards use memory-only storage. Every game's folder is checked against the contract by
// tools/test-arcade-games.mjs.
import assert from 'node:assert/strict';
import {App} from '../src/app.js';
import {Duel} from '../src/game.js';
import {newWorld} from '../src/world/open/open-record.js';
import {applyEffects} from '../src/world/open/open-effects.js';
import {savedOpenRecord} from '../src/world/open/open-save.js';
import {activePlayer, loadPlayers} from '../src/progression.js';
import {readFileSync} from 'node:fs';
import {FIELD, STEP_SECONDS, newGo, stepGo} from '../arcade/games/hold-the-wall/rules.js';
import {EVENT_CUES, SOUNDS, drawGo} from '../arcade/games/hold-the-wall/screen.js';
import {ARCADE_GAMES, arcadeGame, gamePage} from '../arcade/registry.js';
import {createCabinetLink, readAddress} from '../arcade/kit/cabinet-link.js';
import {startGamePage} from '../arcade/kit/page.js';
import {BOARD_ROWS, STARTING_PEOPLE, backLine, boardKey, canPay, refundChoice, cleanInitials, initialsFrom, payChoice, placeFor, readBoard,
  readableBoard, shortLine, startingBoard, stepLetter, withScore, writeBoard, MOST_CONTINUES, continueChoice, withSecond,
  PROGRESS_CHARS, PROGRESS_PLAYERS, keepProgress, plainProgress, progressKey, readProgress} from '../src/arcade/cabinet-rule.js';
import {ARCADE_SWITCH, CABINET_SCENE, REST_SECONDS, arcadePart, atCabinet, beginCabinetGo, cabinetGoUp, cabinetScene, unplayedGo,
  withUnplayedScrap} from '../src/world/open/parts/arcade.js';
import {ARCADE_PREVIEW, CABINETS, FACING, UPRIGHT, placeCabinet} from '../src/world/open/arcade-place.js';
import {OPEN_PARTS} from '../src/world/open/parts.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {compactOpenJournal} from '../src/world/open/open-save.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {pointInBuilding, roomAt} from '../src/world/open/building-rule.js';
import {forgePosts} from '../src/world/open/content/people-forge.js';
import {createFeatureFlags, FEATURE_STATES} from '../src/feature-flags.js';
import {startTalk, talkScreen, validateTalkScene} from '../src/story/talk.js';
import {CABINET_CUES} from '../src/arcade/cabinet-sound.js';
import {GAME_KEYS, LEFT, MUTE_KEY, PAD_KEYS, PAD_PHASES, PLAYED, READY_SECONDS, gameAddress, mountCabinetScreen,
  padKeys} from '../src/arcade/cabinet-screen.js';
import {ARCADE_CONTROLS, INPUT_CONTEXTS, arcadeControls} from '../src/input-contexts.js';
import {layoutJob} from '../src/controller-layout.js';
import {connectedControllers} from '../src/input-setup.js';
import {createPretendPads} from './pretend-pads.mjs';
import {activeTalkStep} from '../src/world/jobs/steps/talk.js';
import {SCREEN, drawAttract, drawBoard, drawNotice, drawStart} from '../src/arcade/cabinet-draw.js';

const GAME = arcadeGame('hold-the-wall');
const CABINET = CABINETS.find(cabinet => cabinet.game === GAME.id);
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
// 9. The price: taken once per go, never with too little, and said plainly.
{
  equal(GAME.price, 10, 'a go of Hold the Wall costs 10 scrap');
  check(!canPay(9, 10) && canPay(10, 10) && canPay(250, 10) && !canPay(NaN, 10) && !canPay(50, 0), 'a go needs the whole price');
  equal(shortLine(4, 10), 'A go on the cabinet costs 10 scrap. You have 4, so you need 6 more.', 'the short sentence');
  equal(shortLine(0, 10), 'A go on the cabinet costs 10 scrap. You have no scrap, so you need 10 more.', 'the short sentence with none');
  equal(payChoice(3, 10), {id: 'arcade/go/3', effects: [{type: 'scrap', by: -10}]}, 'one scrap effect, with the count in its id');
  assert.throws(() => payChoice(0, 10), TypeError);
  assert.throws(() => payChoice(1, 0), TypeError);
}

// 10. The high-score board: eight rows, ordered, ties below, initials cleaned, its own key, damage read as the start.
{
  const memory = () => {
    const rows = new Map();
    return {rows, getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value))};
  };
  const storage = memory();
  const fresh = readBoard(storage, GAME);
  check(readableBoard(fresh, GAME) && fresh.rows.length === BOARD_ROWS && storage.rows.size === 0,
    'a missing board reads as the start and writes nothing');
  equal(fresh.rows.map(row => [row.initials, row.score]), [['ODE', 8000], ['SOL', 6000], ['MOS', 4800], ['FIN', 3600],
    ['DOT', 2800], ['CIN', 2000], ['WIM', 800], ['TAL', 300]], 'the starting board is Tin Town, from the best score down');
  equal(STARTING_PEOPLE.length, BOARD_ROWS, 'one of Tin Town\'s people for each row');
  equal(boardKey(GAME), 'duel_arcade_hold_the_wall_v1', 'the board\'s own key');
  equal(placeFor(fresh, 8001), 0, 'a top score takes the top');
  equal(placeFor(fresh, 8000), 1, 'a tie stays below the score it ties');
  equal(placeFor(fresh, 300), -1, 'the last score must be beaten');
  equal(placeFor(fresh, 0), -1, 'nothing scores nothing');
  const board = withScore(fresh, {initials: 'gr8', score: 4000});
  equal(board.rows.map(row => row.initials), ['ODE', 'SOL', 'MOS', 'GRA', 'FIN', 'DOT', 'CIN', 'WIM'],
    'a new score goes in its place and the last row drops off');
  check(fresh.rows.length === BOARD_ROWS && fresh.rows[3].initials === 'FIN', 'the board given is not changed');
  equal([cleanInitials('k'), initialsFrom('Gratian'), initialsFrom('Kyle'), initialsFrom(''), initialsFrom(null)],
    ['KAA', 'GRA', 'KYL', 'AAA', 'AAA'], 'initials are three capital letters, offered from the player\'s name');
  check(writeBoard(storage, board, GAME) && storage.rows.has(boardKey(GAME)) && storage.rows.size === 1,
    'the board is written to its own key and nothing else');
  equal(readBoard(storage, GAME), board, 'and read back');
  for (const damaged of ['{', '[]', JSON.stringify({...board, rows: board.rows.slice(1)}),
    JSON.stringify({...board, rows: [...board.rows].reverse()}), JSON.stringify({...board, version: 9}),
    JSON.stringify({...board, game: 'another-game'})]) {
    const bad = memory();
    bad.setItem(boardKey(GAME), damaged);
    equal(readBoard(bad, GAME), startingBoard(GAME), 'a damaged board reads as the start');
    check(bad.rows.get(boardKey(GAME)) === damaged, 'reading a damaged board leaves it as it was');
  }
  check(!writeBoard(storage, {rows: []}, GAME) && readBoard(storage, GAME).rows.length === BOARD_ROWS,
    'an unreadable board is never written');
  check(!writeBoard(null, board, GAME), 'no storage, no write');
  equal([stepLetter('A', -1), stepLetter('Z', 1), stepLetter('M', 2)], ['Z', 'A', 'O'], 'letters go round');
}

// 11. The cabinet in the forge shed, through the open land: a plain sentence when short, one payment per go.
{
  const forge = BUILDINGS.find(row => row.id === 'forge-shed');
  check(roomAt({x: CABINET.x, z: CABINET.z})?.id === 'forge-shed' && roomAt(CABINET.use)?.id === 'forge-shed',
    'the cabinet and its place to stand are inside the forge shed');
  equal([CABINET.room.halfX, CABINET.room.halfZ, CABINET.heading, CABINET.room.use], [.36, .33, -Math.PI / 2, [2.05 - .75, 1.35]],
    'it stands against the east wall with its screen to the west, as the card settled (15 cm further south since Raider Run came)');
  const odessa = pointInBuilding(forge, forge.room.spots.work);
  check(Math.hypot(CABINET.use.x - odessa.x, CABINET.use.z - odessa.z) > 2.5, 'F at the cabinet is out of Odessa\'s reach');
  const door = pointInBuilding(forge, [0, forge.size[1] / 2]);
  check(Math.abs(CABINET.x - door.x) - CABINET.solid.halfX > forge.door.width / 2 + .5, 'the cabinet leaves the door clear');
  check(atCabinet(CABINET.use) === CABINET && atCabinet(null) === null && atCabinet({x: CABINET.use.x + 3.5, z: CABINET.use.z}) === null,
    'the cabinet answers only at its front, inside the shed');
  check(OPEN_PARTS.includes(arcadePart) && OPEN_PARTS.at(-1) === arcadePart, 'the cabinet is the open land\'s last part');
  equal(FEATURE_STATES[ARCADE_SWITCH], 'dev', 'the cabinet is behind its own development switch');
  // The arcade's switch, and arcade-preview, under which a game whose line says reach 'preview' stands (Preview only).
  const flags = (on, preview = true) => createFeatureFlags({storage: null, qa: true,
    search: on ? '?flags=' + ARCADE_SWITCH + (preview ? ',' + ARCADE_PREVIEW : '') : ''});
  const scene = cabinetScene({seed: 5}, 2, GAME, 'KYL');
  validateTalkScene(scene);
  const page = talkScreen(scene, startTalk(scene));
  check(page.phase === 'options' && page.options.length === 2 && page.cabinet?.go === 2 && page.cabinet.price === 10 &&
    page.cabinet.game === GAME.id && page.cabinet.initials === 'KYL' && Number.isSafeInteger(page.cabinet.seed) && !page.walking,
    'the cabinet opens as a talk that fills the screen and stands still');
  equal(scene.choices.map(choice => choice.id), [CABINET_SCENE + '/2/done', CABINET_SCENE + '/2/back'],
    'its first choice says the go was played, its second that the player left before it started');
  equal([PLAYED, LEFT], [0, 1], 'and the launcher sends them in that order');

  const cabinet = (scrap, {on = true, preview = true, sheds = true, name = 'Kyle'} = {}) => {
    let land = beginOpenLand({open: {world: {...sampleWorld('first-night'), scrap}}, steps: [{kind: 'roam'}]});
    const base = {serviceSheds: sheds, featureFlags: flags(on, preview), onFoot: true, fighter: {position: {...CABINET.use}},
      people: forgePosts('day', () => 0), playerName: name};
    return {
      step(extra = {}) { const out = stepOpenLand(land, {...base, ...extra}, 1 / 60, [arcadePart]); land = out.open; return out; },
      get scrap() { return land.world.scrap; },
      get state() { return land.parts.arcade; },
      get journal() { return land.world.open.journal; },
      get world() { return land.world; },
    };
  };
  // The land's steps are 1/60 s; after the cabinet closes, the use key rests REST_SECONDS before it pays again.
  const rest = land => { for (let i = 0; i <= Math.ceil(REST_SECONDS * 60); i++) land.step(); };
  const chose = (go, end = 'done') => ({jobEvents: [{type: 'talkChoice', scene: CABINET_SCENE, id: `${CABINET_SCENE}/${go}/${end}`},
    {type: 'openTalkClosed', scene: CABINET_SCENE, finished: true}]});
  const off = cabinet(50, {on: false});
  const quiet = off.step({interact: true});
  check(!quiet.requests.length && !quiet.changes.length && off.scrap === 50 && !off.state.on, 'with the switch off there is no cabinet');
  const shedless = cabinet(50, {sheds: false});
  check(!shedless.step({interact: true}).requests.length && shedless.scrap === 50, 'outside the story outing there is no cabinet');
  // ARCADE-CABINET-MENDS: Hold the Wall waits for Claude's play, so outside Preview its cabinet does not stand.
  const waiting = cabinet(50, {preview: false});
  const unseen = waiting.step();
  waiting.step({interact: true});
  waiting.step();
  check(GAME.reach === 'preview' && waiting.state.on && !unseen.requests.some(r => r.type === 'solids') &&
    !waiting.state.prompt && waiting.scrap === 50 && !waiting.journal.length && !waiting.state.cabinets.length,
  'a game still waiting for Claude\'s play has no cabinet, prompt or price without arcade-preview');

  const poor = cabinet(4);
  const first = poor.step();
  equal(first.requests.filter(r => r.type === 'solids'), [{type: 'solids', id: CABINET_SCENE, solids: CABINETS.map(c => c.solid)}],
    'every cabinet stands as a solid');
  check(/to play Hold the Wall for 10 scrap/.test(poor.state.prompt), 'walking up shows the price');
  const short = poor.step({interact: true});
  const line = short.requests.find(r => r.type === 'say');
  check(line?.text === shortLine(4, 10) && !short.requests.some(r => r.type === 'talk'), 'too little scrap: the plain sentence, no go');
  check(poor.scrap === 4 && !short.changes.length && !poor.journal.length, 'and nothing is taken');

  const rich = cabinet(25, {name: 'Gratian'});
  rich.step();
  const pay = rich.step({interact: true});
  check(rich.scrap === 15 && pay.changes.length === 1 && pay.changes[0].choiceId === 'arcade/go/1', 'F takes the price once');
  check(!pay.requests.some(r => r.type === 'talk'), 'the launcher waits for the payment to be written');
  const open = rich.step({interact: true});
  const talk = open.requests.find(r => r.type === 'talk');
  check(talk?.id === CABINET_SCENE && talk.scene.cabinet.go === 1 && talk.threadPriority, 'then the launcher opens on the go');
  equal(talk.scene.cabinet.initials, 'GRA', 'offering the initials from the player\'s name');
  check(open.requests.some(r => r.type === 'shedCue' && r.cue === 'open.scrap.paid'), 'with the sound of the scrap paid');
  check(rich.scrap === 15 && rich.journal.length === 1, 'holding F never pays twice');
  // The land stands still while the launcher is up, and hears how it closed on its next step.
  rich.step(chose(1));
  check(rich.state.showing == null && rich.state.played === 1 && rich.scrap === 15, 'the go is played, and its scrap stays paid');
  // The integration review's order: F closed the board at the cabinet, so the land never saw it go down, and its
  // repeats reach the land a moment later as a fresh press. Within the rest it pays for nothing, and no prompt shows.
  rich.step();
  check(rich.state.prompt === '', 'just after the cabinet closes, no prompt shows');
  for (let i = 0; i < Math.floor(REST_SECONDS * 60) - 3; i++) rich.step(i % 2 ? {} : {interact: true});
  check(rich.scrap === 15 && rich.journal.length === 1, 'F pressed again within the rest after the cabinet pays for nothing');
  rest(rich);
  check(/for 10 scrap/.test(rich.state.prompt), 'after the rest the price shows again');
  rich.step({interact: true});
  const second = rich.step();
  check(rich.scrap === 5 && second.requests.find(r => r.type === 'talk')?.scene.cabinet.go === 2, 'a second go pays again');
  // The review's money finding: a pad's button can be both the cabinet's fire and the use key. Pressed to close the
  // launcher after F was tapped to pay, it must not pay for another go until it is let go and pressed again.
  const tapped = cabinet(40);
  tapped.step();
  tapped.step({interact: true});
  tapped.step();
  for (let i = 0; i < 3; i++) tapped.step({...(i === 0 ? chose(1) : {}), interact: true});
  check(tapped.scrap === 30 && tapped.journal.length === 1 && tapped.state.played === 1,
    'the use key held as the launcher closes pays for nothing');
  rest(tapped);
  for (let i = 0; i < 90; i++) tapped.step({interact: true});
  check(tapped.scrap === 30, 'held on through the rest, it still pays for nothing');
  tapped.step();
  tapped.step({interact: true});
  check(tapped.scrap === 20, 'let go and pressed again, it pays for the next go');
  rich.step(chose(2));
  rest(rich);
  const broke = rich.step({interact: true});
  check(rich.scrap === 5 && broke.requests.find(r => r.type === 'say')?.text === shortLine(5, 10), 'and with 5 left, the sentence again');

  // A go that never starts gives its scrap back at once, so nothing paid waits in a cabinet when an outing ends: when
  // another talk pushed it off the screen; the player left the launcher before the go started, or the game would not
  // start; the talk closed without a choice; or the game dropped the talk without a word.
  for (const [why, events] of [['pushed off the screen', [{type: 'openTalkSkipped', scene: CABINET_SCENE}]],
    ['left before it started', chose(1, 'back').jobEvents], ['closed without a choice', [{type: 'openTalkClosed', scene: CABINET_SCENE}]],
    ['dropped without a word', null]]) {
    const left = cabinet(30);
    left.step();
    left.step({interact: true});
    left.step();
    check(left.state.showing?.go === 1 && left.scrap === 20, why + ': the launcher was asked for, and the go paid');
    const outs = [];
    if (events) outs.push(left.step({jobEvents: events}));
    else for (let i = 0; i < 2; i++) outs.push(left.step());
    rest(left);
    check(left.scrap === 30 && left.journal.filter(change => change.choiceId === 'arcade/refund/1').length === 1 &&
      left.state.showing == null && !left.state.played && /for 10 scrap/.test(left.state.prompt), why + ': the scrap comes back, once');
    check(outs.some(out => out.requests.some(r => r.type === 'say' && r.text === backLine(10))), why + ': with a plain sentence');
    for (let i = 0; i < 3; i++) left.step();
    check(left.scrap === 30, why + ': and never twice');
    left.step({interact: true});
    const again = left.step();
    check(again.requests.find(r => r.type === 'talk')?.scene.cabinet.go === 2 && left.scrap === 20,
      why + ': the next press pays for a new go');
  }
  equal(backLine(10), 'Your 10 scrap drops back out of the cabinet.', 'the sentence says what came back');
  // The integration review's save finding: at a bank every payment and every refund folds into one summary row each,
  // so goes given back never grow the save.
  const banked = cabinet(50);
  for (let go = 1; go <= 3; go++) {
    banked.step({interact: true});
    banked.step();
    banked.step(chose(go, 'back'));
    rest(banked);
  }
  check(banked.scrap === 50 && banked.journal.length === 6, 'three goes left before they started: three payments, three refunds');
  const night = banked.journal[0].night;
  const folded = compactOpenJournal({journal: banked.journal}, night + 1, {atBank: true}).record.journal;
  equal(folded.map(row => [row.type, row.choicePrefix, row.entries]), [['summary', 'arcade/go', 3], ['summary', 'arcade/refund', 3]],
    'at a bank they fold into two rows');
  check(refundChoice(4, 10).id === 'arcade/refund/4' && refundChoice(4, 10).effects[0].by === 10, 'a refund is named by its go');
  // The player who pays and steps away in the same moment still gets the launcher.
  const away = cabinet(30);
  away.step();
  away.step({interact: true});
  const moved = away.step({fighter: {position: {x: CABINET.use.x + 4, z: CABINET.use.z}}});
  check(moved.requests.find(r => r.type === 'talk')?.scene.cabinet.go === 1, 'a paid go opens even a step away from the cabinet');

  // From the car, or from outside the shed's wall, F does nothing at the cabinet.
  const car = cabinet(30);
  car.step();
  check(!car.step({onFoot: false, interact: true}).changes.length && car.scrap === 30, 'not from the car');
  const outside = cabinet(30);
  outside.step();
  const behind = {x: CABINET.x + 1, z: CABINET.z};
  check(roomAt(behind) === null && !outside.step({fighter: {position: behind}, interact: true}).changes.length,
    'not through the shed\'s wall');

  // ARCADE-CABINET-MENDS: what a save keeps of a go that waits on its launcher (the outing ended or saved, or the game
  // closed after a save).
  const waits = cabinet(30);
  waits.step();
  waits.step({interact: true});
  check(waits.scrap === 20 && waits.state.paying && unplayedGo(waits.state) === 1, 'a go paid on this tick has not started');
  const keptPaying = withUnplayedScrap(waits.world, waits.state);
  check(keptPaying.scrap === 30 && keptPaying.open.journal.at(-1)?.choiceId === 'arcade/refund/1' && waits.scrap === 20,
    'saved then, its scrap is back in what is saved, and the outing itself is not changed');
  waits.step();
  check(waits.state.showing?.go === 1 && unplayedGo(waits.state) === 1, 'with its launcher up it has still not started');
  const keptShowing = withUnplayedScrap(waits.world, waits.state);
  equal([keptShowing.scrap, keptShowing.open.journal.map(row => row.choiceId)], [30, ['arcade/go/1', 'arcade/refund/1']],
    'saved then, its price is given back once, under the refund the cabinet itself would use');
  check(withUnplayedScrap(keptShowing, waits.state).scrap === 30, 'given back again, it adds nothing');
  check(unplayedGo(waits.state, 1) === null && withUnplayedScrap(waits.world, waits.state, 1) === waits.world,
    'a go whose game began stays spent');
  check(unplayedGo(waits.state, 2) === 1, 'another go having begun does not make this one begun');
  waits.step(chose(1, 'back'));
  check(waits.scrap === 30 && !waits.state.showing && withUnplayedScrap(waits.world, waits.state) === waits.world,
    'a go the cabinet already gave back leaves nothing to give back');
  check(withUnplayedScrap(waits.world, {showing: {go: 1}}).scrap === 30, 'even read from a stale state');
  check(withUnplayedScrap(waits.world, undefined) === waits.world && withUnplayedScrap(waits.world, {on: true}) === waits.world,
    'an outing with no go waiting saves as it stands');
}

// 12. The hooks: the launcher is handed the cabinet by the talk, the HUD shows the prompt, the game's page is built.
{
  const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  check(/cabinet/.test(source('src/story/talk.js')) && /mountCabinetScreen/.test(source('src/story/talk-view.js')) &&
    /send\(\{type: 'select', index\}/.test(source('src/story/talk-view.js')), 'the talk carries the cabinet to its launcher, and back');
  // The cabinet's side reaches a game only through the registry.
  for (const path of ['src/arcade/cabinet-screen.js', 'src/arcade/cabinet-draw.js', 'src/arcade/cabinet-rule.js',
    'src/world/open/arcade-view.js', 'src/world/open/arcade-place.js', 'src/world/open/parts/arcade.js'])
    check(!/hold-the-wall|Hold the Wall/.test(source(path).replace(/^\/\/.*$/gm, '')), path + ' names no game in its code');
  check(/parts\.arcade\?\.prompt/.test(source('src/world/world-hud.js')), 'the HUD shows the cabinet\'s prompt');
  check(/createArcadeView/.test(source('src/world/open/open-view.js')), 'the cabinet is drawn in the open land');
  const rules = source('arcade/games/hold-the-wall/rules.js') + source('src/arcade/cabinet-rule.js') + source('arcade/registry.js');
  check(!/\bdocument\b|\bwindow\b|from 'three'|localStorage/.test(rules), 'the rules use no DOM, no Three.js and no storage of their own');
  check(/arcadePages/.test(source('vite.config.js')) && /arcadePages/.test(source('tools/vite-qa.config.js')),
    'both builds take each game\'s page from the registry');
}

// 13. The cabinet is Odessa's, and its launcher keeps its side of the contract with a game (docs/ARCADE.md).
{
  equal([GAME.owner, GAME.cabinet, GAME.house, GAME.facing], ['Odessa', 'upright', 'forge-shed', 'west'],
    'Hold the Wall\'s cabinet is Odessa\'s upright, in her forge shed');
  check(arcadeGame('nothing') === null && ARCADE_GAMES[0] === GAME && gamePage(GAME.id) === 'arcade/games/hold-the-wall/index.html',
    'Hold the Wall is the first game, with its own page');
  // The address: initials, the board's best, the seed and the sound, and nothing else.
  equal(gameAddress(GAME, {initials: 'kyl', high: 4000, seed: 7, muted: true}),
    '/arcade/games/hold-the-wall/index.html?initials=KYL&high=4000&seed=7&muted=1', 'the launcher opens the game\'s page');
  equal(readAddress('?initials=KYL&high=4000&seed=7&muted=1'), {initials: 'KYL', high: 4000, seed: 7, muted: true},
    'and the game reads it back');
  equal(readAddress(''), {initials: 'AAA', high: 0, seed: 1, muted: false}, 'a page opened alone plays with plain defaults');
  equal(readAddress('?initials=<b>&high=-5&seed=99999999999&muted=yes'), {initials: 'AAA', high: 0, seed: 1, muted: false},
    'and anything else in the address is read as the defaults');
  equal([GAME_KEYS, MUTE_KEY], [['KeyP'], 'KeyM'], 'during a go P stays with the whole game, and M mutes the cabinet');
  // The link: ready once, the score when it changes, over once, and nothing after it; it hears only its own cabinet.
  const sent = [], heard = [];
  const listeners = {};
  const parent = {postMessage: (message, origin) => sent.push([message, origin])};
  const win = {parent, location: {origin: 'http://127.0.0.1:5175'}, addEventListener: (type, fn) => { listeners[type] = fn; },
    removeEventListener() {}};
  const link = createCabinetLink(win);
  link.on('pause', () => heard.push('pause'));
  link.on('muted', value => heard.push('muted ' + value));
  link.ready(); link.ready(); link.score(0); link.score(0); link.score(20); link.over(270.9); link.score(300); link.over(400);
  equal(sent, [[{arcade: 'ready'}, win.location.origin], [{arcade: 'score', score: 0}, win.location.origin],
    [{arcade: 'score', score: 20}, win.location.origin], [{arcade: 'over', score: 270}, win.location.origin]],
  'a game says ready once, its score when it changes, and over once');
  check(link.inCabinet && !link.again(), 'in the cabinet a game never plays a second go');
  listeners.message({origin: win.location.origin, source: parent, data: {arcade: 'pause'}});
  listeners.message({origin: 'http://elsewhere', source: parent, data: {arcade: 'pause'}});
  listeners.message({origin: win.location.origin, source: {}, data: {arcade: 'pause'}});
  listeners.message({origin: win.location.origin, source: parent, data: {arcade: 'muted', muted: true}});
  equal(heard, ['pause', 'muted true'], 'and hears only the cabinet that opened it');
  // Every picture draws on a stand-in canvas, so it needs no browser.
  let fills = 0;
  const ctx = {fillRect() { fills++; }, set fillStyle(colour) {}};
  const go = newGo(4);
  for (let i = 0; i < 400; i++) stepGo(go, {fire: i % 2 === 0, move: Math.sin(i / 30)}, STEP_SECONDS);
  drawGo(ctx, go, {initials: 'KYL', high: 4000, seconds: 3, over: true});
  check(fills > 800, 'the game\'s go draws');
  fills = 0;
  drawStart(ctx, {game: GAME, letters: ['K', 'Y', 'L'], at: 1, seconds: 0});
  check(drawAttract(ctx, startingBoard(GAME), 1, GAME) === 'title' && drawAttract(ctx, startingBoard(GAME), 7, GAME) === 'board',
    'between goes the cabinet shows its title page, then its board');
  drawBoard(ctx, startingBoard(GAME), {highlight: 2, game: GAME, foot: ['A NEW HIGH SCORE!', 'FIRE: BACK TO TIN TOWN']});
  drawNotice(ctx, ["THE CABINET WON'T START", 'YOUR SCRAP COMES BACK']);
  // The launcher draws on the upright cabinet's own tall tube, whatever the game; the game's page then fills the window
  // on its own field (Hold the Wall's round 2: a wide field, no longer the tube's size).
  check(fills > 2000 && SCREEN.width === 224 && SCREEN.height === 288 && FIELD.width > FIELD.height,
    'the launcher\'s screens draw, on the cabinet\'s tube, and the game on its own wide field');
  check(Object.values(EVENT_CUES).every(cue => SOUNDS[cue]) && !Object.keys(SOUNDS).some(cue => CABINET_CUES[cue]),
    'the game\'s events play its own beeps, apart from the cabinet\'s');
  // A second game keeps its own board, and a second cabinet stands where its line says.
  const second = {...GAME, id: 'second-game', best: 5000, at: [-1.2, 1.4], facing: 'north'};
  equal(boardKey(second), 'duel_arcade_second_game_v1', 'a second game has its own board\'s key');
  const rows = new Map(), storage = {getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value))};
  check(writeBoard(storage, startingBoard(GAME), GAME) && !writeBoard(storage, startingBoard(GAME), second) &&
    writeBoard(storage, withScore(startingBoard(second), {initials: 'GRA', score: 9000}), second),
  'a board is written only as its own game\'s');
  check(readBoard(storage, second).rows[0].initials === 'GRA' && readBoard(storage, GAME).rows[0].initials === 'ODE' &&
    startingBoard(second).rows[0].score === 5000 && rows.size === 2, 'and each game reads its own');
  const placed = placeCabinet(second);
  equal([placed.room.use, placed.room.halfX, placed.room.halfZ, placed.heading],
    [[-1.2, 1.4 - UPRIGHT.stand], UPRIGHT.width / 2, UPRIGHT.depth / 2, FACING.north.heading], 'a cabinet facing north');
  check(atCabinet(placed.use, [CABINET, placed]) === placed && atCabinet(CABINET.use, [CABINET, placed]) === CABINET,
    'and the player plays the cabinet whose front the player stands at');
  check(placeCabinet({...second, house: 'nowhere'}) === null && placeCabinet({...second, facing: 'up'}) === null,
    'a line with no such building or facing places no cabinet');
}

// 14. The launcher itself, on a stand-in page: the keys it keeps, the keys it lets go, a pause while the game is still
// opening, and a go put away when its outing ends (the second review's findings).
{
  const origin = 'http://127.0.0.1:5175';
  let now = 0, nextFrame = 1;
  const frames = new Map(), listeners = {}, posted = [], dispatched = [];
  const gameWin = {postMessage: message => posted.push(message), dispatchEvent: event => dispatched.push(event),
    KeyboardEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }};
  const win = {location: {origin}, performance: {now: () => now},
    addEventListener: (type, fn) => { listeners[type] = fn; }, removeEventListener: type => { delete listeners[type]; },
    requestAnimationFrame: fn => { frames.set(nextFrame, fn); return nextFrame++; }, cancelAnimationFrame: id => frames.delete(id)};
  const node = tag => {
    const made = {tag, style: {}, dataset: {}, children: [], hidden: false, isConnected: false, parent: null,
      append(...kids) { for (const kid of kids) Object.assign(kid, {isConnected: true, parent: made}) && made.children.push(kid); },
      setAttribute() {}, remove() { made.isConnected = false; if (made.parent) made.parent.children = made.parent.children.filter(kid => kid !== made); },
      getContext: () => ({fillRect() {}, set fillStyle(colour) {}})};
    if (tag === 'iframe') made.contentWindow = gameWin;
    return made;
  };
  const doc = {createElement: node, defaultView: win, hidden: false};
  const overlay = {dataset: {paused: 'false', muted: 'false'}};
  const stage = Object.assign(node('div'), {ownerDocument: doc, querySelector: () => overlay});
  const tick = (count = 1) => { for (let i = 0; i < count; i++) { now += 1000 / 60; const due = [...frames.values()]; frames.clear(); for (const fn of due) fn(now); } };
  let stopped = 0;
  const press = (code, type = 'keydown', extra = {}) => ({type, code, key: code, repeat: false, ctrlKey: false, metaKey: false,
    altKey: false, preventDefault() {}, stopImmediatePropagation() { stopped++; }, ...extra});
  const done = [], begun = [];
  let begunTaken = true;
  const launcher = mountCabinetScreen(stage, {storage: null, done: index => { done.push(index); return true; },
    begun: () => { begun.push(launcher.phase); return begunTaken; }});
  const say = data => listeners.message({source: gameWin, origin, data});
  const begin = () => {
    launcher.start({game: GAME.id, go: 1, seed: 7, price: 10, initials: 'KYL'});
    launcher.key(press('Space'));
    return launcher.frame;
  };
  // A pause while the game's page is still opening is said again once the game is ready.
  begin();
  check(launcher.phase === 'loading' && launcher.frame?.src.includes('initials=KYL'), 'Space opens the game in its frame');
  overlay.dataset.paused = 'true';
  launcher.hide();
  posted.length = 0;
  say({arcade: 'ready'});
  check(launcher.phase === 'play' && posted.some(m => m.arcade === 'pause') && posted.some(m => m.arcade === 'muted'),
    'a game that becomes ready behind the pause is told to pause, and whether it is muted');
  tick(40);
  check(launcher.phase === 'play' && launcher.frame, 'and its go waits behind the pause');
  overlay.dataset.paused = 'false';
  posted.length = 0;
  launcher.show();
  tick();
  check(posted.some(m => m.arcade === 'resume') && posted.some(m => m.arcade === 'muted' && m.muted === false),
    'back from the pause, the game is told to carry on, with its sound');
  // M mutes the cabinet and never reaches the game or the land, where M opens the map.
  dispatched.length = 0; posted.length = 0; stopped = 0;
  check(launcher.key(press(MUTE_KEY)) && launcher.muted && stopped === 1 && !dispatched.length, 'M mutes the cabinet, and goes no further');
  tick();
  check(posted.some(m => m.arcade === 'muted' && m.muted === true), 'and the game hears that it is muted');
  launcher.key(press(MUTE_KEY, 'keyup'));
  launcher.key(press(MUTE_KEY));
  check(!launcher.muted, 'pressed again, it is heard again');
  // P stays with the whole game, which pauses; the game never sees it.
  stopped = 0;
  check(launcher.key(press('KeyP')) && stopped === 0 && !dispatched.length, 'P goes on to the whole game, not to the frame');
  // A key let go with Ctrl down is still let go in the game.
  launcher.key(press('ArrowLeft'));
  launcher.key(press('ArrowLeft', 'keyup', {ctrlKey: true}));
  check(dispatched.map(event => event.type + ' ' + event.code).join() === 'keydown ArrowLeft,keyup ArrowLeft',
    'a key let go with Ctrl down is let go in the game');
  check(!launcher.key(press('KeyS', 'keydown', {ctrlKey: true})), 'a key pressed with Ctrl stays with the whole game');
  // Escape ends the go; its repeats are kept from the shed, but a fresh press is the player's again.
  say({arcade: 'score', score: 120});
  launcher.key(press('Escape'));
  check(launcher.phase === 'done', 'Escape during the go ends it');
  tick();
  equal(done, [PLAYED], 'and the go counts as played');
  stopped = 0;
  check(launcher.key(press('Escape', 'keydown', {repeat: true})) && stopped === 1, 'the held Escape\'s repeats stay with the cabinet');
  launcher.hide();
  tick();
  check(launcher.phase === null && !launcher.frame, 'once its talk is gone, the ended go is put away');
  check(!launcher.key(press('Escape')), 'a fresh Escape, its key-up missed, is the player\'s again');
  // The integration review's order: F closes the board, the cabinet goes, and F's repeats arrive half a second later.
  // They stay with the cabinet until F is let go, so the land never takes them for a fresh press of the use key.
  done.length = 0;
  begin();
  say({arcade: 'ready'});
  launcher.key(press('Space'));
  say({arcade: 'over', score: 50});
  check(launcher.phase === 'board', 'the go over, the board shows');
  tick(70);
  launcher.key(press('KeyF'));
  tick();
  equal(done, [PLAYED], 'F closes the board');
  launcher.hide();
  tick();
  stopped = 0;
  check(launcher.key(press('KeyF', 'keydown', {repeat: true})) && launcher.key(press('KeyF', 'keydown', {repeat: true})) &&
    stopped === 2, 'F\'s repeats after the cabinet closed stay with the cabinet');
  check(launcher.key(press('Space', 'keydown', {repeat: true})) && stopped === 3,
    'and so do the repeats of the fire key held since the go');
  check(launcher.key(press('KeyF', 'keyup')) && stopped === 3, 'F let go is let go everywhere');
  check(!launcher.key(press('KeyF')), 'and pressed again, F is the player\'s, to pay for a new go');
  launcher.key(press('KeyF', 'keyup'));
  launcher.key(press('Space', 'keyup'));
  // A go whose talk went away while the whole game is not paused (its outing ended) is put away with its frame.
  begin();
  say({arcade: 'ready'});
  launcher.hide();
  tick(29);
  check(launcher.phase === 'play', 'a talk away for a moment keeps its go');
  tick(2);
  check(launcher.phase === null && !launcher.frame, 'a talk gone with its outing takes the game away with it');
  // ARCADE-CABINET-MENDS: the outing is told the go has started once its game plays on the screen, and not before.
  begun.length = 0;
  begunTaken = false;
  begin();
  tick(3);
  check(!begun.length, 'a go whose game is still opening has not started');
  overlay.dataset.paused = 'true';
  launcher.hide();
  say({arcade: 'ready'});
  tick(3);
  check(launcher.phase === 'play' && !begun.length, 'nor has one whose game became ready behind the pause');
  overlay.dataset.paused = 'false';
  launcher.show();
  tick();
  equal(begun, ['play'], 'once its game plays on the screen, the outing is told the go has started');
  tick(2);
  check(begun.length === 3, 'and told again on each frame until the game takes it');
  begunTaken = true;
  tick(3);
  check(begun.length === 4, 'and then no more');
  // A game that says `over` before `ready` goes straight to its board: that go has started too (the review's point).
  begun.length = 0;
  begin();
  say({arcade: 'over', score: 30});
  tick();
  equal([launcher.phase, begun], ['board', ['board']], 'a go that skipped to its board has started');
  // A go that never started and ends as left (the game would not open) is never said to have started.
  begun.length = 0;
  begin();
  tick(Math.ceil(READY_SECONDS * 60) + 4 * 60 + 4);
  check(launcher.phase === 'done' && !begun.length, 'a go left before it started is never said to have started');
  // A game that never says ready: the go is closed after READY_SECONDS and its scrap comes back.
  done.length = 0;
  begin();
  tick(Math.ceil(READY_SECONDS * 60) + 2);
  check(launcher.phase === 'broken' && !launcher.frame, 'a game that never says ready is closed');
  tick(4 * 60);
  equal(done, [LEFT], 'and the go is left, so its scrap comes back');
  launcher.dispose();
  check(!listeners.message, 'the launcher stops listening when it is let go');

  // The game's side: a key already down when the go opened reaches the game as repeats, and counts as held.
  const on = {}, steps = [];
  let drawn = null;
  const style = () => ({});
  const pageWin = {location: {origin, search: ''}, postMessage() {}, addEventListener: (type, fn) => { on[type] = fn; },
    requestAnimationFrame: fn => { drawn = fn; },
    document: {documentElement: {style: style()}, body: {style: style(), append() {}},
      createElement: () => ({style: style(), getContext: () => ({})})}};
  pageWin.parent = pageWin;
  const alone = startGamePage({win: pageWin, width: 224, height: 288, begin: () => ({}), draw() {},
    step: (state, keys) => { steps.push([[...keys.held], [...keys.pressed]]); return state; }});
  const keyEvent = (type, code, repeat) => ({type, code, repeat, preventDefault() {}});
  on.keydown(keyEvent('keydown', 'ArrowLeft', true));
  drawn(0); drawn(1000 / 60 + 1);
  equal(steps.at(-1), [['ArrowLeft'], []], 'a key held from before the go counts as held, not as a fresh press');
  on.keydown(keyEvent('keydown', 'Space', false));
  drawn(2000 / 60 + 2);
  equal(steps.at(-1), [['ArrowLeft', 'Space'], ['Space']], 'a fresh press is both');
  on.keyup(keyEvent('keyup', 'ArrowLeft', false));
  on.blur();
  drawn(3000 / 60 + 3);
  equal(steps.at(-1), [[], []], 'and a key let go, or the window lost, lets go');
  // PLAY-TEST-OWED: alone in a tab the high score read 0 on a fresh go after goes of 1200 and 900. A finished go
  // raises it, so the next go shows the best one played in the tab, a second player's score included.
  const highs = [alone.address.high];
  alone.link.over(1200); alone.link.over(5000); highs.push(alone.address.high);
  check(alone.link.again(), 'alone in a tab a page plays another go');
  alone.link.over(900); highs.push(alone.address.high);
  alone.link.again(); alone.link.over(300, 1500.7); highs.push(alone.address.high);
  equal(highs, [0, 1200, 1200, 1500], 'alone in a tab the high score is the best go played there');
}

// 15. ARCADE-CABINET-MENDS through the game itself, with memory-only saves: the pause menu's quit and a save point give
// an unplayed go's scrap back; the cabinet's talk tells the outing when its go starts; during a go the window and the
// pad are the cabinet's alone.
{
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)),
    removeItem: key => memory.delete(key)};
  globalThis.cancelAnimationFrame ??= () => {};
  const roaming = names => {
    memory.clear();
    const app = new App();
    app.audio.unlock = () => {};
    app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true, scrap: 50},
      story: {...app.profile.story, version: 1, open: newWorld({seed: 37, night: 4}).open}};
    assert(app._saveProfile());
    app.duel.featureFlags = {enabled: id => ['hidden-road', 'crew-gear', 'warlord-cards', 'story-choices', ...names].includes(id)};
    assert(app.visitWasteland());
    app.advance(8);
    assert(app.startOpenRoam());
    app.advance(4);
    return app;
  };
  const stored = () => activePlayer(loadPlayers()).profile;
  const pay = job => {
    job.open.world = applyEffects(job.open.world, payChoice(1, GAME.price)).world;
    job.open.parts.arcade = {on: true, showing: {game: GAME.id, go: 1, id: 'arcade/go/1', paid: GAME.price}};
  };
  const ids = profile => savedOpenRecord(profile).journal.map(row => row.choiceId).filter(id => id.startsWith('arcade/'));

  // The pause menu's "Home to the yard", save points off: the outing is kept, the unplayed go's scrap with it.
  const quit = roaming([]);
  pay(quit.duel.state.arena.worldJob);
  check(quit.duel.state.arena.worldJob.open.world.scrap === 40, 'the go is paid for');
  assert(quit.leaveWorldJob());
  check(quit.duel.state.arena.result.settlementSaved === true, 'the quit saves the outing');
  quit.returnToYard();
  equal([stored().wasteland.scrap, ids(stored())], [50, ['arcade/go/1', 'arcade/refund/1']],
    'quit from the pause menu with the start screen up, the go\'s scrap comes back');
  const played = roaming([]);
  pay(played.duel.state.arena.worldJob);
  played.duel.state.arena.worldJob.arcadeBegun = 1;
  assert(played.leaveWorldJob());
  played.returnToYard();
  equal([stored().wasteland.scrap, ids(stored())], [40, ['arcade/go/1']], 'quit after the go began, it stays spent');

  // A save point while a go waits keeps the scrap; "Restart from last save" and a closed game come back to it.
  const saving = roaming(['save-points']), flags = saving.duel.featureFlags;
  const outing = saving.duel.state.arena.worldJob;
  pay(outing);
  check(saving._writeOpenSavePoint(saving.duel.state, outing, 'glasshouse', flags), 'a save point is written');
  equal([stored().wasteland.scrap, ids(stored()), outing.open.world.scrap], [50, ['arcade/go/1', 'arcade/refund/1'], 40],
    'it keeps the unplayed go\'s scrap, and the outing itself carries on with the go paid for');
  outing.arcadeBegun = 1;
  outing.open.parts.arcade = {on: true, showing: null, played: 1};
  check(saving._writeOpenSavePoint(saving.duel.state, outing, 'glasshouse', flags), 'a later save point is written');
  equal([stored().wasteland.scrap, ids(stored())], [40, ['arcade/go/1']], 'once the go is played, the next save keeps it spent');
  const again = roaming(['save-points']);
  pay(again.duel.state.arena.worldJob);
  assert(again._writeOpenSavePoint(again.duel.state, again.duel.state.arena.worldJob, 'glasshouse', again.duel.featureFlags));
  assert(again.restartOpenRoamFromSave());
  check(again.duel.state.arena.worldJob.open.world.scrap === 50 && !again.duel.state.arena.worldJob.arcadeBegun,
    'restarted from that save, the scrap is there to spend');

  // The cabinet's talk tells the outing the go has started; nothing else about the talk changes.
  const scene = cabinetScene({seed: 5}, 3, GAME, 'KYL'), screen = talkScreen(scene, startTalk(scene));
  const talking = (paused = false) => ({status: 'racing', paused, arena: {worldJob: {talkAction: {type: 'select', index: 0},
    job: {steps: [{kind: 'talk', scene}], stepIndex: 0, stepState: {screen}}}}});
  const said = state => [Duel.prototype.talkInput.call({state}, {type: 'cabinetBegun'}, screen), state.arena.worldJob.arcadeBegun,
    state.arena.worldJob.talkAction];
  equal(said(talking()), [true, 3, {type: 'select', index: 0}], 'the go started is heard, even with a choice waiting');
  equal(said(talking(true)).slice(0, 2), [false, undefined], 'not while the whole game is paused');
  const other = talking();
  equal([Duel.prototype.talkInput.call({state: other}, {type: 'cabinetBegun'}, {...screen}), other.arena.worldJob.arcadeBegun],
    [false, undefined], 'nor from a page that is not the talk\'s');
  check(!beginCabinetGo(other.arena.worldJob, {cabinet: {go: 'one'}}) && !beginCabinetGo(null, screen), 'and only with a go\'s number');
  check(cabinetGoUp(talking()) && !cabinetGoUp(talking(true)) && !cabinetGoUp({...talking(), status: 'menu'}) &&
    !cabinetGoUp({status: 'racing', arena: {worldJob: {job: {steps: [{kind: 'talk', scene: {id: 'odessa/forge'}}], stepIndex: 0}}}}),
  'a cabinet\'s go is up only while its talk is the step and the game is not paused');

  // The pad during a go: every button and both sticks pressed reach nothing but the pause.
  const buttons = Array.from({length: 17}, () => ({pressed: false, value: 0}));
  const pad = {id: 'Test pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons, timestamp: 1};
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {getGamepads: () => [pad]}});
  const hold = down => {
    for (const button of buttons) Object.assign(button, {pressed: down, value: down ? 1 : 0});
    pad.axes = down ? [1, -1, 1, -1] : [0, 0, 0, 0];
  };
  const padApp = roaming([]);
  const actions = [];
  padApp._inputAction = action => actions.push(action);
  const goState = Object.assign(padApp.duel.state, {status: 'racing', paused: false, onFoot: true});
  const realArena = goState.arena;
  goState.arena = {...realArena, worldJob: {...realArena.worldJob, job: {steps: [{kind: 'talk', scene}], stepIndex: 0,
    stepState: {screen}}}};
  check(cabinetGoUp(goState), 'the go is up');
  hold(false); padApp._readGamepad(1 / 60);
  hold(true);
  equal(padApp._readGamepad(1 / 60), {throttle: 0, brake: 0, steer: 0, boost: false, interact: false},
    'during a go the pad walks and drives nothing');
  equal(actions, ['pause'], 'and starts nothing but the pause');
  // With controls-setup on (Preview), through the setup's readers.
  actions.length = 0;
  hold(false);
  padApp.duel.featureFlags = {enabled: id => ['story-choices', 'controls-setup'].includes(id)};
  padApp.controllerSetup = {open: false, bindingsFor: () => ({}), isConfigured: () => true, update() {}};
  // No menu holds the pad (the talk's plate is hidden under the cabinet), so only the guard stands between it and
  // the walking controls.
  const frames = [], helps = [];
  padApp.menuNavigation = {active: false, sync() {}, handleControllerFrame: frame => frames.push(frame)};
  padApp.toggleHelp = device => helps.push(device);
  padApp._menuInputCaptured = false;
  padApp._controllerFrame = [pad];
  padApp._readGamepad(1 / 60);
  hold(true);
  padApp._controllerFrame = [{...pad, buttons: buttons.map(button => ({...button})), axes: [...pad.axes]}];
  const setupInput = padApp._readGamepad(1 / 60);
  check(Object.values(setupInput).every(value => !value) && !helps.length && actions.every(action => action === 'pause'),
    'with the controls setup on, the pad walks, opens and starts nothing either but the pause');
  // A menu that is up under the cabinet (the talk's own) is not handed the pad's menu buttons.
  hold(false);
  padApp.menuNavigation.active = true;
  padApp._readMenuNavigation([pad], 0);
  hold(true);
  padApp._readMenuNavigation([{...pad, buttons: buttons.map(button => ({...button})), axes: [...pad.axes]}], 16);
  check(!frames.length && actions.every(action => action === 'pause'), 'and its menu buttons reach nothing under the cabinet');
  goState.arena = realArena;

  // The wiring between them: the talk view carries the go started to the outing, and the world's drawing rests while
  // the cabinet fills the window (the look scene counts the world's frames during a go).
  const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  check(/begun: \(\) => current\?\.cabinet \? send\(\{type: 'cabinetBegun'\}, current\)/.test(source('src/story/talk-view.js')),
    'the talk view tells the outing when the go has started');
  check(/const cabinetGo = talkView\?\.cabinetOpen \? cabinetGoUp\(app\.duel\.state\) : null;/.test(source('src/render3d.js')) &&
    /get cabinetOpen\(\) \{ return !!cabinet\?\.isOpen; \}/.test(source('src/story/talk-view.js')),
  'the world rests behind the cabinet while its launcher is on the screen');
}

// 16. PAD-ARCADE-AND-PAUSE: a pad plays a go, read through the arcade's controls in the controls layer and passed to
// the game as the keys it answers; and the pad's pause reaches the game during a talk, through the app's own step.
{
  // The arcade's controls are named after the keys the cabinet passes on, and the controls layer names the same keys.
  equal(ARCADE_CONTROLS, Object.keys(PAD_KEYS), 'the arcade\'s controls are the ones the cabinet turns into keys');
  check(ARCADE_CONTROLS.every(name => INPUT_CONTEXTS.arcade.actions[name].keyboard[0] === PAD_KEYS[name]),
    'and each stands for the key the controls layer gives it');
  const named = readFileSync(new URL('../docs/ARCADE.md', import.meta.url), 'utf8');
  check(['arrow keys', 'Space', '`F`', 'Escape'].every(word => named.includes(word)), 'docs/ARCADE.md names those keys');

  // A standard pad, with the controls setup off: the left stick or the direction pad, A, X and B.
  const buttons = Array.from({length: 17}, () => ({pressed: false, value: 0}));
  const pad = {id: 'Test pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons, timestamp: 1};
  const push = (index, down) => Object.assign(buttons[index], {pressed: down, value: down ? 1 : 0});
  const held = (pads, options) => Object.entries(arcadeControls(pads, options)).filter(([, on]) => on).map(([name]) => name);
  equal(held([pad]), [], 'a pad at rest holds nothing');
  pad.axes = [-.8, -.7, 0, 0];
  equal(held([pad]), ['up', 'left'], 'its left stick pushed up and left is up and left');
  pad.axes = [.3, .3, 0, 0];
  equal(held([pad]), [], 'and barely pushed, nothing');
  pad.axes = [0, 0, 0, 0];
  for (const [index, name] of [[12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'], [0, 'fire'], [2, 'use'], [1, 'back']]) {
    push(index, true);
    equal(held([pad]), [name], 'button ' + index + ' is ' + name);
    equal(held([pad], {controlsSetup: true, bindingsFor: () => ({})}), [name], 'and the same with the controls setup on');
    push(index, false);
  }
  for (const index of [3, 4, 5, 6, 7, 8, 9, 10, 11]) push(index, true);
  pad.axes = [0, 0, 1, 1];
  equal(held([pad]), [], 'no other button or stick plays');
  for (const index of [3, 4, 5, 6, 7, 8, 9, 10, 11]) push(index, false);
  pad.axes = [0, 0, 0, 0];

  // A taught joystick and a set-up wheel, with the controls setup on (pretend devices, as the controls suites use).
  const devices = createPretendPads();
  devices.connect('wheel');
  devices.connect('joystick');
  const button = index => ({kind: 'button', index});
  const stick = (index, positive = 1) => ({kind: 'axis', index, center: 0, positive, negative: -positive});
  const joystick = {'machine.swing': stick(0), 'machine.boom': stick(1, -1), 'foot.fire': button(0), 'foot.aim': button(1),
    'menu.menu-confirm': button(0), 'menu.menu-back': button(1), 'menu.menu-up': button(16)};
  const wheel = {'menu.menu-up': button(13), 'menu.menu-right': button(14), 'menu.menu-down': button(15),
    'menu.menu-left': button(16), 'menu.menu-confirm': button(0), 'menu.menu-back': button(1), 'foot.use': button(6)};
  const setUp = {controlsSetup: true, bindingsFor: id => id.includes('Wheel') ? wheel : joystick};
  const played = () => held(connectedControllers(devices), setUp);
  equal(played(), [], 'a wheel and a joystick at rest hold nothing, the wheel\'s pedals included');
  equal(held(connectedControllers(devices)), [], 'and with the setup off neither is read, since neither is a standard pad');
  check(layoutJob('joystick', 'arcade.up')?.step.id === 'machine.boom' && layoutJob('joystick', 'arcade.left')?.step.id === 'machine.swing' &&
    layoutJob('joystick', 'arcade.fire')?.step.id === 'foot.fire' && layoutJob('joystick', 'arcade.use')?.step.id === 'foot.aim',
  'the joystick\'s stick, trigger and thumb button have jobs at the arcade');
  for (const [move, value, name] of [[1, -.9, 'up'], [1, .9, 'down'], [0, -.9, 'left'], [0, .9, 'right']]) {
    devices.axis('joystick', move, value);
    equal(played(), [name], 'the joystick\'s stick pushed ' + name + ' is ' + name);
    devices.axis('joystick', move, 0);
  }
  devices.button('joystick', 0, true);
  equal(played(), ['fire'], 'its trigger fires');
  devices.button('joystick', 0, false);
  devices.button('joystick', 1, true);
  equal(played(), ['use', 'back'], 'its thumb button is use, and back where back is taken');
  devices.button('joystick', 1, false);
  for (const [direction, name] of [['up', 'up'], ['right', 'right'], ['down', 'down'], ['left', 'left']]) {
    devices.hat('wheel', direction, true);
    equal(played(), [name], 'the wheel\'s direction pad ' + direction + ' is ' + name);
    devices.hat('wheel', direction, false);
  }
  devices.button('wheel', 0, true);
  devices.button('wheel', 6, true);
  equal(played(), ['fire', 'use'], 'the wheel\'s confirm button fires, and its use button is use');
  devices.button('wheel', 0, false);
  devices.button('wheel', 6, false);
  devices.button('wheel', 1, true);
  equal(played(), [], 'a set-up wheel\'s Back button is not back at the cabinet: it pauses the whole game, as everywhere');
  devices.button('wheel', 1, false);
  const view = readFileSync(new URL('../src/input-setup-view.js', import.meta.url), 'utf8');
  check(/\['Arcade cabinet', 'arcade', \{/.test(view) && ARCADE_CONTROLS.every(name => new RegExp('\\b' + name + ": '").test(
    view.slice(view.indexOf("['Arcade cabinet'")))), 'the setup lists each arcade control by name, so each can be set by hand');

  // The keys each phase takes from the pad.
  const all = Object.fromEntries(ARCADE_CONTROLS.map(name => [name, true]));
  equal([...padKeys(all, 'start')].sort(), ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'Escape', 'Space'],
    'on the start screen: the directions, fire and back, and not F, a letter of the initials');
  equal([...padKeys(all, 'play')].sort(), ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyF', 'Space'],
    'during play: the directions, fire and use, and not Escape, so a stray press never ends a paid go');
  equal(PAD_PHASES.loading, PAD_PHASES.play, 'the same while the game opens');
  equal([...padKeys(all, 'board')].sort(), ['Escape', 'Space'], 'on the board: fire and back, and not use');
  equal([...padKeys(all, 'broken')], ['Escape'], 'on a broken cabinet: back');
  equal([...padKeys(all, 'done')], [], 'and nothing once the go is done');
  equal([...padKeys(null, 'play')], [], 'with no pad, nothing');

  // The launcher on a stand-in page, played with the pad alone.
  const origin = 'http://127.0.0.1:5175';
  let now = 0, nextFrame = 1;
  const frames = new Map(), listeners = {}, posted = [], dispatched = [];
  const gameWin = {postMessage: message => posted.push(message), dispatchEvent: event => dispatched.push(event),
    KeyboardEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }};
  const win = {location: {origin}, performance: {now: () => now},
    addEventListener: (type, fn) => { listeners[type] = fn; }, removeEventListener: type => { delete listeners[type]; },
    requestAnimationFrame: fn => { frames.set(nextFrame, fn); return nextFrame++; }, cancelAnimationFrame: id => frames.delete(id)};
  const node = tag => {
    const made = {tag, style: {}, dataset: {}, children: [], hidden: false, isConnected: false, parent: null,
      append(...kids) { for (const kid of kids) Object.assign(kid, {isConnected: true, parent: made}) && made.children.push(kid); },
      setAttribute() {}, remove() { made.isConnected = false; if (made.parent) made.parent.children = made.parent.children.filter(kid => kid !== made); },
      getContext: () => ({fillRect() {}, set fillStyle(colour) {}})};
    if (tag === 'iframe') made.contentWindow = gameWin;
    return made;
  };
  const doc = {createElement: node, defaultView: win, hidden: false};
  const overlay = {dataset: {paused: 'false', muted: 'false'}};
  const stage = Object.assign(node('div'), {ownerDocument: doc, querySelector: () => overlay});
  const tick = (count = 1) => { for (let i = 0; i < count; i++) { now += 1000 / 60; const due = [...frames.values()]; frames.clear(); for (const fn of due) fn(now); } };
  const hands = Object.fromEntries(ARCADE_CONTROLS.map(name => [name, false]));
  let asked = 0;
  const done = [];
  const launcher = mountCabinetScreen(stage, {storage: null, done: index => { done.push(index); return true; },
    padControls: () => { asked++; return {...hands}; }});
  const hold = (name, down = true) => { hands[name] = down; tick(); };
  const tap = name => { hold(name); hold(name, false); };
  const say = data => listeners.message({source: gameWin, origin, data});
  const sent = () => dispatched.splice(0).map(event => event.type + ' ' + event.code);
  const press = (code, type = 'keydown', extra = {}) => ({type, code, key: code, repeat: false, ctrlKey: false, metaKey: false,
    altKey: false, preventDefault() {}, stopImmediatePropagation() {}, ...extra});

  launcher.start({game: GAME.id, go: 1, seed: 7, price: 10, initials: 'KYL'});
  tick();
  check(asked > 0, 'the launcher asks what the pad holds each frame');
  hold('up');
  tick(20);
  hold('up', false);
  tap('right');
  tap('down');
  tap('use');
  tick();
  check(launcher.phase === 'start', 'up, right, down and use leave the start screen up');
  tap('fire');
  check(launcher.phase === 'loading' && launcher.frame?.src.includes('initials=LXL'),
    'up stepped K to L once however long it was held, right moved on, down stepped Y back to X, use typed nothing, and fire started');
  say({arcade: 'ready'});
  tick();
  sent();
  hold('left');
  tick(10);
  equal(sent(), ['keydown ArrowLeft'], 'during play the stick held left is the left arrow pressed once');
  hold('fire');
  hold('use');
  equal(sent(), ['keydown Space', 'keydown KeyF'], 'fire and use are Space and F');
  hold('fire', false);
  equal(sent(), ['keyup Space'], 'fire let go is Space let go');
  tap('back');
  check(launcher.phase === 'play' && !sent().length && !done.length, 'back during play reaches nothing and the go goes on');
  // The pause: the game is put out of sight with the pad's keys let go, and a control still held is pressed again.
  overlay.dataset.paused = 'true';
  launcher.hide();
  equal(sent().sort(), ['keyup ArrowLeft', 'keyup KeyF'], 'paused, everything the pad held is let go in the game');
  overlay.dataset.paused = 'false';
  hands.use = false;
  launcher.show();
  tick();
  equal(sent(), ['keydown ArrowLeft'], 'back from the pause, the stick still held left is pressed again');
  hold('left', false);
  sent();
  // The board: use does not close it, so a use button held as the talk closes cannot pay for a new go; fire does.
  hold('fire');
  say({arcade: 'over', score: 40});
  check(launcher.phase === 'board', 'the go over, the board shows');
  tick(70);
  hold('fire', false);
  tap('use');
  tick();
  check(launcher.phase === 'board' && !done.length, 'use leaves the board up');
  tap('fire');
  tick();
  equal(done, [PLAYED], 'fire returns to Tin Town, with the go played');
  launcher.hide();
  tick();
  check(!launcher.key(press('Space', 'keydown', {repeat: true})) && !launcher.key(press('KeyF', 'keydown', {repeat: true})),
    'the pad\'s keys are never kept from the land as the keyboard\'s held keys are');
  // Back on the start screen leaves before the go starts, so its scrap comes back; on the board it returns too.
  done.length = 0;
  launcher.start({game: GAME.id, go: 2, seed: 7, price: 10, initials: 'KYL'});
  tick();
  tap('back');
  tick();
  equal(done, [LEFT], 'back on the start screen leaves, and the go\'s scrap comes back');
  launcher.hide();
  tick();
  done.length = 0;
  launcher.start({game: GAME.id, go: 3, seed: 7, price: 10, initials: 'KYL'});
  tick();
  tap('fire');
  say({arcade: 'ready'});
  hold('right');
  sent();
  say({arcade: 'over', score: 10});
  tick(70);
  tap('back');
  tick();
  equal(done, [PLAYED], 'back on the board returns to Tin Town');
  hold('right', false);
  launcher.hide();
  tick();
  // A go put away with a control held lets it go in the game.
  launcher.start({game: GAME.id, go: 4, seed: 7, price: 10, initials: 'KYL'});
  tick();
  tap('fire');
  sent();
  say({arcade: 'ready'});
  hold('up');
  equal(sent(), ['keydown ArrowUp'], 'a press in the very frame the go starts counts');
  launcher.stop();
  equal(sent(), ['keyup ArrowUp'], 'a go put away lets go what the pad held');
  hold('up', false);

  // The review's findings. A or B pressed on the pause card, and still down as the start screen comes back, neither
  // starts the go nor leaves it; let go and pressed again, they do.
  done.length = 0;
  launcher.start({game: GAME.id, go: 5, seed: 7, price: 10, initials: 'KYL'});
  tick();
  overlay.dataset.paused = 'true';
  launcher.hide();
  hands.back = hands.fire = true;
  overlay.dataset.paused = 'false';
  launcher.show();
  tick(5);
  check(launcher.phase === 'start' && !done.length, 'A and B held from the pause card neither start nor leave the go');
  hold('back', false);
  hold('fire', false);
  tap('fire');
  check(launcher.phase === 'loading', 'let go and pressed again, A starts it');
  // A button already down when the phase changes waits to be let go: X held from the start screen never reaches the
  // game, and B held as the go ends never skips the board.
  launcher.stop();
  launcher.start({game: GAME.id, go: 6, seed: 7, price: 10, initials: 'KYL'});
  tick();
  hold('use');
  tap('fire');
  say({arcade: 'ready'});
  tick(3);
  check(!sent().includes('keydown KeyF'), 'X held from the start screen into the go is not F in the game');
  hold('use', false);
  hold('use');
  equal(sent(), ['keydown KeyF'], 'let go and pressed again, it is');
  hold('use', false);
  hold('back');
  say({arcade: 'over', score: 30});
  tick(70);
  check(launcher.phase === 'board' && !done.length, 'B held as the go ends leaves the board up');
  hold('back', false);
  tap('back');
  tick();
  equal(done, [PLAYED], 'let go and pressed again, B returns to Tin Town');
  launcher.hide();
  tick();
  // The keyboard and the pad holding the same arrow: the game lets go only when both have.
  launcher.start({game: GAME.id, go: 7, seed: 7, price: 10, initials: 'KYL'});
  tick();
  tap('fire');
  say({arcade: 'ready'});
  tick();
  sent();
  launcher.key(press('ArrowLeft'));
  hold('left');
  hold('left', false);
  check(!sent().includes('keyup ArrowLeft'), 'the pad letting go of an arrow the keyboard holds does not let it go in the game');
  launcher.key(press('ArrowLeft', 'keyup'));
  check(sent().includes('keyup ArrowLeft'), 'the keyboard letting go then does');
  hold('right');
  launcher.key(press('ArrowRight'));
  launcher.key(press('ArrowRight', 'keyup'));
  check(!sent().includes('keyup ArrowRight'), 'nor does the keyboard letting go of an arrow the pad holds');
  hold('right', false);
  check(sent().includes('keyup ArrowRight'), 'until the pad lets go too');
  // Raider Run gives the joystick its own car, retaining physical-button waits across the launcher.
  launcher.stop();
  launcher.start({game: 'raider-run', go: 8, seed: 7, price: 10, initials: 'KYL'});
  tick(); hold('use'); hold('fire'); tick();
  say({arcade: 'ready'}); tick(3);
  check(!sent().some(line => line.includes('Gamepad')), 'held launcher buttons never become second-player presses');
  hold('use', false); hold('fire', false); sent();
  launcher.key(press('ArrowLeft')); hold('left');
  equal(sent(), ['keydown ArrowLeft', 'keydown GamepadLeft'], 'keyboard and joystick have distinct forwarded controls');
  hold('left', false);
  equal(sent(), ['keyup GamepadLeft'], 'joystick release is delivered even while keyboard holds the same direction');
  hold('left'); sent(); launcher.key(press('ArrowLeft', 'keyup'));
  equal(sent(), ['keyup ArrowLeft'], 'keyboard release is delivered while joystick holds the same direction');
  hold('fire');
  check(sent().includes('keydown GamepadFire'), 'joystick fire reaches player two');
  launcher.hide();
  const released = sent();
  check(released.includes('keyup GamepadLeft') && released.includes('keyup GamepadFire'), 'pause releases both joystick controls in the frame');
  launcher.show(); tick(); sent();
  hold('left', false); hold('fire', false); sent();
  launcher.dispose();

  // Through the game itself, with memory-only saves: the app reads the arcade's controls only during a go, and the
  // pad's pause reaches the game during a talk through the app's own step.
  const memory = new Map();
  globalThis.localStorage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value)),
    removeItem: key => memory.delete(key)};
  Object.defineProperty(globalThis, 'navigator', {configurable: true, value: {getGamepads: () => [pad]}});
  const app = new App();
  app.audio.unlock = () => {};
  app.profile = {...app.profile, wasteland: {...app.profile.wasteland, discoveredGate: true, scrap: 50},
    story: {...app.profile.story, version: 1, open: newWorld({seed: 37, night: 4}).open}};
  assert(app._saveProfile());
  app.duel.featureFlags = {enabled: id => ['hidden-road', 'crew-gear', 'warlord-cards', 'story-choices'].includes(id)};
  assert(app.visitWasteland());
  app.advance(8);
  assert(app.startOpenRoam());
  app.advance(4);
  const state = app.duel.state, job = state.arena.worldJob.job;
  check(app.arcadePad() === null, 'out in the land, no go is up and the app reads no arcade controls');
  const scene = cabinetScene({seed: 5}, 3, GAME, 'KYL'), screen = talkScreen(scene, startTalk(scene));
  const talkStep = (talk = {kind: 'talk', scene}) => { state.arena.worldJob.job = {...job, steps: [talk], stepIndex: 0, stepState: {screen}}; };
  // The world's own step is held still: the talk is the subject here, and only the app reads the pad.
  app.duel.step = () => {};
  const actions = [];
  const realAction = app._inputAction.bind(app);
  app._inputAction = action => { actions.push(action); realAction(action); };
  const frame = () => app.advance(1 / 60);
  talkStep();
  check(activeTalkStep(state) && cabinetGoUp(state), 'a cabinet\'s go is up');
  push(0, true);
  equal(app.arcadePad().fire, true, 'during a go the app reads the arcade\'s controls');
  push(0, false);
  frame();
  push(9, true);
  frame();
  check(state.paused, 'with the controls setup off, the pad\'s Start pauses the game during a go');
  check(app.arcadePad() === null, 'and while paused the app reads no arcade controls');
  frame(); frame();
  check(state.paused, 'held, it pauses once');
  push(9, false);
  frame();
  push(9, true);
  frame();
  push(9, false);
  frame();
  check(!state.paused, 'pressed again, the game carries on');
  // An ordinary talk: the pause, and nothing else.
  const other = {kind: 'talk', scene: {...scene, id: 'odessa/forge'}};
  talkStep(other);
  check(activeTalkStep(state) && !cabinetGoUp(state) && app.arcadePad() === null, 'an ordinary talk is up, and no go');
  actions.length = 0;
  for (const index of [0, 1, 2, 3, 4, 5, 8, 12, 13, 14, 15]) push(index, true);
  frame();
  equal(actions, [], 'during a talk the pad\'s other buttons reach nothing');
  push(9, true);
  frame();
  check(state.paused && actions.join() === 'pause', 'and its Start pauses the game, as Escape does');
  push(9, false);
  frame();
  push(9, true);
  frame();
  push(9, false);
  frame();
  check(!state.paused, 'and carries on again');
  // The talk ends with the pad's buttons still held: no fresh press reaches the player after it.
  state.arena.worldJob.job = job;
  actions.length = 0;
  frame();
  check(!activeTalkStep(state) && !actions.length, 'a button held through the talk is no fresh press after it');
  check(app._readGamepad(1 / 60).jump === false, 'nor is A held through it a held jump after it');
  for (const index of [0, 1, 2, 3, 4, 5, 8, 12, 13, 14, 15]) push(index, false);
  frame();
  push(3, true);
  frame();
  const own = INPUT_CONTEXTS[app.activeInputContext()].gamepad.find(([index]) => index === 3)?.[1];
  check(own && actions.join() === own, 'pressed again after the talk, a button does its own job once more (' + own + ')');
  push(3, false);
  frame();
  push(0, true);
  check(app._readGamepad(1 / 60).jump === true, 'and A, let go and pressed again, jumps');
  push(0, false);
  frame();
  // With the controls setup on (Preview): during a go, where no menu holds the pad, Start pauses and carries on, and
  // the app reads the arcade's controls through the setup.
  app.duel.featureFlags = {enabled: id => ['story-choices', 'controls-setup'].includes(id)};
  app.controllerSetup = {open: false, bindingsFor: () => ({}), isConfigured: () => true, update() {}};
  app.menuNavigation = {active: false, sync() {}, handleControllerFrame() {}};
  app._menuInputCaptured = false;
  talkStep();
  frame();
  push(2, true);
  equal(app.arcadePad().use, true, 'with the setup on, the app reads the arcade\'s controls through it');
  app.controllerSetup.open = true;
  check(app.arcadePad() === null, 'and none while the setup holds the pad');
  app.controllerSetup.open = false;
  push(2, false);
  actions.length = 0;
  push(9, true);
  frame();
  check(state.paused, 'with the setup on, Start pauses the game during a go');
  push(9, false);
  frame();
  app.menuNavigation.active = true;
  push(9, true);
  frame();
  check(state.paused, 'on the pause card, Start held waits for its release');
  push(9, false);
  frame();
  check(!state.paused && actions.join() === 'pause,pause', 'and let go, the game carries on');
  // An ordinary talk with the setup on is a menu for the pad, and its Back button pauses as before; Start does not.
  talkStep(other);
  frame();
  push(9, true);
  frame();
  push(9, false);
  frame();
  check(!state.paused, 'with the setup on, an ordinary talk\'s menu keeps the pad as before');
  // A held as the talk ends is no jump after it with the setup on either, until it is let go.
  push(0, true);
  frame();
  state.arena.worldJob.job = job;
  app.menuNavigation.active = false;
  frame();
  check(app.activeInputContext() === 'foot' && app._readGamepad(1 / 60).jump === false,
    'with the setup on, A held through the talk is no held jump after it');
  push(0, false);
  frame();
  push(0, true);
  check(app._readGamepad(1 / 60).jump === true, 'let go and pressed again, it jumps');
  push(0, false);
  frame();

  // The wiring: the view hands the app's reading to the talk view, which hands it to the cabinet.
  const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  check(/\(\) => app\.arcadePad\?\.\(\) \?\? null\);/.test(source('src/render3d.js')) &&
    /export function mountTalkView\(stage, send, controlOptions = \(\) => \(\{\}\), padControls = \(\) => null\)/.test(source('src/story/talk-view.js')) &&
    /\n\s+padControls\}\);/.test(source('src/story/talk-view.js')), 'the pad reaches the cabinet from the app, through the talk view');
}

// 17. ARCADE-JUNK-GIANT: a monster that is out may continue for the price again (the land takes the scrap, never gives it
// back, and never takes it twice for one ask), and a game for two puts both players' rows on its board.
{
  const JG = arcadeGame('junk-giant');
  check(JG && JG.price === 15 && JG.reach === 'preview', 'Junk Giant is on the registry at fifteen scrap, waiting for Claude\'s play');
  // The rule: a continue has its own id and one price.
  equal(continueChoice(3, 2, 15), {id: 'arcade/continue/3/2', effects: [{type: 'scrap', by: -15}]}, 'a continue is the price again, under its own id');
  for (const [go, count, price] of [[0, 1, 15], [3, 0, 15], [3, MOST_CONTINUES + 1, 15], [3, 1, 0]])
    assert.throws(() => continueChoice(go, count, price), TypeError), checks++;
  // Two rows on one board, the first player's first: a tie leaves the second below; the second may push the first off.
  const fresh = startingBoard(JG);
  equal(fresh.rows.map(row => row.score), [20000, 15000, 12000, 9000, 7000, 5000, 2000, 750], 'Junk Giant\'s starting board');
  const rows = (first, second) => {
    const one = withScore(fresh, {initials: 'AAA', score: first});
    return withSecond(one, {initials: 'BBB', score: second}, placeFor(fresh, first));
  };
  equal(rows(13000, 14000).places, [3, 2], 'the second player\'s higher score takes the place above the first');
  equal(rows(10000, 10000).places, [3, 4], 'a tie stays below');
  equal(rows(800, 900).places, [-1, 7], 'a second row can push the first off the board');
  equal(rows(10, 20).places, [-1, -1], 'scores that earn nothing are put nowhere');
  check(readableBoard(rows(13000, 14000).board, JG) && fresh.rows[0].score === 20000, 'the board stays readable, and the old one is not changed');

  // Through the game's own talk: the price is taken by the land's scrap effect, once for each ask, once the go has begun.
  const scene = cabinetScene({seed: 5}, 3, JG, 'KYL'), screen = talkScreen(scene, startTalk(scene));
  const talk = scrap => ({status: 'racing', paused: false, arena: {worldJob: {talkAction: null,
    open: {world: {...sampleWorld('first-night'), scrap}}, job: {steps: [{kind: 'talk', scene}], stepIndex: 0, stepState: {screen}}}}});
  const ask = (state, player = 0, on = screen) => Duel.prototype.talkInput.call({state}, {type: 'cabinetContinue', player}, on);
  const state = talk(40), job = state.arena.worldJob, rowsOf = () => job.open.world.open.journal.map(row => row.choiceId);
  check(!ask(state) && job.open.world.scrap === 40, 'a go whose game has not begun cannot continue, and nothing is taken');
  job.arcadeBegun = 3;
  check(ask(state) && job.open.world.scrap === 25 && ask(state, 1) && job.open.world.scrap === 10, 'each ask takes the price once');
  equal(rowsOf(), ['arcade/continue/3/1', 'arcade/continue/3/2'], 'under ids that count them');
  check(!ask(state) && job.open.world.scrap === 10 && rowsOf().length === 2, 'with too little scrap nothing is taken and the answer is no');
  check(!ask(state, 2) && !ask(state, -1) && job.open.world.scrap === 10, 'only the two players may ask');
  check(!ask(state, 0, {...screen}) && job.open.world.scrap === 10, 'an old screen\'s ask is refused');
  state.paused = true;
  check(!ask(state) && job.open.world.scrap === 10, 'and not while the whole game is paused');
  const closed = talk(40);
  closed.arena.worldJob.arcadeBegun = 3;
  check(withUnplayedScrap({...sampleWorld('first-night'), scrap: 40}, {showing: {go: 3}}, 3).scrap === 40,
    'a go that has begun gives nothing back, whatever its continues');
  const rich = talk(15 * (MOST_CONTINUES + 5));
  rich.arena.worldJob.arcadeBegun = 3;
  let paid = 0;
  for (let i = 0; i < MOST_CONTINUES + 5; i++) if (ask(rich)) paid++;
  check(paid === MOST_CONTINUES && rich.arena.worldJob.open.world.scrap === 15 * 5, 'a go has at most ' + MOST_CONTINUES + ' continues, however many are asked');
  check(/continued: player => current\?\.cabinet \? send\(\{type: 'cabinetContinue', player\}, current\)/.test(readFileSync(new URL('../src/story/talk-view.js', import.meta.url), 'utf8')),
    'the talk view carries the cabinet\'s ask to the outing');

  // The launcher, on a stand-in page.
  const origin = 'http://127.0.0.1:5175';
  let now = 0, nextFrame = 1;
  const frames = new Map(), listeners = {}, posted = [];
  const gameWin = {postMessage: message => posted.push(message), dispatchEvent() {}, KeyboardEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }};
  const win = {location: {origin}, performance: {now: () => now},
    addEventListener: (type, fn) => { listeners[type] = fn; }, removeEventListener: type => { delete listeners[type]; },
    requestAnimationFrame: fn => { frames.set(nextFrame, fn); return nextFrame++; }, cancelAnimationFrame: id => frames.delete(id)};
  const node = tag => {
    const made = {tag, style: {}, dataset: {}, children: [], hidden: false, isConnected: false, parent: null,
      append(...kids) { for (const kid of kids) Object.assign(kid, {isConnected: true, parent: made}) && made.children.push(kid); },
      setAttribute() {}, remove() { made.isConnected = false; if (made.parent) made.parent.children = made.parent.children.filter(kid => kid !== made); },
      getContext: () => ({fillRect() {}, set fillStyle(colour) {}})};
    if (tag === 'iframe') made.contentWindow = gameWin;
    return made;
  };
  const doc = {createElement: node, defaultView: win, hidden: false};
  const overlay = {dataset: {paused: 'false', muted: 'false'}};
  const stage = Object.assign(node('div'), {ownerDocument: doc, querySelector: () => overlay});
  const tick = (count = 1) => { for (let i = 0; i < count; i++) { now += 1000 / 60; const due = [...frames.values()]; frames.clear(); for (const fn of due) fn(now); } };
  const press = (code, type = 'keydown') => ({type, code, key: code, repeat: false, ctrlKey: false, metaKey: false, altKey: false,
    preventDefault() {}, stopImmediatePropagation() {}});
  const memory = new Map(), storage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, String(value))};
  const done = [], asked = [];
  let answer = true;
  const launcher = mountCabinetScreen(stage, {storage, done: index => { done.push(index); return true; }, begun: () => true,
    continued: player => { asked.push(player); return answer; }});
  const say = data => listeners.message({source: gameWin, origin, data});
  const play = initials => {
    launcher.start({game: JG.id, go: 1, seed: 7, price: JG.price, initials});
    launcher.key(press('Space'));
    return launcher.phase;
  };
  check(play('ABC') === 'loading', 'Space opens Junk Giant in its frame');
  posted.length = 0;
  say({arcade: 'continue', player: 0});
  check(!asked.length && posted.some(m => m.arcade === 'continued' && m.ok === false), 'a game still opening is told no, and the land is not asked');
  say({arcade: 'ready'});
  posted.length = 0;
  say({arcade: 'continue', player: 1});
  equal([asked, posted.filter(m => m.arcade === 'continued')], [[1], [{arcade: 'continued', player: 1, ok: true}]],
    'a continue asked in play is put to the land, and the game is told that it was paid');
  answer = false;
  posted.length = 0;
  say({arcade: 'continue', player: 0});
  equal(posted.filter(m => m.arcade === 'continued'), [{arcade: 'continued', player: 0, ok: false}], 'a continue the land refuses is told no');
  answer = true;
  asked.length = 0;
  for (let i = 0; i < MOST_CONTINUES + 3; i++) say({arcade: 'continue', player: 0});
  check(asked.length === MOST_CONTINUES - 1, 'and the launcher puts at most ' + MOST_CONTINUES + ' paid continues to the land in one go');
  posted.length = 0;
  say({arcade: 'continue', player: 0});
  equal(posted.filter(m => m.arcade === 'continued'), [{arcade: 'continued', player: 0, ok: false}], 'past that, the answer is no');

  // Two scores: the first player's row goes on at once, and the second is asked for their initials.
  say({arcade: 'score', score: 20500, second: 9500});
  say({arcade: 'over', score: 20500, second: 9500});
  tick();
  check(launcher.phase === 'second' && readBoard(storage, JG).rows[0].initials === 'ABC', 'the first row is on the board, and the second player is asked for theirs');
  for (const code of ['KeyK', 'KeyY', 'KeyL']) launcher.key(press(code));
  launcher.key(press('Enter'));
  tick();
  check(launcher.phase === 'second', 'fire pressed in the second after the go ended does not skip their initials');
  tick(70);
  launcher.key(press('Enter'));
  tick();
  const kept = readBoard(storage, JG).rows;
  check(launcher.phase === 'board' && kept[0].initials === 'ABC' && kept[4].initials === 'KYL' && kept[4].score === 9500,
    'their row goes in under what they typed');
  launcher.key(press('Escape'));
  tick();
  equal(done, [PLAYED], 'and the go was played');
  launcher.hide(); tick();
  // A second score that earns nothing is never asked about.
  check(play('ABC') === 'loading', 'another go');
  say({arcade: 'ready'});
  say({arcade: 'over', score: 100, second: 50});
  check(launcher.phase === 'board', 'a second score that earns no place goes straight to the board');
  launcher.key(press('Escape')); tick(); launcher.hide(); tick();
  // Escape on the second player's screen keeps their row as it stands.
  check(play('ABC') === 'loading', 'one more go');
  say({arcade: 'ready'});
  say({arcade: 'over', score: 100, second: 9900});
  check(launcher.phase === 'second', 'a second score that earns a place is asked about');
  launcher.key(press('Escape'));
  tick();
  check(launcher.phase === 'done' && readBoard(storage, JG).rows.some(row => row.score === 9900 && row.initials === 'AAA'),
    'Escape there keeps their row as it stands');
  // Escape during the go puts the second player's row on as AAA when it earns a place.
  launcher.hide(); tick();
  check(play('ABC') === 'loading', 'and again');
  say({arcade: 'ready'});
  say({arcade: 'score', score: 100, second: 9800});
  launcher.key(press('Escape'));
  tick();
  check(launcher.phase === 'done' && readBoard(storage, JG).rows.some(row => row.score === 9800 && row.initials === 'AAA'),
    'Escape during the go puts the second player\'s row on as AAA');
  // The kit's link: the second score travels with the first when there is one, and only then.
  const sent = [], fakeParent = {postMessage: message => sent.push(message)};
  const linkWin = {parent: fakeParent, location: {origin}, addEventListener() {}, removeEventListener() {}};
  const link = createCabinetLink(linkWin);
  link.score(100); link.score(100, 50); link.score(100, 50); link.over(7, 3);
  equal(sent, [{arcade: 'score', score: 100}, {arcade: 'score', score: 100, second: 50}, {arcade: 'over', score: 7, second: 3}],
    'the game\'s link sends the second score only when there is one, and each change once');
  link.askContinue(1);
  equal(sent.at(-1), {arcade: 'continue', player: 1}, 'and asks the cabinet for a continue');
}

// 18. ARCADE-RAIDER-RUN: the cabinet keeps a game's progress between goes (docs/ARCADE.md, "Keeping progress"), with
// memory-only storage: plain records only, under the player's initials, eight sets at most, and never in a profile.
{
  const RR = arcadeGame('raider-run');
  check(RR && RR.price === 10 && RR.reach === 'preview' && RR.house === 'forge-shed', 'Raider Run is on the registry at ten scrap, in the forge shed, waiting for Claude\'s play');
  equal(progressKey(RR), 'duel_arcade_raider_run_progress_v1', 'its progress has its own key, beside its board');
  check(progressKey(RR) !== boardKey(RR), 'apart from the board');
  // What counts as plain.
  const record = {stars: 120, up: {gun: 2, wings: 0}, medals: {'1-0': 17}, cards: {lucky: 1}};
  equal(plainProgress(record), record, 'a record of short lower-case keys and whole numbers is plain');
  check(plainProgress(record) !== record, 'and is copied, not kept as given');
  for (const [bad, what] of [[null, 'nothing'], [[1, 2], 'a list'], [7, 'a number'], ['text', 'words'], [{Stars: 1}, 'a capital in a key'],
    [{'a key with spaces': 1}, 'a long key with spaces'], [{abcdefghijklm: 1}, 'a key of thirteen letters'], [{stars: -1}, 'a number below 0'],
    [{stars: 1.5}, 'a fraction'], [{stars: 100000000}, 'a number past 99,999,999'], [{stars: '5'}, 'a number written as words'],
    [{stars: true}, 'a yes or no'], [{a: {b: {c: {d: 1}}}}, 'a record four deep'], [{a: null}, 'an empty value'], [{a: [1]}, 'a list inside'],
    [Object.create({stars: 1}), 'an object of another kind'], [{['__proto__']: 1}, 'a key that is not plain']])
    check(plainProgress(bad) === null, `${what} is not plain`);
  check(plainProgress({a: {b: {c: 1}}}) !== null, 'three deep is plain');
  const long = Object.fromEntries(Array.from({length: 200}, (_, i) => ['k' + i, 99999999]));
  check(JSON.stringify(long).length > PROGRESS_CHARS && plainProgress(long) === null, 'a record longer than ' + PROGRESS_CHARS + ' characters is not kept');
  // Keeping and reading, with memory-only storage.
  const memory = new Map(), writes = [];
  const storage = {getItem: key => memory.get(key) ?? null, setItem: (key, value) => { writes.push(key); memory.set(key, String(value)); }};
  check(readProgress(storage, RR, 'GRA') === null && writes.length === 0, 'nothing kept reads as nothing, and reading writes nothing');
  check(keepProgress(storage, RR, 'GRA', record) && writes.length === 1 && writes[0] === progressKey(RR), 'a plain record is kept under the game\'s own key');
  equal(readProgress(storage, RR, 'gra'), record, 'and read back for the same initials');
  check(readProgress(storage, RR, 'KYL') === null, 'other initials have nothing yet');
  check(!keepProgress(storage, RR, 'KYL', {stars: 'lots'}) && writes.length === 1 && readProgress(storage, RR, 'KYL') === null,
    'a record that is not plain is refused, and nothing is written');
  check(!keepProgress(null, RR, 'KYL', record) && !keepProgress({getItem: () => null}, RR, 'KYL', record), 'with no storage, nothing is kept');
  check(!keepProgress({getItem: () => null, setItem() { throw new Error('full'); }}, RR, 'KYL', record), 'a full storage says no');
  for (const letters of ['AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF', 'GGG']) keepProgress(storage, RR, letters, {stars: 1});
  check(['GRA', 'AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF', 'GGG'].every(letters => readProgress(storage, RR, letters) !== null), 'eight sets of initials are all kept');
  keepProgress(storage, RR, 'GRA', {stars: 2});
  keepProgress(storage, RR, 'HHH', {stars: 3});
  const entry = JSON.parse(memory.get(progressKey(RR)));
  check(Object.keys(entry.players).length === PROGRESS_PLAYERS && readProgress(storage, RR, 'AAA') === null && readProgress(storage, RR, 'GRA')?.stars === 2,
    'a ninth set pushes out the one written longest ago (a set written again is newest)');
  memory.set(progressKey(RR), '{"version":1,"game":"raider-run","next":3,"players":{"GRA":{"n":1,"progress":{"stars":"x"}},"KYL":{"n":2,"progress":{"stars":7}}}}');
  check(readProgress(storage, RR, 'GRA') === null && readProgress(storage, RR, 'KYL')?.stars === 7, 'a damaged record reads as nothing, and the others in the entry are still read');
  keepProgress(storage, RR, 'ZED', {stars: 1});
  check(readProgress(storage, RR, 'KYL')?.stars === 7, 'and kept when the next record is written');
  // A tampered count: `next` behind the players' numbers, or at the largest safe number, still keeps the one written.
  const tampered = next => JSON.stringify({version: 1, game: 'raider-run', next,
    players: Object.fromEntries(['AAA', 'BBB', 'CCC', 'DDD', 'EEE', 'FFF', 'GGG', 'HHH'].map((letters, i) => [letters, {n: 100 + i, progress: {stars: i}}]))});
  memory.set(progressKey(RR), tampered(0));
  check(keepProgress(storage, RR, 'GRA', {stars: 9}) && readProgress(storage, RR, 'GRA')?.stars === 9 && readProgress(storage, RR, 'AAA') === null &&
    readProgress(storage, RR, 'BBB')?.stars === 1, 'a count behind the players\' numbers still keeps the one just written, and pushes out the oldest');
  memory.set(progressKey(RR), tampered(Number.MAX_SAFE_INTEGER));
  check(keepProgress(storage, RR, 'GRA', {stars: 9}) && keepProgress(storage, RR, 'KYL', {stars: 8}) &&
    readProgress(storage, RR, 'GRA')?.stars === 9 && readProgress(storage, RR, 'KYL')?.stars === 8, 'a count at the largest safe number never makes the entry unreadable');
  // A very wide record is refused after a few hundred keys, not walked to its end.
  let looked = 0;
  const wide = {};
  for (let i = 0; i < 5000; i++) Object.defineProperty(wide, 'k' + i, {enumerable: true, get: () => { looked++; return 1; }});
  check(plainProgress(wide) === null && looked < 400, 'a very wide record is refused early (' + looked + ' of 5000 keys read)');
  // A storage that throws on reading reads as nothing, and keeps nothing: a keep cannot write over what it could not read.
  const before = memory.get(progressKey(RR));
  const throwing = {getItem() { throw new Error('denied'); }, setItem: (key, value) => memory.set(key, String(value))};
  check(readProgress(throwing, RR, 'GRA') === null && !keepProgress(throwing, RR, 'GRA', record) && memory.get(progressKey(RR)) === before,
    'a storage that throws on reading reads as nothing, and a keep then writes nothing over the others');
  // A tampered entry with many players still keeps the eight written last.
  memory.set(progressKey(RR), JSON.stringify({version: 1, game: 'raider-run', next: 0,
    players: Object.fromEntries(Array.from({length: 52}, (_, i) => ['Z' + String.fromCharCode(65 + (i >> 2) % 26) + String.fromCharCode(65 + i % 26), {n: i, progress: {stars: i}}]))}));
  const many = JSON.parse(memory.get(progressKey(RR))).players;
  const newest = Object.entries(many).sort((a, b) => b[1].n - a[1].n).slice(0, PROGRESS_PLAYERS).map(([letters]) => letters);
  check(newest.every(letters => readProgress(storage, RR, letters)?.stars === many[letters].n), 'a tampered entry of fifty-two players reads as the eight written last');
  check(ARCADE_GAMES.every(game => !game.id.endsWith('-progress') && !game.id.endsWith('_progress')), 'no game\'s id could make its board key another game\'s progress key');
  memory.set(progressKey(RR), '{"version":1,"game":"raider-run","next":3,"players":{"GRA":{"n":1,"progress":{"stars":"x"}}}}');
  check(readProgress(storage, RR, 'GRA') === null, 'a damaged entry reads as empty');
  memory.set(progressKey(RR), 'not json');
  check(readProgress(storage, RR, 'GRA') === null && keepProgress(storage, RR, 'GRA', record) && readProgress(storage, RR, 'GRA')?.stars === 120,
    'and is written afresh by the next keep');
  check(!memory.has(boardKey(RR)), 'keeping progress never touches the board');

  // The launcher, on a stand-in page: the record goes to the game after `ready`, and `keep` is kept only in play.
  const origin = 'http://127.0.0.1:5175';
  let now = 0, nextFrame = 1;
  const frames = new Map(), listeners = {}, posted = [];
  // Each go's frame is a new window, so a message from an earlier go's frame can be told apart.
  const newWin = () => ({postMessage: message => posted.push(message), dispatchEvent() {}, KeyboardEvent: class { constructor(type, init) { Object.assign(this, {type}, init); } }});
  let gameWin = null;
  const win = {location: {origin}, performance: {now: () => now},
    addEventListener: (type, fn) => { listeners[type] = fn; }, removeEventListener: type => { delete listeners[type]; },
    requestAnimationFrame: fn => { frames.set(nextFrame, fn); return nextFrame++; }, cancelAnimationFrame: id => frames.delete(id)};
  const node = tag => {
    const made = {tag, style: {}, dataset: {}, children: [], hidden: false, isConnected: false, parent: null,
      append(...kids) { for (const kid of kids) Object.assign(kid, {isConnected: true, parent: made}) && made.children.push(kid); },
      setAttribute() {}, remove() { made.isConnected = false; if (made.parent) made.parent.children = made.parent.children.filter(kid => kid !== made); },
      getContext: () => ({fillRect() {}, set fillStyle(colour) {}})};
    if (tag === 'iframe') made.contentWindow = gameWin = newWin();
    return made;
  };
  const doc = {createElement: node, defaultView: win, hidden: false};
  const overlay = {dataset: {paused: 'false', muted: 'false'}};
  const stage = Object.assign(node('div'), {ownerDocument: doc, querySelector: () => overlay});
  const tick = (count = 1) => { for (let i = 0; i < count; i++) { now += 1000 / 60; const due = [...frames.values()]; frames.clear(); for (const fn of due) fn(now); } };
  const press = code => ({type: 'keydown', code, key: code, repeat: false, ctrlKey: false, metaKey: false, altKey: false,
    preventDefault() {}, stopImmediatePropagation() {}});
  const kept = new Map(), store = {getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value))};
  keepProgress(store, RR, 'GRA', record);
  const launcher = mountCabinetScreen(stage, {storage: store, done: () => true, begun: () => true, continued: () => false});
  const say = (data, source = gameWin, from = origin) => listeners.message({source, origin: from, data});
  const play = initials => { launcher.start({game: RR.id, go: 1, seed: 7, price: RR.price, initials}); launcher.key(press('Space')); return launcher.phase; };
  check(play('GRA') === 'loading', 'Space opens Raider Run in its frame');
  say({arcade: 'keep', progress: {stars: 999}});
  equal(readProgress(store, RR, 'GRA'), record, 'a keep before the game is ready is ignored');
  posted.length = 0;
  say({arcade: 'ready'});
  equal(posted.filter(m => m.arcade === 'progress'), [{arcade: 'progress', progress: record}], 'after ready the game is handed the record kept for its initials');
  say({arcade: 'keep', progress: {stars: 150, up: {gun: 3}}});
  equal(readProgress(store, RR, 'GRA'), {stars: 150, up: {gun: 3}}, 'a keep in play is kept');
  say({arcade: 'keep', progress: {stars: 150, up: [3]}});
  equal(readProgress(store, RR, 'GRA'), {stars: 150, up: {gun: 3}}, 'a keep that is not plain is ignored');
  say({arcade: 'keep', progress: {stars: 1}}, {});
  say({arcade: 'keep', progress: {stars: 1}}, gameWin, 'http://elsewhere.example');
  equal(readProgress(store, RR, 'GRA'), {stars: 150, up: {gun: 3}}, 'only the game\'s own frame, on this server, is heard');
  say({arcade: 'over', score: 500});
  say({arcade: 'keep', progress: {stars: 2}});
  equal(readProgress(store, RR, 'GRA'), {stars: 150, up: {gun: 3}}, 'nothing is kept after the go is over');
  launcher.key(press('Escape')); tick(); launcher.hide(); tick();
  const earlier = gameWin;
  check(play('NEW') === 'loading' && gameWin !== earlier, 'a player with new initials, in a new frame');
  posted.length = 0;
  say({arcade: 'ready'});
  equal(posted.filter(m => m.arcade === 'progress'), [{arcade: 'progress', progress: null}], 'is handed nothing');
  say({arcade: 'keep', progress: {stars: 77}}, earlier);
  check(readProgress(store, RR, 'NEW') === null && readProgress(store, RR, 'GRA')?.stars === 150, 'a keep from an earlier go\'s frame is not heard');
  launcher.key(press('Escape')); tick(); launcher.hide(); tick();
  // The director's answer: the second car's score that earns a place goes on under its own driver's initials.
  check(play('GRA') === 'loading', 'a go for two');
  say({arcade: 'ready'});
  say({arcade: 'over', score: 31000, second: 30000});
  tick();
  check(launcher.phase === 'second', 'when the second car\'s score places, its driver is asked for their own initials');
  launcher.key(press('Escape')); tick(); launcher.hide(); tick();
  // The kit's side: the link hands the record on and sends keep until the go is over.
  const sent = [], heard = {};
  const fakeParent = {postMessage: message => sent.push(message)};
  const linkWin = {parent: fakeParent, location: {origin}, addEventListener: (type, fn) => { heard[type] = fn; }, removeEventListener() {}};
  const link = createCabinetLink(linkWin);
  const got = [];
  link.on('progress', value => got.push(value));
  heard.message({origin, source: fakeParent, data: {arcade: 'progress', progress: {stars: 4}}});
  heard.message({origin, source: fakeParent, data: {arcade: 'progress', progress: 'junk'}});
  heard.message({origin: 'http://elsewhere.example', source: fakeParent, data: {arcade: 'progress', progress: {stars: 9}}});
  equal(got, [{stars: 4}, null], 'the game\'s link hands on the kept record, nothing for a record that is not one, and nothing from elsewhere');
  link.keep({stars: 5});
  link.over(10);
  link.keep({stars: 6});
  equal(sent.filter(m => m.arcade === 'keep'), [{arcade: 'keep', progress: {stars: 5}}], 'and sends keep until the go is over');
  // The game's page hands on its kept record and keeps what changes.
  const main = readFileSync(new URL('../arcade/games/raider-run/main.js', import.meta.url), 'utf8');
  check(/page\.link\.on\('progress', record => \{ if \(applyProgress\(current\.go, record\)\) current\.heard = true; \}\)/.test(main) &&
    /heard: !page\.link\.inCabinet/.test(main) && /!state\.heard && go\.phase === 'wait' && state\.held < HOLD_SECONDS/.test(main) &&
    /event\.type === 'keep' && state\.heard\) page\.link\.keep\?\.\(event\.progress\)/.test(main),
    'Raider Run in a cabinet waits at its start for the kept record and hands the cabinet no keep until it has it');
}

console.log(`Arcade cabinet: ${checks} checks passed.`);
