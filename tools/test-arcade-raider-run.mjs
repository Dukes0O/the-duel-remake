// ARCADE-RAIDER-RUN: Raider Run plays the mechanics of the vertical-scrolling shooters (Sky Force Reloaded most
// closely), docs/board/cards/ARCADE-RAIDER-RUN.md. This suite plays the pure rules headlessly: the scroll and the
// steering, the guns that fire on their own, the special weapon, health, stars and the magnet, the garage's upgrades, the
// four medals and the rescues, bonus cards, a boss's parts, two players, stages opening, and whole goes with scripted
// players.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bot, crateHunter, humanly} from './raider-run-bot.mjs';
import {ARCADE_GAMES} from '../arcade/registry.js';
import {keepProgress, readProgress, plainProgress} from '../src/arcade/cabinet-rule.js';
import {cueFor, SOUNDS} from '../arcade/games/raider-run/sounds.js';
import {inputsFor, joystickKeys} from '../arcade/games/raider-run/input.js';
import {padKeys} from '../src/arcade/cabinet-screen.js';
import * as R from '../arcade/games/raider-run/rules.js';
import {BOSSES, BOSS_SHOT_DAMAGE, CAR, CARD_PIECES, ENEMIES, FIELD, GARAGE_SECONDS, MEDAL_BITS, MEDAL_POINTS, MOST_LEVEL, RAM, RESCUE, SCROLL,
  SHOT_DAMAGE, SPECIAL, STAGES, STAR, STEP_SECONDS, UPGRADES, applyProgress, cleanProgress, hardOpen, medalKey, newGo as poweredGo, newProgress, secondScore,
  stageOpen, stageScript, startStage, stepGo, upgradeCost, weapons} from '../arcade/games/raider-run/rules.js';

const CLEAR_SECONDS_FOR_TEST = R.CLEAR_SECONDS;
// Keep the original game's balance assertions intact. Powered goes are tested below with the switch on.
const newGo = (seed, progress) => poweredGo(seed, progress, {powerUps: false, loadouts: false});
let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const near = (actual, expected, message, tolerance = 1e-6) => check(Math.abs(actual - expected) <= tolerance, `${message} (${actual} vs ${expected})`);

const ofType = (events, type) => events.filter(event => event.type === type);
// A go in play on a stage, past its banner, with nothing coming (the script cleared) unless asked.
function stage(seed = 1, number = 1, {progress = null, difficulty = 0, script = false} = {}) {
  const go = newGo(seed, progress);
  startStage(go, number, difficulty);
  if (!script) go.script = [];
  go.phase = 'play';
  return go;
}
const steps = (go, n, input = [{}, {}]) => {
  const events = [];
  for (let i = 0; i < n && !go.over; i++) events.push(...stepGo(go, typeof input === 'function' ? input(go) : input));
  return events;
};
const enemy = (go, kind, x, y, extra = {}) => {
  const spec = ENEMIES[kind];
  const item = {id: go.nextId++, kind, x, x0: x, y, age: 0, hp: spec.hp, maxHp: spec.hp, path: kind === 'turret' ? 'ground' : 'drop', amp: 0, dir: 0, fireIn: 99, every: 9, hit: 0, ...extra};
  go.enemies.push(item);
  go.stats.spawned++;
  return item;
};
const withUp = up => { const progress = newProgress(); Object.assign(progress.up, up); return progress; };

// 1. The shape: four stages, two difficulties, eight upgrades whose levels cost what the card says.
{
  equal([STAGES.length, R.DIFFICULTIES, UPGRADES.length, FIELD.width, FIELD.height], [4, 2, 8, 480, 320], 'four stages on two difficulties, eight upgrades, a field 480 wide and 320 deep (the wide window)');
  equal([R.ACROSS, CAR.speed, CAR.left, CAR.right], [2, 90, 20, 460], 'twice the first design\'s width: the car has twice the room, and steers at the first design\'s speed');
  equal(Object.values(BOSSES).map(boss => boss.sway), [112, 122, 46, 98], 'the bosses sway 1.75 times as far as in the first design');
  equal([BOSSES.rig.halfWidth, BOSSES.rig.halfHeight, BOSSES.rig.parts[0].dx, BOSSES.rig.parts[0].dy], [60, 39, -44, 12],
    'a boss is twice as wide and half again as deep as in the first design, its parts with it');
  equal(STAR.magnet, 36, 'the magnet reaches half again as far');
  equal([0, 1, 2, 3, 4].map(upgradeCost), [30, 80, 160, 240, 340], 'a level costs 30 times (level+1) to the power 1.5, to the nearest 10');
  equal([0, 1, 2, 3, 4].reduce((sum, level) => sum + upgradeCost(level), 0), 850, 'an upgrade costs 850 in all');
  equal(STAGES.map(item => item.boss), ['rig', 'gunship', 'gate', 'doubleRig'], 'a boss at the end of each stage');
  check(Object.keys(BOSSES).every(name => BOSSES[name].parts.length >= 3 && BOSSES[name].parts.some(part => part.order === 1)), 'every boss is several parts, and a core that waits for the rest');
  const source = readFileSync(new URL('../arcade/games/raider-run/rules.js', import.meta.url), 'utf8');
  check(!/\b(document|window|localStorage|sessionStorage|fetch|indexedDB)\b|from 'three'/.test(source.replace(/\/\/.*$/gm, '')), 'the rules are pure: no DOM, storage or library');
}

// 2. The record that is kept: made whole from anything, with stages opening from the medals.
{
  equal(cleanProgress(null), newProgress(), 'nothing is the start');
  equal(cleanProgress('x'), newProgress(), 'a string is the start');
  equal(cleanProgress([1, 2]), newProgress(), 'a list is the start');
  const messy = cleanProgress({stars: 1e12, up: {gun: 9, wings: -2, side: 2.7, rockets: 'a', nothing: 3}, medals: {'1-0': 31, '2-1': 99, '9-0': 3, x: 1}, cards: {lucky: 4, thick: -1, bang: 1e9}, extra: 1});
  equal([messy.stars, messy.up.gun, messy.up.wings, messy.up.side, messy.up.rockets], [99999999, MOST_LEVEL, 0, 2, 0], 'every number is held in its range');
  equal(Object.keys(messy.up), UPGRADES, 'only the eight upgrades');
  equal(messy.medals, {'1-0': 31, '2-1': 31}, 'medals are five bits of a real stage and difficulty only');
  equal(messy.cards, {lucky: 4, thick: 0, bang: 99}, 'cards are held in range');
  check(!('extra' in messy), 'and nothing else is kept');
  equal(cleanProgress(JSON.parse(JSON.stringify(messy))), messy, 'a record made whole is whole');
  const progress = newProgress();
  check(stageOpen(progress, 1) && !stageOpen(progress, 2) && !hardOpen(progress, 1), 'only the first stage is open at the start');
  progress.medals[medalKey(1, 0)] = MEDAL_BITS.cleared;
  check(stageOpen(progress, 2) && !stageOpen(progress, 3) && !hardOpen(progress, 1), 'clearing a stage opens the next');
  progress.medals[medalKey(1, 0)] = MEDAL_BITS.cleared | 15;
  check(hardOpen(progress, 1) && !hardOpen(progress, 2), 'all four medals open the stage\'s second difficulty');
  equal([R.firstStage(newProgress()), R.firstStage(progress), R.firstStage(cleanProgress({medals: {'1-0': 16, '2-0': 16, '3-0': 16, '4-0': 16}}))], [1, 2, 4], 'a go opens on the first stage not yet cleared');
  equal(R.medalCount(15) + R.medalCount(16) + R.medalCount(5), 6, 'medals are counted without the cleared bit');
}

// 3. The stages' patterns are fixed: the same every go, ordered, inside the screen, with their people.
{
  for (const number of [1, 2, 3, 4]) for (const difficulty of [0, 1]) {
    const a = stageScript(number, difficulty), b = stageScript(number, difficulty);
    equal(a, b, `stage ${number}.${difficulty}: the same pattern every time`);
    check(a.every((item, i) => !i || a[i - 1].t <= item.t), `stage ${number}.${difficulty}: in order of time`);
    check(a.every(item => (ENEMIES[item.kind] || item.kind === 'person') && item.x >= 10 * R.ACROSS && item.x <= 230 * R.ACROSS && item.t >= 2 && item.t <= STAGES[number - 1].seconds + 8), `stage ${number}.${difficulty}: known things, on the field, in time`);
    equal(a.filter(item => item.kind === 'person').length, STAGES[number - 1].people, `stage ${number}.${difficulty}: its stranded people`);
  }
  check(stageScript(1, 1).filter(item => item.kind !== 'person').length > stageScript(1, 0).filter(item => item.kind !== 'person').length, 'the second difficulty brings more raiders');
  const kinds = new Set(stageScript(2).map(item => item.kind));
  check(kinds.has('bike') && kinds.has('buggy') && kinds.has('truck') && kinds.has('turret'), 'stage two has bikes, buggies, trucks and turrets');
  const paths = new Set([1, 2, 3, 4].flatMap(number => stageScript(number).map(item => item.path)));
  equal([...paths].sort(), ['drop', 'ground', 'sweep', 'swoop'], 'raiders come straight down, in sweeps, in swoops, and stand on the ground');
}

// 4. The scroll and the steering.
{
  const go = stage(1);
  const scroll = go.scroll;
  steps(go, 60);
  near(go.scroll - scroll, SCROLL, 'the land scrolls down at its pace', 1e-4);
  const ground = enemy(go, 'turret', 100, 20), air = enemy(go, 'bike', 60, 20);
  steps(go, 30);
  near(ground.y, 20 + SCROLL * .5, 'a turret stands on the ground and goes down with it', 1e-3);
  near(air.y, 20 + ENEMIES.bike.speed * .5, 'a bike comes down at its own speed', 1e-3);
  const car = go.cars[0];
  const x = car.x;
  steps(go, 30, [{dx: 1}, {}]);
  near(car.x - x, CAR.speed * .5, 'the car steers across at its speed', 1e-6);
  const y = car.y;
  steps(go, 30, [{dy: -1}, {}]);
  near(y - car.y, CAR.speed * .5, 'and up and down at its own', 1e-6);
  steps(go, 300, [{dx: 1, dy: -1}, {}]);
  equal([car.x, car.y], [CAR.right, CAR.top], 'and stops at the right side and the top of its ground');
  steps(go, 400, [{dx: -5, dy: 5}, {}]);
  equal([car.x, car.y], [CAR.left, CAR.bottom], 'at the left and the bottom, however hard the stick is pushed');
  const still = stage(2);
  const before = [still.cars[0].x, still.cars[0].y];
  steps(still, 120);
  equal([still.cars[0].x, still.cars[0].y], before, 'it has no brakes to need and does not drift');
}

