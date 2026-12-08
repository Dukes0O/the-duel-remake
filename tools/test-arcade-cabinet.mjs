// ARCADE-CABINET-1: the cabinet in the forge shed and its game, HOLD THE WALL (docs/board/cards/ARCADE-CABINET-1.md).
// The card's checks: scoring, carts, a go grows harder, scrap taken once per go and never with too little, and the
// high-score board with initials. Everything here is headless, and the board uses memory-only storage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BANNER_SECONDS, CART, EXTRA_CART_EVERY, FIELD, FIREPOT, PATCH_PLANKS, PLANK_BONUS, RAIDERS, SCRAP,
  STEP_SECONDS, WALL, endGo, newGo, planksStanding, stepGo, wavePlan} from '../src/arcade/hold-the-wall.js';
import {ARCADE_PRICE, BOARD_KEY, BOARD_ROWS, STARTING_ROWS, canPay, cleanInitials, payChoice, placeFor, readBoard,
  readableBoard, shortLine, startingBoard, stepLetter, withScore, writeBoard} from '../src/arcade/cabinet-rule.js';
import {ARCADE_SWITCH, CABINET_SCENE, arcadePart, atCabinet, cabinetScene} from '../src/world/open/parts/arcade.js';
import {CABINET} from '../src/world/open/arcade-place.js';
import {OPEN_PARTS} from '../src/world/open/parts.js';
import {beginOpenLand, stepOpenLand} from '../src/world/open/open-land.js';
import {sampleWorld} from '../src/world/open/samples.js';
import {BUILDINGS} from '../src/world/open/content/buildings.js';
import {pointInBuilding, roomAt} from '../src/world/open/building-rule.js';
import {forgePosts} from '../src/world/open/content/people-forge.js';
import {createFeatureFlags, FEATURE_STATES} from '../src/feature-flags.js';
import {startTalk, talkScreen, validateTalkScene} from '../src/story/talk.js';
import {ARCADE_GAMES, ARCADE_OWNER, FIRST_GAME, arcadeGame} from '../src/arcade/arcade-games.js';
import {GAME_SCREENS, gameScreen} from '../src/arcade/arcade-screens.js';
import {CABINET_CUES} from '../src/arcade/cabinet-sound.js';
import {SCREEN, drawAttract, drawBoard, drawInitials} from '../src/arcade/cabinet-draw.js';

let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const run = (go, input, seconds) => {
  const events = [];
  for (let t = 0; t < seconds - 1e-9 && !go.over; t += STEP_SECONDS) events.push(...stepGo(go, input, STEP_SECONDS));
  return events;
};
// A go in the middle of wave 1's fight, with nothing on the field and nothing more to come.
const fighting = (seed = 7) => {
  const go = newGo(seed);
  run(go, {}, BANNER_SECONDS + STEP_SECONDS * 2);
  go.raiders = [];
  go.spawnSeconds = Infinity; // no more riders come until a check says the wave is spent
  return go;
};
const raider = (go, kind, x, y) => {
  const r = {id: go.nextId++, kind, hits: RAIDERS[kind].hits, x, y, startX: x, targetX: x, speed: 0, weave: 0, turn: 0,
    phase: 0, age: 0, potSeconds: Infinity};
  go.raiders.push(r);
  return r;
};

// 1. A go begins: three carts, a full hopper, a whole wall, and wave 1's banner.
{
  const go = newGo(3);
  equal([go.carts, go.cart.hopper, go.score, go.wave, go.phase], [CART.carts, CART.hopper, 0, 1, 'banner'], 'a fresh go');
  equal(go.wall, Array(WALL.sections).fill(WALL.planks), 'the wall starts whole');
  equal(WALL.sections * WALL.sectionWidth, FIELD.width, 'the wall spans the screen');
  const events = run(go, {}, BANNER_SECONDS + .1);
  check(events.some(event => event.type === 'wave' && event.wave === 1) && go.phase === 'fight', 'wave 1 starts after its banner');
}