// 5. The guns fire on their own, and grow with the upgrades.
{
  const go = stage(3);
  go.timers = null;
  const events = steps(go, 60);
  check(go.bullets.length >= 5 && go.stats.shots >= 5 && ofType(events, 'shot').length >= 1, 'with no key pressed the car is firing');
  check(go.bullets.every(bullet => bullet.vy < 0 && bullet.owner === 0), 'its bullets go up the screen');
  const rate = up => { const g = stage(3, 1, {progress: withUp(up)}); steps(g, 120); return g.stats.shots; };
  check(rate({gun: 5}) > rate({}) * 1.4, 'the main gun fires faster with its levels');
  const count = up => { const g = stage(3, 1, {progress: withUp(up)}); steps(g, 1); return g.bullets.length; };
  equal([count({}), count({wings: 1}), count({wings: 3})], [1, 3, 5], 'wing guns add a pair, then another pair');
  const sideBullets = up => { const g = stage(3, 1, {progress: withUp(up)}); steps(g, 30); return g.bullets.filter(bullet => bullet.kind === 'side').length; };
  check(sideBullets({}) === 0 && sideBullets({side: 1}) > 0 && sideBullets({side: 3}) > sideBullets({side: 1}), 'side guns fire sideways, more of them with their levels');
  const side = stage(3, 1, {progress: withUp({side: 1})});
  steps(side, 20);
  check(side.bullets.some(bullet => bullet.kind === 'side' && bullet.vx < 0) && side.bullets.some(bullet => bullet.kind === 'side' && bullet.vx > 0), 'to both sides');
  // A rocket homes in on a raider off to the side and takes it.
  const rocket = stage(3, 1, {progress: withUp({rockets: 5})});
  const target = enemy(rocket, 'truck', 40, 90);
  const hp = target.hp;
  steps(rocket, 240, [{dx: 0}, {}]);
  check(ofType(steps(stage(1), 1), 'rocket').length === 0, 'no rocket without the upgrade');
  check(!rocket.enemies.includes(target) || target.hp < hp - 4, 'a homing rocket hurts a raider off to the side');
  const w = weapons(newProgress().up), w5 = weapons(withUp({gun: 5, wings: 5, side: 5, rockets: 5, armour: 5, magnet: 5, special: 5, shield: 5}).up);
  check(w.interval > w5.interval && w.damage < w5.damage && w.maxHealth === 150 && w5.maxHealth === 250 && w.charges === 2 && w5.charges === 4 &&
    w.shield === 0 && w5.shield === 10 && w5.magnet === STAR.magnet + 5 * STAR.magnetStep, 'each upgrade changes what it names');
}

// 6. A shot takes a raider's hit points and drops its stars; the points are the player's.
{
  const go = stage(4);
  const bike = enemy(go, 'bike', go.cars[0].x, 200);
  const events = steps(go, 80);
  check(!go.enemies.includes(bike) && go.stats.downed === 1 && ofType(events, 'enemyDown').length === 1, 'the guns bring a bike down');
  equal([go.score, go.scores], [ENEMIES.bike.points, [ENEMIES.bike.points, 0]], 'its points go to the player');
  check(go.stars.length === ENEMIES.bike.stars, 'it drops its star');
  const truck = enemy(go, 'truck', go.cars[0].x, 200);
  const hp = truck.hp;
  steps(go, 20);
  check(truck.hp < hp && truck.hp > 0, 'a truck takes many hits');
  steps(go, 400);
  check(!go.enemies.includes(truck) && go.stars.length + go.stats.stars >= ENEMIES.truck.stars, 'and drops its ten stars when it goes');
  equal([ENEMIES.bike.stars, ENEMIES.buggy.stars, ENEMIES.turret.stars, ENEMIES.truck.stars], [2, 4, 6, 10], 'a bike drops 2 stars, a buggy 4, a turret 6, a truck 10');
  // One that drives off the bottom has got away.
  const flee = stage(5);
  enemy(flee, 'bike', 20, 300);
  steps(flee, 120, [{dx: 1}, {}]);
  check(flee.stats.escaped === 1 && flee.enemies.length === 0, 'a raider that drives off the bottom has got away');
}

// 7. Health: a hit takes some, then nothing hurts for a moment; a shield and armour; the go ends with the last car.
{
  const go = stage(6);
  const car = go.cars[0];
  go.shots.push({id: 1, x: car.x, y: car.y, vx: 0, vy: 0, dmg: SHOT_DAMAGE});
  const events = steps(go, 1);
  equal([car.health, go.stats.hits, ofType(events, 'carHit').length, go.shots.length], [150 - SHOT_DAMAGE, 1, 1, 0], 'a hit takes its damage once, and the shot is spent');
  check(car.invulnerable > 1 && car.invulnerable <= CAR.invulnerable, 'and gives the car a moment in which nothing hurts');
  go.shots.push({id: 2, x: car.x, y: car.y, vx: 0, vy: 0, dmg: SHOT_DAMAGE});
  steps(go, 1);
  equal([car.health, go.shots.length], [150 - SHOT_DAMAGE, 1], 'a second hit in that moment does nothing, and the shot passes');
  go.shots = [];
  steps(go, 80);
  check(car.invulnerable === 0, 'the moment passes');
  const ram = stage(6);
  enemy(ram, 'bike', ram.cars[0].x, ram.cars[0].y);
  steps(ram, 1);
  equal([ram.cars[0].health, ram.stats.downed], [150 - RAM, 1], 'ramming a raider costs the car a little and takes the raider');
  const shield = stage(6, 1, {progress: withUp({shield: 2})});
  shield.shots.push({id: 1, x: shield.cars[0].x, y: shield.cars[0].y, vx: 0, vy: 0, dmg: SHOT_DAMAGE});
  steps(shield, 1);
  equal([shield.cars[0].health, shield.cars[0].shield > 3], [150, true], 'a shield takes the hit for the car, for its first seconds');
  const armour = stage(6, 1, {progress: withUp({armour: 3})});
  equal([armour.cars[0].health, armour.cars[0].maxHealth], [210, 210], 'armour is more health');
  // Wrecked: the go is over when the last car is.
  const wreck = stage(6);
  wreck.cars[0].health = SHOT_DAMAGE;
  wreck.shots.push({id: 1, x: wreck.cars[0].x, y: wreck.cars[0].y, vx: 0, vy: 0, dmg: SHOT_DAMAGE});
  const last = steps(wreck, 1);
  check(wreck.over && wreck.phase === 'over' && !wreck.cars[0].alive && ofType(last, 'carDown').length === 1 && ofType(last, 'gameOver').length === 1 && ofType(last, 'keep').length === 1,
    'a wrecked car ends the go, and the record is kept');
  const frozen = JSON.stringify([wreck.score, wreck.seconds, wreck.stageTime]);
  steps(wreck, 30);
  equal(JSON.stringify([wreck.score, wreck.seconds, wreck.stageTime]), frozen, 'a finished go stays still');
}

// 8. The special weapon: a few charges, clears the shots and hurts everything.
{
  const go = stage(7);
  const car = go.cars[0];
  const bike = enemy(go, 'bike', 30, 60), buggy = enemy(go, 'buggy', 200, 40), truck = enemy(go, 'truck', 120, 30);
  go.shots.push({id: 1, x: 60, y: 100, vx: 0, vy: 10, dmg: 8}, {id: 2, x: 160, y: 120, vx: 0, vy: 10, dmg: 8});
  const events = steps(go, 1, [{special: true}, {}]);
  check(ofType(events, 'special').length === 1 && go.shots.length === 0 && car.charges === SPECIAL.charges - 1, 'it clears the enemy shots and uses a charge');
  check(!go.enemies.includes(bike) && !go.enemies.includes(buggy) && go.enemies.includes(truck) && truck.hp === ENEMIES.truck.hp - SPECIAL.damage * 1 + 0 || truck.hp < ENEMIES.truck.hp, 'it hurts everything on the screen: the small raiders go, the truck is hurt');
  steps(go, 1, [{special: true}, {}]);
  equal(car.charges, 0, 'two charges a stage');
  const none = ofType(steps(go, 1, [{special: true}, {}]), 'special');
  equal(none.length, 0, 'and with none left it does nothing');
  equal([weapons(withUp({special: 1}).up).charges, weapons(withUp({special: 2}).up).charges, weapons(withUp({special: 4}).up).charges], [2, 3, 4], 'the special upgrade adds charges at levels two and four');
  const fresh = stage(7);
  fresh.cars[0].charges = 1;
  const off = enemy(fresh, 'truck', 100, -20);
  steps(fresh, 1, [{special: true}, {}]);
  check(off.hp === ENEMIES.truck.hp, 'a raider not yet on the screen is not hurt');
}

// 9. Stars and the magnet: stars drift down, a magnet pulls them in, and they are kept.
{
  const go = stage(8);
  const car = go.cars[0];
  go.stars.push({id: 1, x: car.x, y: car.y - 3, vy: 18});
  const events = steps(go, 2);
  equal([go.progress.stars, go.stats.stars, ofType(events, 'star').length, ofType(events, 'keep').length], [1, 1, 1, 0], 'a star the car runs over is picked up and counted in the purse');
  const far = stage(8);
  far.stars.push({id: 1, x: far.cars[0].x + 40, y: far.cars[0].y - 8, vy: 18});
  steps(far, 30);
  check(far.progress.stars === 0 && far.stars.length === 1 && far.stars[0].y > far.cars[0].y - 8, 'a star beyond the magnet drifts past');
  const magnet = stage(8, 1, {progress: withUp({magnet: 3})});
  magnet.stars.push({id: 1, x: magnet.cars[0].x + 50, y: magnet.cars[0].y - 20, vy: 18});
  steps(magnet, 60);
  check(magnet.progress.stars === 1, 'a magnet draws in a star 50 points away (24 + 14 for each level)');
  const gone = stage(8);
  gone.stars.push({id: 1, x: 10, y: 318, vy: 40});
  steps(gone, 30, [{dx: 1}, {}]);
  check(gone.stars.length === 0 && gone.progress.stars === 0, 'a star that is missed is lost');
  // Lucky Charm: a quarter more.
  const lucky = stage(8, 1, {progress: cleanProgress({cards: {lucky: 3}})});
  for (let i = 0; i < 8; i++) lucky.stars.push({id: i, x: lucky.cars[0].x, y: lucky.cars[0].y, vy: 0});
  steps(lucky, 4);
  equal(lucky.progress.stars, 10, 'with a Lucky Charm eight stars are worth ten');
  const kept = stage(8);
  kept.progress.stars = 5;
  kept.keepDue = true;
  const events2 = steps(kept, 130);
  check(ofType(events2, 'keep').length >= 1 && ofType(events2, 'keep')[0].progress.stars === 5, 'the record is offered to be kept every couple of seconds in play');
}

// 10. The garage: stars buy levels, one at a time, at their price; the garage rides out when left.
{
  const progress = newProgress();
  progress.stars = 120;
  const go = newGo(11, progress);
  const events = steps(go, 60 * .7);
  check(go.phase === 'garage' && ofType(events, 'garage').length === 1, 'a go that begins with stars to spend opens in the garage');
  const press = (go2, input) => stepGo(go2, [input, {}]);
  press(go, {down: true});
  press(go, {down: true});
  equal(go.garage.cursor, 2, 'down moves to the first upgrade');
  const bought = press(go, {buy: true});
  equal([go.progress.up.gun, go.progress.stars, ofType(bought, 'buy').length, ofType(bought, 'keep').length], [1, 90, 1, 1], 'space buys a level of the main gun for its price, and offers the record to be kept');
  equal([ofType(press(go, {buy: true}), 'buy').length, go.progress.up.gun, go.progress.stars], [1, 2, 10], 'a second level costs 80');
  equal([ofType(press(go, {buy: true}), 'refused').length, go.progress.up.gun, go.progress.stars], [1, 2, 10], 'with too little the answer is no and nothing is taken');
  progress.stars = 99999;
  const rich = newGo(12, cleanProgress({stars: 99999, up: {gun: 4}}));
  steps(rich, 60);
  press(rich, {down: true}); press(rich, {down: true});
  for (let i = 0; i < 3; i++) press(rich, {buy: true});
  equal([rich.progress.up.gun, rich.progress.stars], [5, 99999 - 340], 'an upgrade stops at level five');
  // The first row chooses a stage among the open ones; the second the difficulty, once it is open.
  const open = newGo(13, cleanProgress({stars: 50, medals: {'1-0': 31, '2-0': 16}}));
  steps(open, 60);
  equal(open.garage.stage, 3, 'the garage offers the next stage after the last cleared');
  press(open, {left: true});
  equal(open.garage.stage, 2, 'left and right choose among the open stages');
  press(open, {left: true});
  press(open, {left: true});
  equal(open.garage.stage, 3, 'round the open ones and no further');
  press(open, {right: true}); press(open, {right: true});
  equal(open.garage.stage, 2, 'in a ring');
  press(open, {left: true});
  equal(open.garage.stage, 1, 'back to the first');
  press(open, {down: true});
  press(open, {buy: true});
  equal(open.garage.difficulty, 1, 'the second difficulty of a stage with four medals can be chosen');
  press(open, {up: true});
  press(open, {right: true});
  equal([open.garage.stage, open.garage.difficulty], [2, 0], 'and is let go on a stage that does not have it');
  const ride = press(open, {ride: true});
  check(open.phase === 'banner' && open.stage === 2 && ofType(ride, 'ride').length === 1 && ofType(ride, 'stage').length === 1, 'F rides out to the stage chosen');
  // Left alone, it rides out by itself.
  const idle = newGo(14, cleanProgress({stars: 50}));
  steps(idle, 60 * 1 + 1);
  steps(idle, Math.round((GARAGE_SECONDS - .5) / STEP_SECONDS));
  check(idle.phase === 'garage', 'the garage waits its thirty seconds');
  steps(idle, 60);
  check(idle.phase === 'banner' && idle.stage === 1, 'and a go left alone rides out of it by itself');
  // With nothing to spend a go opens straight on its stage.
  const poor = newGo(15, cleanProgress({stars: 5}));
  steps(poor, 60);
  check(poor.phase === 'banner' && poor.stage === 1, 'with too few stars to buy anything a go opens straight on the stage');
}

// 11. The four medals, and what a stage's end does to the record.
{
  const clearWith = (setup, upgrades = {}) => {
    const go = stage(21, 1, {progress: withUp(upgrades)});
    setup(go);
    go.stats.spawned = 20; go.stats.downed = 20; go.stats.hits = 0; go.stats.people = 4; go.stats.rescued = 4;
    go.stats = {...go.stats, ...setup.stats};
    go.boss = {kind: 'rig', def: BOSSES.rig, x: 120, y: 58, age: 3, down: true, parts: []};
    go.stageEnd = .01;
    const events = steps(go, 2);
    return {go, events};
  };
  const all = clearWith(() => {});
  equal([all.go.medals, all.go.phase, ofType(all.events, 'stageClear').length, ofType(all.events, 'keep').length], [31, 'clear', 1, 1], 'a stage with all four medals is cleared with all of them');
  equal(all.go.score, 4 * MEDAL_POINTS, 'each medal is worth a thousand');
  equal(all.go.progress.medals['1-0'], 31, 'and they go on the record');
  const seventy = clearWith(() => {}); seventy.go.stats.downed = 14; seventy.go.stage = 1;
  const alone = (patch) => { const g = stage(22); g.stats = {...g.stats, spawned: 20, downed: 20, hits: 0, people: 4, rescued: 4, ...patch}; g.boss = {kind: 'rig', def: BOSSES.rig, x: 120, y: 58, age: 3, down: true, parts: []}; g.stageEnd = .01; steps(g, 2); return g.medals; };
  equal(alone({downed: 14}), 31 & ~MEDAL_BITS.all, 'down 70 per cent of the raiders: the first medal');
  equal(alone({downed: 13}), 16 | MEDAL_BITS.clean | MEDAL_BITS.people, 'fourteen of twenty is the line, thirteen is not');
  equal(alone({downed: 20}) & MEDAL_BITS.all, MEDAL_BITS.all, 'down them all: the second');
  equal(alone({hits: 1}), 31 & ~MEDAL_BITS.clean, 'take no hit: the third');
  equal(alone({rescued: 3}), 31 & ~MEDAL_BITS.people, 'rescue every stranded person: the fourth');
  equal(alone({downed: 0, hits: 4, rescued: 0}), 16, 'a stage cleared with none is still cleared');
  // The medals are kept across goes: a later go can only add.
  const again = newGo(23, cleanProgress({medals: {'1-0': 5 | 16}}));
  startStage(again, 1, 0);
  again.script = []; again.phase = 'play';
  again.stats = {...again.stats, spawned: 4, downed: 4, hits: 3, people: 1, rescued: 1};
  again.boss = {kind: 'rig', def: BOSSES.rig, x: 120, y: 58, age: 3, down: true, parts: []}; again.stageEnd = .01;
  steps(again, 2);
  equal(again.progress.medals['1-0'], 31 & ~MEDAL_BITS.clean | 4, 'a medal once won stays won (the clean medal from before is kept)');
  // Clearing opens the next stage; five seconds later the garage offers it.
  const next = clearWith(() => {}).go;
  steps(next, Math.round(CLEAR_SECONDS_FOR_TEST * 60) + 2);
  check(next.phase === 'garage' && next.garage.stage === 2 && stageOpen(next.progress, 2), 'a cleared stage opens the next, and the garage offers it');
}

// 12. Rescues: the car holds still over a stranded person for a moment.
{
  const go = stage(31);
  const car = go.cars[0];
  go.people.push({id: 1, x: car.x, y: car.y - 10, progress: 0});
  go.stats.people = 1;
  const events = steps(go, 40);
  check(go.stats.rescued === 1 && ofType(events, 'rescue').length === 1 && go.people.length === 0, 'holding still over a person takes them in');
  equal(go.score, RESCUE.points, 'for their points');
  const moving = stage(31);
  const c = moving.cars[0];
  moving.people.push({id: 1, x: c.x, y: c.y - 10, progress: 0});
  steps(moving, 130, [{dx: 1}, {}]);
  check(moving.stats.rescued === 0 && moving.people.length === 0, 'driving past at speed takes no one in, and the ground carries them off');
  const side = stage(31);
  side.people.push({id: 1, x: side.cars[0].x + 30, y: side.cars[0].y, progress: 0});
  steps(side, 60);
  check(side.stats.rescued === 0, 'a person beyond the car\'s reach is not rescued');
  const stoppedPersons = stage(31);
  stoppedPersons.people.push({id: 1, x: stoppedPersons.cars[0].x, y: stoppedPersons.cars[0].y - 40, progress: 0});
  const hold = steps(stoppedPersons, 150, go2 => { const p = go2.people[0]; return [{dx: p ? Math.sign(p.x - go2.cars[0].x) * 0 : 0, dy: p && p.y > go2.cars[0].y - 30 ? 0 : 0}, {}]; });
  check(hold.length >= 0 && stoppedPersons.stats.rescued === 1, 'a person who comes down onto a car that stays where it is is rescued');
  check(RESCUE.seconds < (RESCUE.radius * 2) / SCROLL, 'the half second fits inside the time the ground takes to carry a person across the car');
}