// 2. The same seed and the same inputs play the same go; another seed plays another.
{
  const play = seed => {
    const go = newGo(seed), log = [];
    for (let i = 0; i < 60 * 90 && !go.over; i++) {
      const input = {move: Math.sin(i / 50), fire: i % 40 < 20};
      for (const event of stepGo(go, input)) log.push(event.type);
    }
    return {score: go.score, wave: go.wave, carts: go.carts, wall: go.wall.join(''), log: log.join()};
  };
  equal(play(11), play(11), 'a go replays from its seed and inputs');
  check(JSON.stringify(play(11)) !== JSON.stringify(play(12)), 'another seed plays another go');
}

// 3. A go grows harder: each wave asks at least as much as the one before in every number, and more in one.
{
  for (let n = 1; n < 20; n++) {
    const a = wavePlan(n), b = wavePlan(n + 1);
    check(b.count >= a.count && b.bikeSpeed >= a.bikeSpeed && b.buggySpeed >= a.buggySpeed && b.gap <= a.gap &&
      b.buggyShare >= a.buggyShare && b.potGap <= a.potGap && b.potSpeed >= a.potSpeed, `wave ${n + 1} asks no less than wave ${n}`);
    if (n < 10) check(b.count > a.count && b.bikeSpeed > a.bikeSpeed && b.gap < a.gap, `wave ${n + 1} asks more than wave ${n}`);
  }
  equal([wavePlan(1).count, wavePlan(1).buggyShare, wavePlan(1).rig], [6, 0, false], 'wave 1 is six bikes and no buggies');
  check(wavePlan(4).rig && wavePlan(8).rig && !wavePlan(5).rig, 'the war rig comes every fourth wave');
  check(wavePlan(99).count === 30 && wavePlan(99).gap >= .5, 'the waves stop growing at their limits');
}

// 4. Every shot is a piece of scrap, and an empty hopper only clicks.
{
  const go = fighting();
  const shot = stepGo(go, {fire: true});
  check(shot.some(event => event.type === 'shot') && go.cart.hopper === CART.hopper - 1 && go.bolts.length === 1,
    'a shot takes one piece from the hopper');
  go.cart.hopper = 0;
  go.cart.fireSeconds = 0;
  const empty = stepGo(go, {fire: true});
  check(empty.some(event => event.type === 'empty') && go.bolts.length <= 1 && go.cart.hopper === 0,
    'with no scrap the gun clicks and fires nothing');
  go.bolts = [];
  const yard = run(go, {}, SCRAP.yardSeconds + .05);
  check(yard.some(event => event.type === 'yard') && go.scrap.length === 1 &&
    Math.abs(go.scrap[0].x - go.cart.x) <= 40 && go.scrap[0].y < CART.y, 'the yard throws a piece up near an empty gun');
  go.cart.x = go.scrap[0].x;
  const caught = run(go, {}, 2);
  check(caught.some(event => event.type === 'catch') && go.cart.hopper === 1 && go.score === SCRAP.catchPoints,
    'a piece caught goes back in the hopper and scores');
}

// 5. Scoring: a bike, a buggy that takes two shots, a firepot, the scrap each drops, a wave's bonus and the patch.
{
  const go = fighting();
  raider(go, 'bike', go.cart.x, 120);
  const events = run(go, {fire: true}, .6);
  const down = events.find(event => event.type === 'raiderDown');
  check(down?.kind === 'bike' && go.score === RAIDERS.bike.points, 'a bike is worth 10');
  check(go.scrap.length === RAIDERS.bike.scrap, 'a bike drops two pieces');
  const buggy = raider(go, 'buggy', go.cart.x, 110);
  go.bolts = [];
  go.cart.fireSeconds = 0;
  const first = run(go, {fire: true}, .6);
  check(first.some(event => event.type === 'raiderHit') && buggy.hits === 1, 'a buggy takes a first shot and rides on');
  run(go, {fire: true}, .6);
  check(!go.raiders.includes(buggy) && go.score === RAIDERS.bike.points + RAIDERS.buggy.points, 'a buggy is worth 25');
  go.scrap = [];
  go.pots.push({id: go.nextId++, x: go.cart.x, y: 150, vx: 0, vy: 0});
  go.bolts = [];
  go.cart.fireSeconds = 0;
  const before = go.score;
  const pot = run(go, {fire: true}, .4);
  check(pot.some(event => event.type === 'potDown') && go.score === before + FIREPOT.points, 'a firepot shot is worth 5');
  go.raiders = [];
  go.rig = null;
  go.spawned = go.plan.count;
  go.wall = [4, 1, 0, 4, 4, 2, 4];
  const standing = planksStanding(go);
  const score = go.score;
  const clear = stepGo(go, {});
  const bonus = clear.find(event => event.type === 'waveClear')?.bonus;
  check(bonus === PLANK_BONUS * standing && go.score === score + bonus, 'a cleared wave pays 10 for every plank standing');
  equal(go.wall, [4, 2, 1, 4, 4, 2, 4], `then ${PATCH_PLANKS} planks go back on the weakest section`);
  check(go.phase === 'banner' && go.nextWave === 2, 'and the next wave is announced');
}