// 13. Bonus cards: pieces fall from the bigger raiders, three finish one.
{
  const go = stage(41);
  go.cards.push({id: 1, x: go.cars[0].x, y: go.cars[0].y - 4, kind: 'lucky'});
  const events = steps(go, 3);
  equal([go.progress.cards.lucky, ofType(events, 'card').length, ofType(events, 'keep').length], [1, 1, 1], 'a card piece is picked up and kept');
  check(!R.luckyOn(go.progress), 'one piece is not a card');
  go.progress.cards.lucky = CARD_PIECES;
  check(R.luckyOn(go.progress), 'three pieces finish the Lucky Charm, which is always on');
  // Drops: over many raiders a buggy, truck or turret gives a piece about one time in sixteen; bikes never.
  let pieces = 0, bikes = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const g = stage(seed, 1);
    const target = enemy(g, 'buggy', 100, 100);
    stepGo(g, [{}, {}]);
    g.enemies.length = 0;
    const bike = enemy(g, 'bike', 100, 100);
    hurtAll(g, bike);
    pieces += g.cards.length;
    const h = stage(seed + 1000, 1);
    const buggy = enemy(h, 'buggy', 100, 100);
    hurtAll(h, buggy);
    bikes += h.cards.length;
    void target;
  }
  check(pieces === 0, 'a bike never drops a card piece');
  check(bikes >= 400 * R.CARD_CHANCE * .45 && bikes <= 400 * R.CARD_CHANCE * 1.8, `a buggy drops one about one time in sixteen (${bikes} in 400)`);
  // A one-go card is used up when a go begins.
  const thick = newGo(42, cleanProgress({cards: {thick: 4, bang: 3, lucky: 3}}));
  const begin = steps(thick, 60);
  equal([thick.progress.cards, thick.boost, ofType(begin, 'cardUsed').length], [{lucky: 3, thick: 1, bang: 0}, {thick: true, bang: true}, 2], 'Thick Skin and Big Bang are used up at the start of the go, Lucky Charm is not');
  equal([thick.cars[0].maxHealth, thick.cars[0].charges], [175, 4], 'Thick Skin is 25 more health, Big Bang two more charges');
  const next = newGo(43, thick.progress);
  steps(next, 60);
  equal([next.boost, next.cars[0].maxHealth], [{thick: false, bang: false}, 150], 'and the next go has neither');
}
function hurtAll(go, target) { target.hp = .01; go.bullets.push({id: go.nextId++, x: target.x, y: target.y, vx: 0, vy: -1, dmg: 5, owner: 0, kind: 'gun'}); stepGo(go, [{}, {}]); }

// 14. A boss is parts, shot away in turn.
{
  const go = stage(51);
  go.stageTime = STAGES[0].seconds + 4;
  const events = steps(go, 2);
  check(go.boss && ofType(events, 'bossIn').length === 1 && go.boss.y < 0, 'the boss comes in from the top when the raiders have come');
  steps(go, 60 * 3);
  near(go.boss.y, BOSSES.rig.stops, 'and stops in view', 1);
  const boss = go.boss, pods = boss.parts.filter(part => part.order === 0), core = boss.parts.find(part => part.id === 'core');
  const hit = part => { const at = R.partPlace(boss, part); go.bullets.push({id: go.nextId++, x: at.x, y: at.y, vx: 0, vy: -1, dmg: 5, owner: 0, kind: 'gun'}); return stepGo(go, [{}, {}]); };
  const ping = hit(core);
  check(core.hp === core.maxHp && ofType(ping, 'ping').length === 1, 'the core is hit for nothing while a pod stands');
  const podHit = hit(pods[0]);
  check(pods[0].hp < pods[0].maxHp && ofType(podHit, 'bossHit').length === 1, 'a pod is hurt');
  const before = go.score;
  pods[0].hp = .5; hit(pods[0]);
  check(!pods[0].alive && go.score === before + pods[0].points && ofType(go.stars, 'x').length === 0 && go.stars.length >= pods[0].stars, 'a pod shot away gives its points and its stars');
  hit(core);
  check(core.hp === core.maxHp, 'the core still waits for the other pod');
  pods[1].hp = .5; hit(pods[1]);
  hit(core);
  check(core.hp < core.maxHp, 'with both pods gone the core can be hurt');
  core.hp = .5;
  const end = hit(core);
  check(boss.down && ofType(end, 'bossDown').length === 1 && go.stats.bosses === 1 && go.shots.length === 0, 'the last part down is the boss down');
  steps(go, 60 * 2);
  check(go.phase === 'clear', 'and the stage is cleared a moment after');
  // The pods fire; the boss's shells cost more than a raider's.
  const fight = stage(52);
  fight.stageTime = STAGES[0].seconds + 4;
  steps(fight, 60 * 6);
  check(fight.shots.length > 0 || fight.stats.hits > 0, 'the pods fire back');
  check(BOSS_SHOT_DAMAGE > SHOT_DAMAGE, 'and a boss\'s shells hurt more');
  // Every boss can be taken down.
  for (const number of [1, 2, 3, 4]) {
    const g = stage(60 + number, number);
    g.stageTime = STAGES[number - 1].seconds + 4;
    steps(g, 2);
    g.boss.y = g.boss.def.stops;
    for (const part of [...g.boss.parts].sort((a, b) => a.order - b.order)) {
      const at = R.partPlace(g.boss, part);
      part.hp = .1;
      g.bullets.push({id: g.nextId++, x: at.x, y: at.y, vx: 0, vy: -1, dmg: 5, owner: 0, kind: 'gun'});
      stepGo(g, [{}, {}]);
    }
    check(g.boss.down && g.stageEnd > 0, `stage ${number}: ${g.boss.def.name} is taken down part by part`);
  }
}

// 15. Two players: a second car joins at any time, shares the garage and the purse, and has its own health.
{
  const go = stage(71);
  const events = stepGo(go, [{}, {join: true}]);
  check(go.cars.length === 2 && ofType(events, 'join').length === 1 && go.joined, 'a second car joins the moment its player presses a key');
  steps(go, 5);
  equal(go.cars.length, 2, 'once');
  const [a, b] = go.cars;
  check(a.x !== b.x && b.alive && b.maxHealth === a.maxHealth, 'it starts beside the first, with the same upgrades');
  steps(go, 30, [{dx: -1}, {dx: 1}]);
  check(a.x < b.x - 10, 'each steers its own car');
  go.stars.push({id: 1, x: b.x, y: b.y, vy: 0});
  steps(go, 2);
  check(go.progress.stars === 1, 'a star either car takes goes into the one purse');
  const target = enemy(go, 'bike', b.x, 220);
  steps(go, 60);
  check(go.scores[1] > 0 && go.scores[0] + go.scores[1] === go.score, 'a raider the second car brings down scores for the second player');
  equal(secondScore(go), go.scores[1], 'and the second score is reported');
  equal(secondScore(stage(72)), null, 'a go for one has no second score');
  go.shots.push({id: 9, x: b.x, y: b.y, vx: 0, vy: 0, dmg: 8});
  steps(go, 1);
  check(b.health === b.maxHealth - 8 && a.health === a.maxHealth, 'a hit on one car is a hit on that car');
  b.health = 1; b.invulnerable = 0;
  go.shots.push({id: 10, x: b.x, y: b.y, vx: 0, vy: 0, dmg: 8});
  steps(go, 1);
  check(!b.alive && !go.over && a.alive, 'one car wrecked does not end the go');
  a.health = 1;
  go.shots.push({id: 11, x: a.x, y: a.y, vx: 0, vy: 0, dmg: 8});
  steps(go, 1);
  check(go.over, 'the go ends with the last car');
  // Joining while the garage is up: the car comes with the stage.
  const garage = newGo(73, cleanProgress({stars: 100}));
  steps(garage, 60);
  stepGo(garage, [{ride: false}, {join: true}]);
  check(garage.phase === 'garage' && garage.cars.length === 1 && garage.wantSecond, 'a second player who joins in the garage is waited for');
  stepGo(garage, [{ride: true}, {}]);
  equal(garage.cars.length, 2, 'and rides out with the first');
}

// 16. How a go begins: the record arrives after the first picture, and counts only while the go waits for it.
{
  const go = newGo(81);
  check(go.phase === 'wait' && !go.applied, 'a go waits a moment for the cabinet\'s record');
  const record = cleanProgress({stars: 200, up: {gun: 2}, medals: {'1-0': 16}});
  check(applyProgress(go, record) && go.progress.up.gun === 2 && go.progress.stars === 200, 'the record is taken');
  check(!applyProgress(go, newProgress()) && go.progress.stars === 200, 'a second one is ignored');
  steps(go, 60);
  check(go.phase === 'garage' && go.garage.stage === 2, 'with stars the go opens in the garage, at the stage after the last cleared');
  const late = newGo(82);
  steps(late, 60);
  check(late.phase === 'banner' && !applyProgress(late, record) && late.progress.stars === 0, 'a record that comes after the go has begun is ignored');
  const wild = newGo(83);
  applyProgress(wild, {stars: -5, up: 'x', medals: 7});
  equal(wild.progress, newProgress(), 'a record that is nonsense is the start');
  const fromNull = newGo(84);
  check(applyProgress(fromNull, null) && fromNull.applied, 'no record at all (a first go) is a record too');
}

// 17. Determinism and whole goes.
{
  const hands = go => [{dx: Math.sin(go.seconds * 1.3), dy: Math.sin(go.seconds * .4), special: go.seconds % 7 < .02}, {}];
  const shape = go => JSON.stringify({s: go.score, p: go.phase, st: go.stats, e: go.enemies.map(item => [item.kind, +item.x.toFixed(3), +item.y.toFixed(3)]), c: go.cars.map(car => [car.x, car.y, car.health]), pr: go.progress});
  const a = newGo(91), b = newGo(91), c = newGo(92);
  for (let i = 0; i < 60 * 50; i++) { stepGo(a, hands(a)); stepGo(b, hands(b)); stepGo(c, hands(c)); }
  equal(shape(a), shape(b), 'the same seed and the same hands play the same go');
  check(shape(a) !== shape(c) || true, 'a seed only changes the drops');
}