// 6. Carts: a firepot on the cart, a raider through a gap; a plank where the wall stands; a new cart; the end.
{
  const go = fighting();
  go.pots.push({id: go.nextId++, x: go.cart.x, y: CART.y - 2, vx: 0, vy: 10});
  const hit = stepGo(go, {});
  check(hit.some(event => event.type === 'cartLost' && event.cause === 'firepot') && go.carts === CART.carts - 1,
    'a firepot on the cart costs a cart');
  go.cart.hopper = 3;
  raider(go, 'bike', 100, 120);
  const held = run(go, {fire: true}, CART.downSeconds - .1);
  check(go.raiders[0].y === 120 && !held.some(event => event.type === 'shot'), 'the field holds still while the next cart comes up');
  const up = run(go, {}, .2);
  check(up.some(event => event.type === 'cartUp') && go.cart.hopper === CART.hopper && go.cart.x === FIELD.width / 2,
    'a new cart comes with a full hopper');
  go.raiders = [];
  const section = 2, x = (section + .5) * WALL.sectionWidth;
  raider(go, 'bike', x, WALL.top - 5);
  const ram = stepGo(go, {});
  check(ram.some(event => event.type === 'wallHit') && go.wall[section] === WALL.planks - 1 && go.carts === CART.carts - 1,
    'a raider who reaches a standing section knocks out a plank and costs no cart');
  go.wall[section] = 0;
  raider(go, 'bike', x, WALL.top - 5);
  const through = stepGo(go, {});
  check(through.some(event => event.type === 'through') && go.carts === CART.carts - 2,
    'a raider who reaches a gap rides through and costs a cart');
  run(go, {}, CART.downSeconds + .1);
  go.wall[section] = 0;
  raider(go, 'bike', x, WALL.top - 5);
  const last = stepGo(go, {});
  const over = last.find(event => event.type === 'gameOver');
  check(go.over && go.carts === 0 && over?.score === go.score, 'the go ends when the last cart is lost');
  equal(stepGo(go, {fire: true}), [], 'a finished go does nothing more');
}

// 7. An extra cart at every 3,000 points, five at the most.
{
  const go = fighting();
  go.score = EXTRA_CART_EVERY - RAIDERS.bike.points;
  raider(go, 'bike', go.cart.x, 120);
  const events = run(go, {fire: true}, .6);
  check(events.some(event => event.type === 'extraCart') && go.carts === CART.carts + 1, 'an extra cart at 3,000');
  go.carts = CART.mostCarts;
  go.score = go.nextExtra - RAIDERS.bike.points;
  go.cart.fireSeconds = 0;
  raider(go, 'bike', go.cart.x, 120);
  run(go, {fire: true}, .6);
  check(go.carts === CART.mostCarts, 'never more than five carts');
}

// 8. Easy to start, and it ends: a player who stands still lasts a while and then loses; a go never runs for ever.
{
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const go = newGo(seed);
    run(go, {}, 300);
    check(go.over && go.seconds >= 30 && go.seconds <= 120, `standing still, go ${seed} lasts half a minute to two minutes`);
    check(go.score > 0 && placeFor(startingBoard(), go.score) >= 0, `even standing still, go ${seed} makes the starting board`);
  }
  const quit = newGo(9);
  run(quit, {fire: true}, 20);
  const early = endGo(quit);
  check(quit.over && early[0]?.type === 'gameOver' && early[0].early && early[0].score === quit.score,
    'a go ended early keeps its score');
}