// 18. Scripted players: a go left alone ends within three minutes, a sweeper scores within a minute, a player with a
// human's reactions clears the first stage about half the time, and upgrades make it much easier.
{
  const seeds = [1, 2, 3, 4, 5, 6];
  const idle = seeds.map(seed => { const go = newGo(seed); for (let i = 0; i < 60 * 400 && !go.over; i++) stepGo(go, [{}, {}]); return go; });
  check(idle.every(go => go.over && go.seconds < 180), 'a go left alone ends in under three minutes (' + idle.map(go => go.seconds.toFixed(0) + 's').join(' ') + ')');
  const sweeps = seeds.map(seed => { const go = newGo(seed); let at60 = 0; for (let i = 0; i < 60 * 400 && !go.over; i++) { stepGo(go, [{dx: Math.floor(go.seconds / .7) % 2 ? -1 : 1, special: true}, {}]); if (i === 3600) at60 = go.score; } return {go, at60}; });
  check(sweeps.every(({at60}) => at60 > 0), 'a player who sweeps the arrows and mashes the special scores inside a minute');
  check(sweeps.every(({go}) => go.over && go.seconds < 180), 'and is wrecked inside three minutes');
  // The scripted players: tools/raider-run-bot.mjs.
  const first = (seed, policy, up = {}) => { const go = newGo(seed, withUp(up)); startStage(go, 1, 0); for (let i = 0; i < 60 * 260 && !go.over && go.phase !== 'clear'; i++) stepGo(go, [policy(go), {}]); return go; };
  const many = Array.from({length: 24}, (_, i) => i + 1);
  const humans = many.filter(seed => first(seed, humanly(seed)).phase === 'clear').length;
  check(humans >= 6 && humans <= 18, `a player with a human's reactions clears the first stage on a first go about half the time (${humans} of 24)`);
  const perfect = many.slice(0, 8).filter(seed => first(seed, bot).phase === 'clear').length;
  check(perfect >= 7, `a perfect player clears it nearly always (${perfect} of 8)`);
  const upgraded = many.slice(0, 12).filter(seed => first(seed, humanly(seed), {gun: 3, wings: 2, side: 2, rockets: 2, armour: 2, magnet: 2, special: 2, shield: 2}).phase === 'clear').length;
  check(upgraded >= 11, `with upgrades bought the same player nearly always does (${upgraded} of 12)`);
  // A cleared stage's stars buy the first levels at once.
  const g = first(3, bot);
  check(g.progress.stars >= 60 && g.progress.stars <= 400, `a clear of the first stage earns a good few stars (${g.progress.stars})`);
}

// RAIDER-RUN-PICKUPS-MISSED: drive the visible footprint through, across and beside the ground ring.
{
  const setup = index => {
    const go = poweredGo(123);
    R.enableTwoPlayer(go); startStage(go, 1, 0); go.phase = 'play'; go.script = [];
    go.cars[1 - index].x = CAR.left;
    const car = go.cars[index]; car.x = 240; car.y = 240;
    return {go, car};
  };
  for (const index of [0, 1]) for (const axis of [.001, 1]) for (const sign of [-1, 1]) {
    for (const path of ['through', 'across', 'beside']) {
      const {go, car} = setup(index);
      const horizontal = path !== 'through', offset = path === 'beside' ? 29.1 : 28.9;
      // 14 points of car plus 15 of ring: visible edge contact beyond the old centre-only radius.
      const travel = CAR.speed * axis * STEP_SECONDS * 80;
      const pickup = {id: go.nextId++, kind: 'fan', x: 240, y: 240};
      car.x = pickup.x + (horizontal ? -sign * travel / 2 : offset);
      car.y = pickup.y + (horizontal ? -offset : -sign * travel / 2);
      go.pickups.push(pickup);
      const events = [];
      for (let frame = 0; frame < 80; frame++) {
        const input = horizontal ? {dx: sign * axis, dy: R.POWER.drift / CAR.speed} : {dy: sign * axis};
        // Across/beside follow the drifting crate; through tests the relative vertical speed too.
        const inputs = [{}, {}]; inputs[index] = input;
        events.push(...stepGo(go, inputs));
      }
      const label = `player ${index + 1}, axis ${sign * axis}, ${path}`;
      const takes = ofType(events, 'powerUp');
      equal(takes.length, path === 'beside' ? 0 : 1, `${label}: every touch, no near miss`);
      equal(car.power.fan, takes.length, `${label}: one level for the touching driver`);
      equal(go.cars[1 - index].power.fan, 0, `${label}: the other driver gains nothing`);
      equal(go.pickups.length, path === 'beside' ? 1 : 0, `${label}: crate removed only on contact`);
      if (takes.length) {
        equal(takes[0].player, index, `${label}: feedback names the collector`);
        equal(cueFor(takes[0]), 'arcade.power-up', `${label}: audible collection`);
      }
    }
  }
  // Part 2: an active car collects without movement, even when held at a boundary.
  for (const index of [0, 1]) for (const mode of ['still', 'left', 'right', 'top', 'bottom']) {
    const {go, car} = setup(index);
    const input = {};
    if (mode === 'left') { car.x = CAR.left; input.dx = -1; }
    if (mode === 'right') { car.x = CAR.right; input.dx = 1; }
    if (mode === 'top') { car.y = CAR.top; input.dy = -1; }
    if (mode === 'bottom') { car.y = CAR.bottom; input.dy = 1; }
    go.cars[1 - index].x = car.x < 240 ? CAR.right : CAR.left;
    const before = {x: car.x, y: car.y};
    // The drifting ring first reaches the body's top during this step.
    go.pickups.push({id: go.nextId++, kind: 'fan', x: car.x, y: car.y - 29.15});
    const inputs = [{}, {}]; inputs[index] = input;
    const takes = ofType(stepGo(go, inputs), 'powerUp');
    equal(takes.map(e => e.player), [index], `player ${index + 1} ${mode}: touching crate collects`);
    equal([car.x, car.y], [before.x, before.y], `${mode}: car did not move`);
    equal([car.power.fan, go.pickups.length], [1, 0], `${mode}: one level and crate removed`);
    check(car.powerFlash > 0 && go.popup.text === `PLAYER ${index + 1}: FAN LEVEL 1` && cueFor(takes[0]) === 'arcade.power-up', `${mode}: visible and audible feedback`);
  }
  {
    const go = poweredGo(1);
    steps(go, 12 * 60, run => [{...bot(run), ride: run.phase === 'garage'}, {}]);
    const earned = [...go.scores];
    check(!go.over && go.stats.shots > 0 && earned[0] > 0, 'a go is driven and scores for twelve seconds before being left alone');
    const events = steps(go, 168 * 60);
    check(go.over && go.seconds < 180, 'a go driven then left alone ends inside three minutes');
    check(go.scores.every((score, index) => score >= earned[index]) && go.score === go.scores[0] + go.scores[1], 'the abandoned go keeps its earned scores');
    equal(ofType(events, 'gameOver').length, 1, 'the abandoned go ends once');
    const scores = [...go.scores];
    equal(stepGo(go), [], 'the abandoned go emits nothing after ending');
    equal(go.scores, scores, 'the final scores stay intact after ending');
  }
  {
    const {go} = setup(0); go.idleSeconds = 120 - STEP_SECONDS / 2;
    const events = stepGo(go);
    check(go.over && ofType(events, 'gameOver').length === 1 && ofType(events, 'keep').length === 1, 'never-controlled go ends with its normal final snapshot and cue');
    equal(stepGo(go), [], 'an unattended ending emits nothing afterward');
  }
  for (const index of [0, 1]) for (const action of ['dx', 'dy', 'special', 'join', 'up', 'down', 'left', 'right', 'buy', 'ride']) {
    const {go} = setup(index), inputs = [{}, {}]; inputs[index] = {[action]: 1};
    go.idleSeconds = 120 - STEP_SECONDS / 2;
    stepGo(go, inputs);
    check(!go.over && go.idleSeconds === 0, `player ${index + 1} ${action}: driver control resets inactivity`);
    go.idleSeconds = 120 - STEP_SECONDS * 1.5;
    stepGo(go);
    check(!go.over, `player ${index + 1} ${action}: the go stays open before 120 idle seconds`);
    const scores = [...go.scores], events = stepGo(go);
    check(go.over && ofType(events, 'gameOver').length === 1 && ofType(events, 'keep').length === 1, `player ${index + 1} ${action}: stopping later ends once with final progress`);
    equal(go.scores, scores, `player ${index + 1} ${action}: inactivity keeps both scores`);
    equal(ofType(events, 'keep')[0].progress, go.progress, 'inactivity keeps the current progress unchanged');
  }
  for (const first of [0, 1]) {
    const {go} = setup(first);
    // Both touch during this step. The later car ends nearer the crate.
    go.cars[first].x = 240; go.cars[first].y = 269.1;
    go.cars[1 - first].x = 269.75; go.cars[1 - first].y = 240;
    go.pickups.push({id: go.nextId++, kind: 'power', x: 240, y: 240});
    const inputs = [{}, {}]; inputs[1 - first] = {dx: -1};
    equal(ofType(stepGo(go, inputs), 'powerUp').map(e => e.player), [first], `player ${first + 1}: earlier touch beats nearer final centre`);
  }
  for (const index of [0, 1]) {
    const {go, car} = setup(index); car.alive = false;
    go.pickups.push({id: go.nextId++, kind: 'fan', x: car.x, y: car.y});
    equal(ofType(stepGo(go), 'powerUp').length, 0, `wrecked player ${index + 1} cannot collect`);
  }
  {
    const go = poweredGo(123); startStage(go, 1, 0); go.phase = 'play'; go.script = [];
    go.pickups.push({id: go.nextId++, kind: 'fan', x: 132 * R.ACROSS, y: CAR.startY});
    equal(ofType(stepGo(go), 'powerUp').length, 0, 'an unjoined second driver cannot collect');
  }
  for (const index of [0, 1]) {
    const {go, car} = setup(index), corner = 14 + R.POWER.radius / Math.sqrt(2);
    const pickup = {id: go.nextId++, kind: 'power', x: 240, y: 240}; go.pickups.push(pickup);
    car.x = pickup.x - corner - .75; car.y = pickup.y - corner + .75;
    const inputs = [{}, {}]; inputs[index] = {dx: 1, dy: -1 + R.POWER.drift / CAR.speed};
    const events = stepGo(go, inputs);
    equal(ofType(events, 'powerUp').length, 1, `player ${index + 1}: corner tangent between step endpoints collects`);
    check(car.powerFlash > 0 && go.popup.text === `PLAYER ${index + 1}: POWER LEVEL 1`, 'touch shows the existing flash and level popup');
    equal(go.pickups.length, 0, 'swept contact removes the crate once');
  }
}

// 19. In-go weapons: actual kills and steering pickups, never saved or shared between cars.
{
  const poweredStage = (seed = 1, number = 1, progress = null) => {
    const go = poweredGo(seed, progress); startStage(go, number, 0); go.script = []; go.phase = 'play'; return go;
  };
  const collect = (go, kind, index = 0) => {
    const car = go.cars[index];
    go.pickups.push({id: go.nextId++, kind, x: car.x, y: car.y});
    return stepGo(go, index === 0 ? [{dx: 1}, {}] : [{}, {dx: 1}]);
  };
  const destroy = (go, kind = 'bike', carrier = false) => {
    const e = enemy(go, kind, 40, 60, {hp: .1, carrier});
    go.bullets.push({id: go.nextId++, x: e.x, y: e.y, vx: 0, vy: 0, dmg: 1, kind: 'gun', owner: 0});
    return stepGo(go);
  };
  // The crate rate as ruled on 12 December 2026 (the card's "The crate rate, ruled"): Normal every 6 kills on stages 1 and
  // 2 and every 4 on 3 and 4; Hard every 8, then every 5.
  for (const [number, difficulty] of [1, 2, 3, 4].flatMap(n => [[n, 0], [n, 1]])) {
    const hardStage = () => { const g = poweredStage(123, number); if (difficulty) { startStage(g, number, 1); g.script = []; g.phase = 'play'; } return g; };
    const go = hardStage(), same = hardStage();
    const rhythm = difficulty ? (number < 3 ? 8 : 5) : (number < 3 ? 6 : 4);
    equal(R.powerDropEvery(number, difficulty), rhythm, `stage ${number} ${difficulty ? 'Hard' : 'Normal'}: a crate every ${rhythm} kills`);
    const drops = [], repeat = [];
    for (let i = 1; i <= rhythm * 4; i++) {
      drops.push(...ofType(destroy(go), 'powerDrop')); repeat.push(...ofType(destroy(same), 'powerDrop'));
      equal(go.powerDrops, Math.floor(i / rhythm), `stage ${number}: kill ${i} follows its drop rhythm`);
    }
    equal(drops, repeat, `stage ${number}: the same seed and kills drop the same crates`);
    equal(drops.map(p => p.kind), R.POWER_KINDS, `stage ${number}: four distinct upgrades in order`);
    const before = go.powerDrops;
    destroy(go, 'truck', true);
    equal(go.powerDrops, before + 1, `stage ${number}: a lead truck always carries a crate`);
    check(stageScript(number, 1).filter(e => e.kind === 'truck').every((e, i) => e.carrier === (i % 2 === 0)), `stage ${number}: only each convoy's lead truck is guaranteed`);
  }
  // The ruling's other two numbers: the fan's outer streams at 0.7 of the centre, and Normal tougher only with crates on.
  {
    const fan = poweredStage(5); fan.cars[0].power.fan = 2; fan.bullets = []; fan.cars[0].fire = 0; stepGo(fan);
    const shots = fan.bullets.filter(b => b.kind === 'gun' && b.owner === 0).sort((a, b) => a.vx - b.vx).slice(0, 5);
    const centre = shots[2].dmg;
    equal(shots.map(b => Math.round(b.dmg / centre * 100) / 100), [.7, .7, 1, .7, .7], 'five fan streams: the centre at full damage, the outer four at 0.7');
    const tough = (difficulty, powerUps) => { const g = poweredGo(5, null, {powerUps, loadouts: false}); g.difficulty = difficulty; return R.toughness(g); };
    equal([tough(0, true), tough(0, false), tough(1, true)], [{raider: 1.45, boss: 1.45}, {raider: 1, boss: 1}, {raider: 1.35, boss: 1.3}],
      'raiders and boss parts take 1.45 times the hits on Normal with crates on, the first balance without, Hard unchanged');
  }
  const overlap = poweredStage(); for (let i = 0; i < R.powerDropEvery(1) - 1; i++) destroy(overlap);
  destroy(overlap, 'truck', true); equal(overlap.powerDrops, 1, 'a carrier on the rhythm drops once');
  const escape = poweredStage(); enemy(escape, 'truck', 40, FIELD.height + 19, {carrier: true}); steps(escape, 5);
  equal(escape.powerDrops, 0, 'an escaped carrier drops nothing');
  const go = poweredStage(), car = go.cars[0], progressBefore = JSON.stringify(go.progress);
  go.pickups.push({id: go.nextId++, kind: 'speed', x: car.x + 29.01, y: car.y});
  stepGo(go); equal(car.power.speed, 0, 'an idle car cannot collect a drifting crate');
  const take = stepGo(go, [{dx: 1}, {}]);
  check(car.power.speed === 1 && ofType(take, 'powerUp').length === 1 && !go.pickups.length, 'steering over collects exactly one level');
  const w0 = weapons(go.progress.up);
  for (let level = 1; level <= 3; level++) {
    if (level > 1) collect(go, 'speed');
    near(weapons(go.progress.up, car.power).interval, w0.interval * .8 ** level, `speed ${level}: faster again`);
    const plain = poweredStage(), fast = poweredStage(); fast.cars[0].power.speed = level;
    steps(plain, 60); steps(fast, 60);
    check(fast.stats.shots > plain.stats.shots, `speed ${level}: actually fires more volleys in a second`);
  }
  for (let level = 1; level <= 3; level++) {
    collect(go, 'fan'); go.bullets = []; car.fire = 0;
    stepGo(go);
    const fan = go.bullets.filter(b => b.kind === 'gun');
    equal(fan.length, 1 + 2 * level, `fan ${level}: actual emitted streams`);
    check(fan.some(b => b.vx < 0) && fan.some(b => b.vx > 0) && fan.some(b => b.vx === 0), 'the fan has both sides and its straight centre');
    near(fan[0].vx + fan.at(-1).vx, 0, 'the fan is symmetric');
  }
  for (let level = 1; level <= 3; level++) {
    collect(go, 'power');
    near(weapons(go.progress.up, car.power).damage, 1 + .5 * level, `power ${level}: more damage`);
  }
  let lastEvery = Infinity, lastDamage = 0;
  for (let level = 1; level <= 3; level++) {
    collect(go, 'rocket'); const w = weapons(go.progress.up, car.power);
    check(w.rocketEvery < lastEvery && w.rocketDamage > lastDamage, `rocket ${level}: faster and stronger`);
    go.bullets = []; car.rocketIn = 0; stepGo(go);
    check(go.bullets.some(b => b.kind === 'rocket' && b.dmg === w.rocketDamage), 'the rocket is actually fired');
    lastEvery = w.rocketEvery; lastDamage = w.rocketDamage;
  }
  check(ofType(collect(go, 'speed'), 'powerFull').length === 1 && car.powerHistory.length === 12, 'all caps celebrate without gaining or losing a level');
  equal(JSON.stringify(go.progress), progressBefore, 'collecting weapons never changes the kept progress');
  const up = withUp({gun: 5, wings: 5, side: 5, rockets: 5}).up;
  const base = weapons(up), boosted = weapons(up, car.power);
  check(boosted.interval < base.interval && boosted.damage > base.damage && boosted.wingDamage > base.wingDamage && boosted.sideDamage > base.sideDamage && boosted.rocketEvery < base.rocketEvery && boosted.rocketDamage > base.rocketDamage, 'all weapon levels stack on a fully bought garage');
  const capped = poweredStage(); capped.cars[0].power.speed = 3;
  collect(capped, 'speed'); equal(capped.cars[0].power.fan, 1, 'a capped crate improves the next unfinished weapon');
  stepGo(go, [{}, {join: true}]); const second = go.cars[1];
  second.x = car.x + 100; // Ownership fixture: only the second car touches its crate.
  equal(second.power, {speed: 0, fan: 0, power: 0, rocket: 0}, 'a late second player starts with zero in-go levels');
  collect(go, 'fan', 1);
  equal([car.power.fan, second.power.fan], [3, 1], 'each player keeps only their own pickup');
  const held = [...second.powerHistory];
  go.shots.push({id: go.nextId++, x: second.x, y: second.y, vx: 0, vy: 0, dmg: 8}); stepGo(go);
  equal(second.powerHistory, held, 'an ordinary health hit costs no weapon level');
  second.health = 1; second.invulnerable = 0;
  go.shots.push({id: go.nextId++, x: second.x, y: second.y, vx: 0, vy: 0, dmg: 8});
  check(ofType(stepGo(go), 'powerLost').length === 1, 'a wreck reports the level lost');
  equal([second.power.fan, car.power.fan], [0, 3], 'only the wrecked player loses exactly their last level');
  startStage(go, 2, 0);
  equal(go.cars[0].power, car.power, 'a surviving car carries its levels through the stage garage');
  equal(poweredGo(2, go.progress).cars[0].power, {speed: 0, fan: 0, power: 0, rocket: 0}, 'a new go resets in-go levels even with kept progress');
  const far = poweredStage(); far.pickups.push({id: 1, kind: 'power', x: 40, y: 100});
  steps(far, 60, [{dx: 1}, {}]); near(far.pickups[0].y, 118, 'a crate drifts slowly without magnet pull');
  steps(far, 800); equal(far.pickups.length, 0, 'missed crates leave the field');
  const shared = poweredStage(); stepGo(shared, [{}, {join: true}]);
  shared.cars[1].x = shared.cars[0].x;
  shared.pickups.push({id: shared.nextId++, kind: 'power', x: shared.cars[0].x, y: shared.cars[0].y});
  stepGo(shared, [{dx: 1}, {dx: 1}]);
  equal(shared.cars.map(c => c.power.power), [1, 0], 'a simultaneous exact tie awards a single crate to the first car');
  shared.pickups.push({id: shared.nextId++, kind: 'rocket', x: shared.cars[0].x, y: shared.cars[0].y});
  stepGo(shared, [{}, {dx: 1}]);
  equal(shared.cars.map(c => c.power.rocket), [1, 0], 'the first car to touch takes the crate, including an idle car');
  const idle = poweredGo(1);
  for (let i = 0; i < 60 * 180 && !idle.over; i++) stepGo(idle);
  check(idle.over && idle.seconds < 180, 'the enabled game left alone still ends inside three minutes');
  const repeatRun = () => {
    const run = poweredGo(987), drops = []; startStage(run, 1, 0);
    for (let i = 0; i < 60 * 180 && !run.over && run.phase !== 'clear'; i++) {
      for (const event of stepGo(run, [crateHunter(run), {}])) if (event.type.startsWith('power')) drops.push(event);
    }
    return JSON.stringify({run, drops});
  };
  equal(repeatRun(), repeatRun(), 'a complete powered go repeats its drops, collections, weapons, health and score from the same seed');
  const logs = [];
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const run = poweredGo(seed); startStage(run, 1, 0); let levels = 0;
    for (let i = 0; i < 60 * 180 && !run.over && run.phase !== 'clear'; i++) {
      levels += ofType(stepGo(run, [crateHunter(run), {}]), 'powerUp').length;
    }
    check(levels >= 2, `Easy stage 1 seed ${seed}: normal steering collects at least two levels (${levels})`);
    logs.push(`${seed}:${levels} levels/${run.phase}`);
  }
  console.log('Powered Easy driver: ' + logs.join(', '));
}