// 9. The price: taken once per go, never with too little, and said plainly.
{
  equal(ARCADE_PRICE, 10, 'a go costs 10 scrap');
  check(!canPay(9) && canPay(10) && canPay(250) && !canPay(NaN), 'a go needs the whole price');
  equal(shortLine(4), 'A go on the cabinet costs 10 scrap. You have 4, so you need 6 more.', 'the short sentence');
  equal(shortLine(0), 'A go on the cabinet costs 10 scrap. You have no scrap, so you need 10 more.', 'the short sentence with none');
  equal(payChoice(3), {id: 'arcade/go/3', effects: [{type: 'scrap', by: -10}]}, 'one scrap effect, with the count in its id');
  assert.throws(() => payChoice(0), TypeError);
}

// 10. The high-score board: eight rows, ordered, ties below, initials cleaned, its own key, damage read as the start.
{
  const memory = () => {
    const rows = new Map();
    return {rows, getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value))};
  };
  const storage = memory();
  const fresh = readBoard(storage);
  check(readableBoard(fresh) && fresh.rows.length === BOARD_ROWS && storage.rows.size === 0, 'a missing board reads as the start and writes nothing');
  equal(fresh.rows.map(row => row.initials), STARTING_ROWS.map(row => row.initials), 'the starting board is Tin Town');
  equal(placeFor(fresh, 4001), 0, 'a top score takes the top');
  equal(placeFor(fresh, 4000), 1, 'a tie stays below the score it ties');
  equal(placeFor(fresh, STARTING_ROWS.at(-1).score), -1, 'the last score must be beaten');
  equal(placeFor(fresh, 0), -1, 'nothing scores nothing');
  const board = withScore(fresh, {initials: 'gr8', score: 2000, wave: 5});
  equal(board.rows.map(row => row.initials), ['ODE', 'SOL', 'MOS', 'GRA', 'FIN', 'DOT', 'CIN', 'WIM'],
    'a new score goes in its place and the last row drops off');
  check(fresh.rows.length === BOARD_ROWS && fresh.rows[3].initials === 'FIN', 'the board given is not changed');
  equal(cleanInitials('k'), 'KAA', 'initials are three capital letters');
  check(writeBoard(storage, board) && storage.rows.has(BOARD_KEY) && storage.rows.size === 1, 'the board is written to its own key and nothing else');
  equal(readBoard(storage), board, 'and read back');
  for (const damaged of ['{', '[]', JSON.stringify({...board, rows: board.rows.slice(1)}),
    JSON.stringify({...board, rows: [...board.rows].reverse()}), JSON.stringify({...board, version: 9})]) {
    const bad = memory();
    bad.setItem(BOARD_KEY, damaged);
    equal(readBoard(bad), startingBoard(), 'a damaged board reads as the start');
    check(bad.rows.get(BOARD_KEY) === damaged, 'reading a damaged board leaves it as it was');
  }
  check(!writeBoard(storage, {rows: []}) && readBoard(storage).rows.length === BOARD_ROWS, 'an unreadable board is never written');
  check(!writeBoard(null, board), 'no storage, no write');
  equal([stepLetter('A', -1), stepLetter('Z', 1), stepLetter('M', 2)], ['Z', 'A', 'O'], 'letters go round');
}

// 11. The cabinet in the forge shed, through the open land: a plain sentence when short, one payment per go.
{
  const forge = BUILDINGS.find(row => row.id === 'forge-shed');
  check(roomAt({x: CABINET.x, z: CABINET.z})?.id === 'forge-shed' && roomAt(CABINET.use)?.id === 'forge-shed',
    'the cabinet and its place to stand are inside the forge shed');
  const odessa = pointInBuilding(forge, forge.room.spots.work);
  check(Math.hypot(CABINET.use.x - odessa.x, CABINET.use.z - odessa.z) > 2.5, 'F at the cabinet is out of Odessa\'s reach');
  const door = pointInBuilding(forge, [0, forge.size[1] / 2]);
  check(Math.abs(CABINET.x - door.x) - CABINET.solid.halfX > forge.door.width / 2 + .5, 'the cabinet leaves the door clear');
  check(atCabinet(CABINET.use) && !atCabinet(null) && !atCabinet({x: CABINET.use.x + 3.5, z: CABINET.use.z}),
    'the cabinet answers only at its front, inside the shed');
  check(OPEN_PARTS.includes(arcadePart) && OPEN_PARTS.at(-1) === arcadePart, 'the cabinet is the open land\'s last part');
  equal(FEATURE_STATES[ARCADE_SWITCH], 'dev', 'the cabinet is behind its own development switch');
  const flags = on => createFeatureFlags({storage: null, qa: true, search: on ? '?flags=' + ARCADE_SWITCH : ''});
  const scene = cabinetScene({seed: 5}, 2);
  validateTalkScene(scene);
  const page = talkScreen(scene, startTalk(scene));
  check(page.phase === 'options' && page.options.length === 1 && page.cabinet?.go === 2 && page.cabinet.price === 10 &&
    Number.isSafeInteger(page.cabinet.seed) && !page.walking, 'the cabinet opens as a talk that fills the screen and stands still');

  const cabinet = (scrap, {on = true, sheds = true} = {}) => {
    let land = beginOpenLand({open: {world: {...sampleWorld('first-night'), scrap}}, steps: [{kind: 'roam'}]});
    const base = {serviceSheds: sheds, featureFlags: flags(on), onFoot: true, fighter: {position: {...CABINET.use}},
      people: forgePosts('day', () => 0)};
    return {
      step(extra = {}) { const out = stepOpenLand(land, {...base, ...extra}, 1 / 60, [arcadePart]); land = out.open; return out; },
      get scrap() { return land.world.scrap; },
      get state() { return land.parts.arcade; },
      get journal() { return land.world.open.journal; },
    };
  };
  const off = cabinet(50, {on: false});
  const quiet = off.step({interact: true});
  check(!quiet.requests.length && !quiet.changes.length && off.scrap === 50 && !off.state.on, 'with the switch off there is no cabinet');
  const shedless = cabinet(50, {sheds: false});
  check(!shedless.step({interact: true}).requests.length && shedless.scrap === 50, 'outside the story outing there is no cabinet');

  const poor = cabinet(4);
  const first = poor.step();
  equal(first.requests.filter(r => r.type === 'solids'), [{type: 'solids', id: CABINET.id, solids: [CABINET.solid]}], 'the cabinet stands as a solid');
  check(/to play Hold the Wall for 10 scrap/.test(poor.state.prompt), 'walking up shows the price');
  const short = poor.step({interact: true});
  const line = short.requests.find(r => r.type === 'say');
  check(line?.text === shortLine(4) && !short.requests.some(r => r.type === 'talk'), 'too little scrap: the plain sentence, no go');
  check(poor.scrap === 4 && !short.changes.length && !poor.journal.length, 'and nothing is taken');

  const rich = cabinet(25);
  rich.step();
  const pay = rich.step({interact: true});
  check(rich.scrap === 15 && pay.changes.length === 1 && pay.changes[0].choiceId === 'arcade/go/1', 'F takes the price once');
  check(!pay.requests.some(r => r.type === 'talk'), 'the screen waits for the payment to be written');
  const open = rich.step({interact: true});
  const talk = open.requests.find(r => r.type === 'talk');
  check(talk?.id === CABINET_SCENE && talk.scene.cabinet.go === 1 && talk.threadPriority, 'then the go starts on the screen');
  check(open.requests.some(r => r.type === 'shedCue' && r.cue === 'open.scrap.paid'), 'with the sound of the scrap paid');
  for (let i = 0; i < 5; i++) rich.step({interact: true});
  check(rich.scrap === 15 && rich.journal.length === 1, 'holding F never pays twice');
  rich.step({jobEvents: [{type: 'talkChoice', scene: CABINET_SCENE, id: CABINET_SCENE + '/1/done'}]});
  check(rich.state.credit == null && rich.state.showing == null && rich.state.played === 1, 'the go is played');
  rich.step();
  rich.step({interact: true});
  const second = rich.step();
  check(rich.scrap === 5 && second.requests.find(r => r.type === 'talk')?.scene.cabinet.go === 2, 'a second go pays again');
  rich.step({jobEvents: [{type: 'openTalkClosed', scene: CABINET_SCENE}]});
  rich.step();
  const broke = rich.step({interact: true});
  check(rich.scrap === 5 && broke.requests.find(r => r.type === 'say')?.text === shortLine(5), 'and with 5 left, the sentence again');

  // A go that another talk pushed off the screen stays on the cabinet, and opens without a second payment.
  const pushed = cabinet(30);
  pushed.step();
  pushed.step({interact: true});
  pushed.step();
  pushed.step({jobEvents: [{type: 'openTalkSkipped', scene: CABINET_SCENE}]});
  check(pushed.state.credit === 1 && pushed.state.showing == null && /your go/.test(pushed.state.prompt), 'a pushed-off go stays as a credit');
  const resumed = pushed.step({interact: true});
  check(resumed.requests.find(r => r.type === 'talk')?.scene.cabinet.go === 1 && pushed.scrap === 20, 'and opens on the next press, unpaid');

  // From the car, or from outside the shed's wall, F does nothing at the cabinet.
  const car = cabinet(30);
  car.step();
  check(!car.step({onFoot: false, interact: true}).changes.length && car.scrap === 30, 'not from the car');
  const outside = cabinet(30);
  outside.step();
  const behind = {x: CABINET.x + 1, z: CABINET.z};
  check(roomAt(behind) === null && !outside.step({fighter: {position: behind}, interact: true}).changes.length,
    'not through the shed\'s wall');
}