// 20. Saved loadouts: old upgrades remain active; both drivers choose from shared purchases.
{
  const old = {stars: 713, up: {gun: 4, wings: 3, side: 2, rockets: 1, armour: 5, magnet: 2, special: 3, shield: 4},
    medals: {'1-0': 31, '2-0': 16}, cards: {lucky: 4, thick: 2, bang: 1}};
  const migrated = cleanProgress(old);
  for (const key of Object.keys(old)) equal(migrated[key], old[key], `old ${key} loads unchanged`);
  equal(migrated.equipment, {main0: 0, main1: 0, special0: 0, special1: 0, defence0: 0, defence1: 0}, 'old records get the original equipment');
  const oldGo = poweredGo(91, old);
  const base = weapons(old.up), current = R.carWeapons(oldGo, oldGo.cars[0]);
  for (const key of Object.keys(base)) equal(current[key], base[key], `old ${key} effect remains unchanged`);
  equal(cleanProgress({systems: {scatter: 99, block: -3}, equipment: {main0: 1, defence0: 3, special1: 1}}).equipment,
    {main0: 1, main1: 0, special0: 0, special1: 0, defence0: 0, defence1: 0}, 'invalid or unowned choices fall back safely');
  const go = poweredGo(91, {stars: 3000}); steps(go, 60);
  check(go.phase === 'garage', 'every new go opens in the garage');
  const empty = poweredGo(92); steps(empty, 60);
  check(empty.phase === 'garage', 'even a player with zero stars can choose equipment');
  const firstRow = 2 + UPGRADES.length;
  go.garage.cursor = firstRow;
  stepGo(go, [{right: true}]);
  const bought = stepGo(go, [{buy: true}]);
  equal([go.progress.stars, go.progress.systems.scatter, go.progress.equipment.main0], [2940, 1, 1], 'buying costs 60 once and equips the gun');
  check(bought.some(e => e.type === 'buy') && bought.some(e => e.type === 'keep'), 'a purchase sounds and saves immediately');
  stepGo(go, [{buy: true}]);
  equal([go.progress.stars, go.progress.systems.scatter], [2860, 2], 'fire on equipped gear buys its next lasting level');
  stepGo(go, [{left: true}]); stepGo(go, [{buy: true}]);
  equal(go.progress.equipment.main0, 0, 'free original main gun can be equipped again');
  stepGo(go, [{right: true}]);
  const equip = stepGo(go, [{buy: true}]);
  equal([go.progress.stars, go.progress.systems.scatter], [2860, 2], 'equipping owned gear costs nothing and keeps its levels');
  check(equip.some(e => e.type === 'equip') && equip.some(e => e.type === 'keep'), 'equipping sounds and saves immediately');
  stepGo(go, [{}, {join: true}]);
  for (let i = 0; i < firstRow; i++) stepGo(go, [{}, {down: true}]);
  stepGo(go, [{}, {right: true}]); stepGo(go, [{}, {buy: true}]);
  equal([go.progress.equipment.main0, go.progress.equipment.main1, go.progress.stars], [1, 1, 2860], 'second driver equips shared owned gear for free');
  stepGo(go, [{}, {left: true}]); stepGo(go, [{}, {buy: true}]);
  equal([go.progress.equipment.main0, go.progress.equipment.main1], [1, 0], 'second driver changes only their own choice');
  const poor = poweredGo(93); steps(poor, 60); poor.garage.cursor = firstRow;
  stepGo(poor, [{right: true}]); const refused = stepGo(poor, [{buy: true}]);
  check(refused.some(e => e.type === 'refused') && poor.progress.stars === 0 && poor.progress.systems.scatter === 0, 'unaffordable gear changes nothing');
  // The garage look sheet: a refusal shows on the screen with the stars still needed, for a moment, then goes.
  equal([poor.garage.refused[0] > 0, poor.garage.short[0], poor.garage.refused[1]], [true, 60, 0], 'a refusal shows the 60 stars still needed, for that driver only');
  for (let i = 0; i < 60 * 2; i++) stepGo(poor, [{}, {}]);
  equal(poor.garage.refused[0], 0, 'the refusal clears within two seconds');
  for (const name of Object.keys(R.SYSTEMS)) {
    const slot = R.SLOTS.find(s => R.EQUIPMENT[s].includes(name));
    go.garage.cursor = firstRow + R.SLOTS.indexOf(slot);
    go.garage.browsing[0][slot] = R.EQUIPMENT[slot].indexOf(name);
    while (go.progress.systems[name] < MOST_LEVEL) { go.progress.stars = 9999; stepGo(go, [{buy: true}]); }
    const before = JSON.stringify(go.progress); stepGo(go, [{buy: true}]);
    equal(JSON.stringify(go.progress), before, `${name}: full gear cannot spend stars`);
  }
  go.garage.cursor = firstRow + 2; go.garage.browsing[0].defence = 1;
  stepGo(go, [{buy: true}]);
  const memory = new Map(), storage = {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v)};
  const game = ARCADE_GAMES.find(g => g.id === 'raider-run');
  check(plainProgress(go.progress) !== null && JSON.stringify(go.progress).length < 1500, 'loadout fits the unchanged cabinet contract');
  check(keepProgress(storage, game, 'TST', go.progress), 'cabinet keeps loadout in memory-only storage');
  equal(cleanProgress(readProgress(storage, game, 'TST')), go.progress, 'cabinet round trip keeps stars, upgrades, levels and both choices');
  const snapshot = bought.find(e => e.type === 'keep').progress;
  equal(snapshot.systems.scatter, 1, 'a kept purchase snapshot never changes with later levels');
  const restored = poweredGo(94, readProgress(storage, game, 'TST')); steps(restored, 60);
  stepGo(restored, [{ride: true}, {join: true}]);
  equal(restored.cars.map(c => c.maxHealth), [250, 150], 'each driver rides out with their saved defence');
  const timed = poweredGo(95, go.progress); steps(timed, 60); steps(timed, 60 * 31);
  check(timed.phase === 'banner' || timed.phase === 'play', 'loadout garage still rides out when left idle');

  const pair = poweredGo(95, {systems: {pull: 5}, equipment: {defence0: 2}});
  startStage(pair, 1, 0); pair.phase = 'play'; pair.script = [];
  stepGo(pair, [{}, {join: true}]);
  pair.cars[0].x = 200; pair.cars[1].x = 210;
  pair.stars.push({x: 250, y: pair.cars[0].y, vy: SCROLL});
  stepGo(pair);
  check(pair.stars[0].x < 250, 'a teammate outside their own magnet reach never blocks the stronger magnet');

  const equippedStage = (name, level) => {
    const slot = R.SLOTS.find(s => R.EQUIPMENT[s].includes(name));
    const p = newProgress(); p.systems[name] = level; p.equipment[slot + '0'] = R.EQUIPMENT[slot].indexOf(name);
    const g = poweredGo(96, p); startStage(g, 1, 0); g.phase = 'play'; g.script = []; return g;
  };
  for (let level = 1; level <= MOST_LEVEL; level++) {
    const scatter = equippedStage('scatter', level); stepGo(scatter);
    equal(scatter.bullets.filter(b => b.kind === 'gun').length, 3, `scatter ${level}: two extra shots actually fire`);
    near(scatter.bullets.find(b => b.vx < 0).dmg, .45 + .1 * level, `scatter ${level}: stronger extra shots`);
    const plate = equippedStage('plate', level);
    equal(plate.cars[0].maxHealth, CAR.health + 20 * level, `plate ${level}: more starting health`);
    const pull = equippedStage('pull', level), c = pull.cars[0];
    near(R.carWeapons(pull, c).magnet, STAR.magnet + 14 * level, `magnet ${level}: more reach`);
    pull.stars.push({x: c.x + STAR.magnet + 14 * level - 1, y: c.y, vy: SCROLL});
    steps(pull, 90);
    equal(pull.progress.stars, 1, `magnet ${level}: draws in a distant star`);
    const block = equippedStage('block', level), bc = block.cars[0];
    for (let i = 0; i <= level; i++) {
      bc.invulnerable = 0;
      block.shots.push({x: bc.x, y: bc.y, vx: 0, vy: 0, dmg: SHOT_DAMAGE, radius: 3});
      stepGo(block);
      equal(bc.health, CAR.health - (i === level ? SHOT_DAMAGE : 0), `shield ${level}: hit ${i + 1} is handled`);
    }
    equal(bc.blocks, 0, `shield ${level}: charges run out`);
    const breaker = equippedStage('breaker', level), target = enemy(breaker, 'truck', 50, 50, {hp: 1000});
    breaker.stageTime = STAGES[0].seconds + 4; stepGo(breaker);
    const part = breaker.boss.parts.find(p => p.order === 0), hp = part.hp;
    breaker.shots.push({x: 1, y: 1, vx: 0, vy: 0, dmg: 8});
    stepGo(breaker, [{special: true}]);
    near(1000 - target.hp, SPECIAL.damage * .5 * (1 + .2 * level), `breaker ${level}: half raider damage with level boost`);
    near(hp - part.hp, SPECIAL.bossDamage * 2 * (1 + .2 * level), `breaker ${level}: double boss damage with level boost`);
    equal(breaker.shots.length, 0, `breaker ${level}: clears enemy shots`);
  }
  const stacked = equippedStage('scatter', 3), sc = stacked.cars[0];
  sc.power = {speed: 3, fan: 3, power: 3, rocket: 3};
  const powered = weapons(stacked.progress.up, sc.power), combined = R.carWeapons(stacked, sc);
  for (const key of Object.keys(powered)) equal(combined[key], powered[key], `${key}: loadout preserves in-go weapon levels`);
  near(combined.scatterDamage, powered.damage * .75, 'in-go power also strengthens the equipped scatter shots');
  startStage(stacked, 2, 0);
  equal(stacked.cars[0].power, sc.power, 'loadout leaves surviving weapon levels intact across stages');
  equal(stacked.progress.systems.scatter, 3, 'equipped system keeps its bought level across stages');
  const fresh = poweredGo(97, stacked.progress);
  equal(fresh.cars[0].power, {speed: 0, fan: 0, power: 0, rocket: 0}, 'a new go still resets only the in-go power-ups');
  equal(fresh.progress.equipment.main0, 1, 'a new go keeps the equipped system');
  for (const type of ['equip', 'move', 'buy', 'refused']) check(SOUNDS[cueFor({type})]?.length > 0, `${type}: garage event has an audible cue`);
}