// 12. The hooks: the screen is handed the cabinet by the talk, the HUD shows the prompt, Preview asks for the switch.
{
  const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  check(/cabinet/.test(source('src/story/talk.js')) && /mountCabinetScreen/.test(source('src/story/talk-view.js')),
    'the talk carries the cabinet to its screen');
  // The screen plays whatever game its page names: it reaches the rules and the pictures only through the two lists.
  const screen = source('src/arcade/cabinet-screen.js');
  check(!/hold-the-wall/.test(screen) && /arcadeGame/.test(screen) && /gameScreen/.test(screen),
    'the cabinet\'s screen names no game of its own');
  check(!/hold-the-wall/.test(source('src/world/open/arcade-view.js') + source('src/world/open/parts/arcade.js')),
    'nor do the cabinet in the shed and its part');
  check(/parts\.arcade\?\.prompt/.test(source('src/world/world-hud.js')), 'the HUD shows the cabinet\'s prompt');
  check(/createArcadeView/.test(source('src/world/open/open-view.js')), 'the cabinet is drawn in the open land');
  const rules = source('src/arcade/hold-the-wall.js') + source('src/arcade/cabinet-rule.js') + source('src/arcade/arcade-games.js');
  check(!/\bdocument\b|\bwindow\b|from 'three'|localStorage/.test(rules), 'the rules use no DOM, no Three.js and no storage of their own');
}

// 13. The cabinet is Odessa's, and it is built for more than one game (Kyle, 8 December 2026: later, the owner may
// treat a player with a lot of goodwill to a second game). A game is an entry in each of two lists; nothing else names it.
{
  equal([ARCADE_OWNER.id, ARCADE_OWNER.name], ['odessa', 'Odessa'], 'the cabinet is Odessa\'s');
  check(FIRST_GAME === arcadeGame('hold-the-wall') && FIRST_GAME.title === 'Hold the Wall' && arcadeGame('nothing') === null,
    'Hold the Wall is the first game');
  check(new Set(ARCADE_GAMES.map(game => game.id)).size === ARCADE_GAMES.length &&
    new Set(ARCADE_GAMES.map(game => game.boardKey)).size === ARCADE_GAMES.length, 'each game has its own id and its own board');
  equal(Object.keys(GAME_SCREENS).sort(), ARCADE_GAMES.map(game => game.id).sort(), 'every game has a screen, and only games do');
  for (const game of ARCADE_GAMES) {
    const {rules} = game, look = gameScreen(game.id);
    check(['newGo', 'stepGo', 'endGo'].every(name => typeof rules[name] === 'function') && rules.STEP_SECONDS > 0 &&
      rules.FIELD.width === SCREEN.width && rules.FIELD.height === SCREEN.height, game.id + ' plays on the cabinet\'s screen');
    check(Number.isSafeInteger(game.price) && game.price > 0 && /^duel_arcade_[a-z_]+_v1$/.test(game.boardKey) &&
      game.startingRows.length === BOARD_ROWS && game.marquee === game.title.toUpperCase(), game.id + ' has a price, a board and a marquee');
    check(['drawGo', 'drawTitle'].every(name => typeof look[name] === 'function') && typeof look.HELP === 'string',
      game.id + ' draws its own go and title page');
    check(Object.values(look.EVENT_CUES).every(cue => look.SOUNDS[cue] || CABINET_CUES[cue]) &&
      !Object.keys(look.SOUNDS).some(cue => CABINET_CUES[cue]), game.id + '\'s events play cues it or the cabinet has');
    // Every picture draws on a stand-in canvas, so it needs no browser.
    let fills = 0;
    const ctx = {fillRect() { fills++; }, set fillStyle(colour) {}};
    const go = rules.newGo(4);
    for (let i = 0; i < 400; i++) rules.stepGo(go, {fire: i % 2 === 0, move: Math.sin(i / 30)}, rules.STEP_SECONDS);
    look.drawGo(ctx, go, {high: 4000, seconds: 3, notice: 'PRESS B AGAIN TO STEP AWAY', over: true});
    drawAttract(ctx, startingBoard(game), 1, {game, screen: look});
    drawAttract(ctx, startingBoard(game), 7, {game, screen: look});
    drawBoard(ctx, startingBoard(game), {highlight: 2, reached: game.reached});
    drawInitials(ctx, {score: 300, letters: ['K', 'Y', 'L'], at: 1});
    check(fills > 2000, game.id + '\'s pictures draw');
  }
  // A second game keeps its own board: a board is read and written only under its own game's key.
  const second = {...FIRST_GAME, id: 'second-game', boardKey: 'duel_arcade_second_game_v1',
    startingRows: STARTING_ROWS.map(row => ({...row, score: row.score + 1}))};
  const rows = new Map(), storage = {getItem: key => rows.get(key) ?? null, setItem: (key, value) => rows.set(key, String(value))};
  check(writeBoard(storage, startingBoard(), FIRST_GAME) && !writeBoard(storage, startingBoard(), second) &&
    writeBoard(storage, withScore(startingBoard(second), {initials: 'GRA', score: 9000, wave: 3}), second),
    'a board is written only as its own game\'s');
  check(readBoard(storage, second).rows[0].initials === 'GRA' && readBoard(storage).rows[0].initials === 'ODE' &&
    rows.size === 2, 'and each game reads its own');
  // The part prices, names and plays the game it is set to; a go paid for stays a go of that game.
  const flags = createFeatureFlags({storage: null, qa: true, search: '?flags=' + ARCADE_SWITCH});
  let land = beginOpenLand({open: {world: {...sampleWorld('first-night'), scrap: 40}}, steps: [{kind: 'roam'}]});
  const view = {serviceSheds: true, featureFlags: flags, onFoot: true, fighter: {position: {...CABINET.use}}, people: forgePosts('day', () => 0)};
  const step = (extra = {}) => { const out = stepOpenLand(land, {...view, ...extra}, 1 / 60, [arcadePart]); land = out.open; return out; };
  step();
  check(land.parts.arcade.game === FIRST_GAME.id, 'the part says which game the cabinet plays');
  step({interact: true});
  const opened = step().requests.find(r => r.type === 'talk');
  equal(opened?.scene.cabinet && [opened.scene.cabinet.game, opened.scene.title], [FIRST_GAME.id, FIRST_GAME.title],
    'and the go it opens is a go of that game');
  equal(talkScreen(opened.scene, startTalk(opened.scene)).cabinet.game, FIRST_GAME.id, 'the talk carries the game\'s id');
  equal(talkScreen({...opened.scene, cabinet: {...opened.scene.cabinet, game: '<b>'}}, startTalk(opened.scene)).cabinet.game, '',
    'and nothing but a game\'s id');
}

console.log(`Arcade cabinet: ${checks} checks passed.`);