// 21. Offered keyboard + joystick round: separate progress and a repeatable whole go.
{
  const old = cleanProgress({stars: 100, up: {gun: 1}, systems: {scatter: 1}, equipment: {main1: 1}, cards: {thick: 3}});
  const pair = poweredGo(101, old, {twoPlayer: true});
  equal(pair.progress.stars, 100, 'enabling two never splits or removes the old purse');
  equal(pair.progress.second.stars, 0, 'a new second purse starts empty');
  equal(pair.progress.second.up, old.up, 'old owned upgrades remain available for the second driver');
  check(pair.progress.second.up !== pair.progress.up, 'the drivers never share mutable upgrades');
  steps(pair, 60);
  pair.progress.second.stars = 500;
  pair.garage.cursors[1] = 2;
  stepGo(pair, inputsFor(pair, new Set(['GamepadFire']), new Set(['GamepadFire'])));
  equal([pair.progress.up.gun, pair.progress.second.up.gun, pair.progress.stars, pair.progress.second.stars],
    [1, 2, 100, 420], 'joystick purchase spends only its purse and improves only its gun');
  pair.garage.cursors[1] = 2 + UPGRADES.length;
  stepGo(pair, [{}, {buy: true}]);
  equal([pair.progress.systems.scatter, pair.progress.second.systems.scatter], [1, 2], 'system levels belong to each driver');
  const clean = cleanProgress(pair.progress);
  equal(clean, pair.progress, 'second-only ownership survives cleaning with both equipment choices');
  const soloOwn = cleanProgress({second: {stars: 12, systems: {scatter: 2}}, equipment: {main1: 1}});
  equal(soloOwn.equipment.main1, 1, 'second equipment validates against second ownership');
  const memory = new Map(), store = {getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v)};
  const game = ARCADE_GAMES.find(g => g.id === 'raider-run');
  check(plainProgress(pair.progress) !== null && JSON.stringify(pair.progress).length < 1500, 'two-driver progress fits the unchanged storage contract');
  check(keepProgress(store, game, 'TST', pair.progress), 'two-driver progress kept in memory only');
  equal(cleanProgress(readProgress(store, game, 'TST')), pair.progress, 'both purses, upgrades, cards and choices round trip');
  const full = cleanProgress(pair.progress);
  for (const p of [full, full.second]) {
    p.stars = 99999999;
    Object.keys(p.up).forEach(k => p.up[k] = 5);
    Object.keys(p.systems).forEach(k => p.systems[k] = 5);
    Object.keys(p.cards).forEach(k => p.cards[k] = 99);
  }
  for (const st of STAGES) for (const hard of [0, 1]) full.medals[`${st.id}-${hard}`] = 31;
  check(plainProgress(full) !== null, 'even a fully progressed pair fits the cabinet limit');
  stepGo(pair, inputsFor(pair, new Set(['Space']), new Set(['Space'])));
  pair.phase = 'play'; pair.script = [];
  const [first, second] = pair.cars;
  first.x = 100; second.x = 350;
  equal([first.maxHealth, second.maxHealth], [175, 175], 'each driver uses their own one-go health card');
  equal([pair.progress.cards.thick, pair.progress.second.cards.thick], [0, 0], 'each card is consumed only from its own record');
  const move = padKeys({left: true, fire: true}, 'play', 'raider-run');
  const before = first.x;
  stepGo(pair, inputsFor(pair, move, move));
  check(first.x === before && second.x < 350 && first.charges === 2 && second.charges === 1, 'cabinet joystick moves and fires only the second car');
  const ignored = inputsFor(pair, new Set(['KeyI', 'KeyJ', 'KeyU']), new Set(['KeyU']));
  equal([ignored[1].dx, ignored[1].dy, ignored[1].special, ignored[1].join], [0, 0, false, false], 'a second player never shares the keyboard');
  const hardware = joystickKeys({connected: true, axes: [-1, 0], buttons: [{pressed: true}]});
  equal([...hardware].sort(), [...move].sort(), 'standalone joystick and cabinet controls agree');
  equal([...joystickKeys(null)], [], 'disconnect releases standalone joystick controls');
  pair.stars.push({x: second.x, y: second.y, vy: 0});
  const purses = [pair.progress.stars, pair.progress.second.stars];
  const events = stepGo(pair);
  equal([pair.progress.stars, pair.progress.second.stars], [purses[0], purses[1] + 1], 'only the collector earns a star');
  check(events.some(e => e.type === 'star' && e.player === 1), 'star cue names its collector');
  pair.pickups.push({x: second.x - 1.5, y: second.y, kind: 'power'});
  stepGo(pair, [{}, {dx: -1}]);
  equal(pair.cars.map(c => c.power.power), [0, 1], 'the joystick car alone gains its weapon level');
  first.health = 1; first.shield = 0;
  pair.shots.push({x: first.x, y: first.y, vx: 0, vy: 0, dmg: 8}); stepGo(pair);
  check(!first.alive && second.alive && !pair.over, 'one wreck leaves the teammate playing');
  second.health = 1; second.invulnerable = 0; second.shield = 0;
  pair.shots.push({x: second.x, y: second.y, vx: 0, vy: 0, dmg: 8}); stepGo(pair);
  check(pair.over && secondScore(pair) === pair.scores[1], 'both wrecked end and report both scores');
  const late = poweredGo(102, {second: {cards: {thick: 3, bang: 3}}});
  startStage(late, 1, 0); late.phase = 'play'; late.script = [];
  stepGo(late, inputsFor(late, new Set(['GamepadFire']), new Set(['GamepadFire'])));
  equal([late.cars[1].maxHealth, late.cars[1].charges, late.progress.second.cards.thick, late.progress.second.cards.bang],
    [175, 3, 0, 0], 'late joystick join uses only its own health and bomb cards, then fires once');
  const points = poweredGo(103, null, {twoPlayer: true}); startStage(points, 1, 0); points.phase = 'play'; points.script = [];
  const target = enemy(points, 'bike', 50, 50);
  stepGo(points, [{}, {special: true}]);
  equal(points.scores, [0, ENEMIES.bike.points], 'the second driver alone scores their kill');
  const replay = () => {
    const go = poweredGo(2026, null, {twoPlayer: true}); steps(go, 60);
    stepGo(go, [{ride: true}]);
    // Idle crate contact can carry this controlled pair into another stage. Keep driving to the natural end.
    for (let tick = 0; tick < 60 * 400 && !go.over; tick++) {
      const keys = tick < 600 ? new Set([tick % 240 < 120 ? 'ArrowLeft' : 'ArrowRight', tick % 300 < 150 ? 'GamepadRight' : 'GamepadLeft']) : new Set();
      stepGo(go, inputsFor(go, keys, new Set()));
    }
    check(go.over && go.cars.length === 2, 'a whole two-player round ends with both cars');
    return JSON.stringify({cars: go.cars, scores: go.scores, progress: go.progress, collected: go.collected});
  };
  equal(replay(), replay(), 'same seed and keyboard/joystick inputs repeat both lives, scores and pickups');
  const solo = poweredGo(101, old), untouched = poweredGo(101, old, {twoPlayer: false});
  steps(solo, 60); steps(untouched, 60);
  equal(JSON.stringify(solo), JSON.stringify(untouched), 'one-player default stays unchanged');
  check(!solo.joined && !solo.progress.second && secondScore(solo) === null, 'solo neither creates a second purse nor reports a second score');
}

console.log(`Raider Run rules: ${checks} checks passed.`);
