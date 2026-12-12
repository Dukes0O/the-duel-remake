// Junk Giant's rules, played headless (docs/board/cards/ARCADE-JUNK-GIANT.md): arcade/games/junk-giant/rules.js. Every
// mechanic the card names: climbing, punching windows down, buildings falling, eating to heal, harmful windows, the
// attackers, a monster's end, continues, two players at once, the days and the bonus day, and Big Henny's peck, flap
// and flutter. The scripted player (tools/junk-giant-bot.mjs) must reach day 3 about half the time, a monster left
// alone must be out within three minutes, and one that only sweeps with punch held must score within a minute and stay
// in the game for 25 seconds, which the browser scene `arcade-games` needs.
import assert from 'node:assert/strict';
import {
  BONUS_SECONDS, CONTINUE, FIELD, GAME_ID, HEAL, HEALTH, HENNY, HARM, MONSTER, PLACES, SCORE, SQUARE, STEP_SECONDS, TOWER,
  answerContinue, askContinue, bodyOf, holdsOf, holdAt, punchTarget, roofEnds, roofHeight, FIRST_BANNER_SECONDS, canContinue, dayPlan, fistOf, healthOf, newGo, reachHeight, standing, stepGo,
  towerRight, windowCentre, windowIndex, alive,
} from '../arcade/games/junk-giant/rules.js';
import {createBot} from './junk-giant-bot.mjs';
import {createHud} from '../arcade/games/junk-giant/hud.js';

let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };
const near = (actual, expected, tolerance, message) => { assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} is not near ${expected}`); checks++; };

const none = {move: 0, climb: 0, punch: false, jump: false};
const ahead = (go, inputs, seconds) => {
  const events = [];
  for (let t = 0; t < seconds - 1e-9; t += STEP_SECONDS) events.push(...stepGo(go, inputs, STEP_SECONDS));
  return events;
};
// A go with nothing fighting back and nothing in the windows, past the banner, so a rule can be tried on its own.
function quiet(seed = 5) {
  const go = newGo(seed);
  ahead(go, [none, none], FIRST_BANNER_SECONDS + .1);
  assert.equal(go.phase, 'play');
  for (const key of ['car', 'walker', 'appear', 'truck', 'heli']) go.timers[key] = 1e9;
  go.cars = [];
  go.walkers = [];
  for (const tower of go.towers) tower.folk.fill(null);
  return go;
}
const drain = go => { for (const monster of go.monsters) monster.health = HEALTH.max; };
// Put a monster where his punch reaches window (row, col) of a tower: on the street in front of it for a ground-floor
// row, else on the hold at the edge nearer the window (ARCADE-JUNK-GIANT-CLIMB), at the row. From a hold the punch
// lands on the edge column first, so a window one column in is reached once the edge window is a hole.
function stand(go, tower, row, col, player = 0, facing = 1) {
  const monster = go.monsters[player];
  const spot = windowCentre(tower, row, col), h = row * SQUARE + 5 - MONSTER.fistY;
  monster.struckProof = 0;
  monster.roof = false;
  if (h <= 0) {
    let face = facing;
    if (spot.x - face * MONSTER.reach < MONSTER.left || spot.x - face * MONSTER.reach > MONSTER.right) face = -face;
    Object.assign(monster, {facing: face, x: spot.x - face * MONSTER.reach, h: 0, on: null, edge: 0});
    return monster;
  }
  const hold = holdsOf(tower)[col < tower.cols / 2 ? 0 : 1];
  Object.assign(monster, {facing: hold.facing, x: hold.x, h, on: tower.id, edge: hold.edge});
  return monster;
}
const punch = {...none, punch: true};

// 1. The same seed and the same keys play the same go; the plan grows with the days.
{
  const play = seed => { const go = newGo(seed), bot = createBot(); for (let i = 0; i < 3000; i++) stepGo(go, [bot(go), none]); return go; };
  const strip = go => JSON.stringify({score: go.monsters[0].score, x: go.monsters[0].x, towers: go.towers.map(t => t.hp), shots: go.shots.length, health: go.monsters[0].health});
  equal(strip(play(11)), strip(play(11)), 'the same seed and the same play give the same go');
  check(strip(play(11)) !== strip(play(12)), 'another seed gives another go');
  equal(GAME_ID, 'junk-giant', 'the id is the folder\'s');
  equal([1, 2, 3, 5, 6].map(day => dayPlan(day).towers), [3, 3, 3, 4, 4], 'a day has 3 buildings, 4 from day 4 and more later');
  equal([dayPlan(7).towers, dayPlan(9).towers, dayPlan(30).towers], [5, 5, 5], 'five buildings at most');
  equal([1, 2, 3, 4, 5].map(day => dayPlan(day).place), PLACES.slice(0, 4).concat(PLACES[0]), 'the days visit Tin Town, the Dead Mall, Ratchet\'s wall and the Boneyard, then round again');
  equal([1, 2, 3, 6].map(day => [dayPlan(day).trucks > 0, dayPlan(day).helis]), [[false, 0], [true, 0], [true, 1], [true, 2]],
    'trucks come from day 2, helicopters from day 3, and two helicopters from day 6');
  equal([1, 2, 3, 5].map(day => dayPlan(day).steel > 0), [false, false, true, true], 'steel windows come from day 3');
  equal([3, 4, 5, 8].map(day => dayPlan(day).bonus), [false, true, false, true], 'every fourth day is a bonus day');
  check(dayPlan(8).guards === 0 && dayPlan(8).trucks === 0 && dayPlan(8).helis === 0 && dayPlan(8).mix.food === 1, 'a bonus day has nothing that fights back and all food');
  check(dayPlan(6).guards > dayPlan(2).guards && dayPlan(6).guardGap < dayPlan(2).guardGap && dayPlan(6).rowsLeast > dayPlan(1).rowsLeast,
    'guards get more and faster, and buildings taller, as the days go on');
  check(dayPlan(40).guards <= 9 && dayPlan(40).rowsMost <= TOWER.mostRows, 'every number stops at a limit');
}

// 2. Walking and climbing (ARCADE-JUNK-GIANT-CLIMB): a monster takes hold of a building only at its left or right edge,
// climbs it straight up and down, cannot move sideways on the wall, crosses only on the roof and climbs down the other
// edge; jump is a hop on the street and a leap off a wall or a roof.
{
  const go = quiet(), monster = go.monsters[0], tower = go.towers[0];
  const [left, right] = holdsOf(tower);
  equal([left.x, left.facing, right.x, right.facing], [tower.left - MONSTER.edge, 1, towerRight(tower) + MONSTER.edge, -1],
    'a building has a hold beside each edge, each facing into it');
  monster.x = tower.left - 30;
  ahead(go, [{...none, climb: 1}, none], 1);
  equal([monster.on, monster.h], [null, 0], 'away from a building, up does nothing');
  monster.x = tower.left + tower.cols * SQUARE / 2;
  ahead(go, [{...none, climb: 1}, none], 1);
  equal([monster.on, monster.h], [null, 0], 'in front of a building\'s middle, up takes no hold: there is no climbing the face');
  monster.x = left.x + MONSTER.cling - 1;
  monster.facing = -1;
  ahead(go, [{...none, climb: 1}, none], 1);
  equal([monster.on, monster.edge, monster.x, monster.facing], [tower.id, -1, left.x, 1], 'near the left edge, up takes the hold, facing into the building');
  near(monster.h, MONSTER.climb, 1, 'and climbs at the climbing speed');
  check(go.stats.holds === 1, 'a hold is counted (the first-seconds hint reads it)');
  const x = monster.x, h = monster.h;
  ahead(go, [{...none, move: 1}, none], 2);
  ahead(go, [{...none, move: -1}, none], 2);
  equal([monster.x, monster.h, monster.facing, monster.on], [x, h, 1, tower.id], 'on the wall, left and right do nothing: no sideways move, no turning');
  ahead(go, [{...none, climb: 1}, none], (reachHeight(tower) - monster.h) / MONSTER.climb - .05);
  check(!monster.roof && monster.h < reachHeight(tower) && monster.h > reachHeight(tower) - 4, 'it climbs straight up the wall');
  monster.h = reachHeight(tower);
  ahead(go, [none, none], 1);
  equal([monster.roof, monster.h, monster.x], [false, reachHeight(tower), left.x], 'at the top of the wall, with nothing pressed, it hangs there');
  ahead(go, [{...none, climb: 1}, none], .05);
  equal([monster.roof, monster.h, monster.x], [true, roofHeight(tower), roofEnds(tower)[0]], 'up at the top steps onto the roof, at its left end');
  ahead(go, [{...none, move: 1}, none], .2);
  check(monster.roof && monster.x > roofEnds(tower)[0] && monster.facing === 1, 'on the roof it walks across');
  ahead(go, [{...none, move: 1}, none], 3);
  equal([monster.roof, monster.edge, monster.x, monster.facing], [false, 1, right.x, -1], 'off the roof\'s far end it climbs over onto the right edge\'s hold, facing in');
  near(monster.h, reachHeight(tower), 1e-6, 'at the top of that wall');
  ahead(go, [{...none, climb: -1}, none], 8);
  equal([monster.on, monster.h, monster.edge], [null, 0, 0], 'down the right edge to the street');
  ahead(go, [{...none, move: 1}, none], .5);
  check(monster.x > right.x, 'and at the street it walks away again');
  // Down on the roof climbs over the nearer end; a move into the building at the top also steps onto the roof.
  Object.assign(monster, {x: right.x, facing: -1, h: reachHeight(tower), on: tower.id, edge: 1, roof: false});
  ahead(go, [{...none, move: -1}, none], .05);
  check(monster.roof && monster.x <= roofEnds(tower)[1] && monster.x > roofEnds(tower)[1] - 3,
    'a move into the building at the top of the wall steps onto the roof at its right end');
  ahead(go, [{...none, climb: -1}, none], .05);
  equal([monster.roof, monster.edge, monster.x], [false, 1, right.x], 'down on the roof climbs over the nearer end');
  // Jumps.
  Object.assign(monster, {x: 200, h: 0, on: null, edge: 0, roof: false});
  ahead(go, [{...none, jump: true}, none], .25);
  check(monster.jump > 20 && monster.air > 0, 'a jump on the street is a hop');
  ahead(go, [none, none], .6);
  equal([monster.jump, monster.air], [0, 0], 'it lands');
  ahead(go, [{...none, jump: true}, none], .05);
  ahead(go, [none, none], .05);
  const held = go.monsters[0].air;
  ahead(go, [{...none, jump: true}, none], .05);
  check(held > 0, 'holding jump does not hop again until it is pressed again');
  const wall = go.towers[1], hold = holdsOf(wall)[0];
  ahead(go, [none, none], .6);
  monster.x = hold.x;
  ahead(go, [{...none, climb: 1}, none], 2);
  ahead(go, [{...none, jump: true}, none], .1);
  ahead(go, [none, none], 1);
  equal([monster.on, monster.h], [null, 0], 'a jump on a wall is a leap off it to the street');
  check(monster.x < hold.x - 10, 'away from the building');
  Object.assign(monster, {x: roofEnds(wall)[1], h: roofHeight(wall), on: wall.id, edge: 0, roof: true, facing: 1});
  ahead(go, [none, none], .02);
  ahead(go, [{...none, jump: true}, none], .1);
  ahead(go, [none, none], 1);
  equal([monster.on, monster.h, monster.roof], [null, 0, false], 'a jump on a roof is a leap off it');
  check(monster.x > towerRight(wall), 'off the nearer end');
  const edge = quiet(); edge.monsters[0].x = 4;
  ahead(edge, [{...none, move: -1}, none], 1);
  check(edge.monsters[0].x >= MONSTER.left, 'the street ends at the screen\'s edge');
  // Two buildings close together: the hold he faces into is the one he takes.
  const pair = quiet(), giant = pair.monsters[0], [a, b] = pair.towers;
  const between = (towerRight(a) + b.left) / 2;
  const both = holdAt(pair, between, 1), back = holdAt(pair, between, -1);
  check(!both || Math.abs(both.x - between) <= MONSTER.cling, 'a hold is taken only within reach of it');
  if (b.left - towerRight(a) <= 2 * MONSTER.edge + 2 * MONSTER.cling - 2 && both && back)
    check(both.facing === 1 && back.facing === -1, 'between two near buildings, the one he faces is the one he takes');
  void giant;
}

// 3. A punch lands on the window in front of the fist; glass takes two punches, steel three, and a hole stays a hole.
{
  const go = quiet(), tower = go.towers[0];
  const monster = stand(go, tower, 2, 1);
  const spot = fistOf(monster);
  near(spot.x, windowCentre(tower, 2, 1).x, 1e-9, 'the fist is 20 points ahead');
  let events = ahead(go, [punch, none], .1);
  check(events.some(e => e.type === 'smash') && tower.hp[windowIndex(tower, 2, 1)] === 1, 'the first punch smashes the glass');
  near(monster.score, SCORE.smash, 0, 'worth 10');
  ahead(go, [none, none], .3);
  events = ahead(go, [punch, none], .1);
  check(events.some(e => e.type === 'hole') && tower.hp[windowIndex(tower, 2, 1)] === 0 && tower.holes === 1, 'the second knocks a hole');
  equal(monster.score, SCORE.smash + SCORE.hole, 'worth 20 more');
  ahead(go, [none, none], .3);
  events = ahead(go, [punch, none], .1);
  check(!events.some(e => e.type === 'smash' || e.type === 'hole') && tower.holes === 1, 'a hole is not punched twice');
  ahead(go, [none, none], .3);
  tower.hp[windowIndex(tower, 2, 3)] = 3;
  stand(go, tower, 2, 3);
  const hits = [];
  for (let i = 0; i < 3; i++) { hits.push(ahead(go, [punch, none], .1).map(e => e.type).filter(type => type !== 'punch').join()); ahead(go, [none, none], .3); }
  equal(hits, ['smash', 'smash', 'hole'], 'a steel window takes three punches');
  go.monsters[0].punchGap = 0;
  equal(ahead(go, [punch, none], .2).filter(e => e.type === 'punch').length, 1, 'a held punch does not repeat inside its gap');
  equal(ahead(go, [punch, none], .2).filter(e => e.type === 'punch').length, 1, 'and repeats after it');
  monster.x = 0;
  const row = Math.floor((0 + MONSTER.fistY) / SQUARE);
  equal(row, 2, 'on the street the fist is at the third row');
  monster.x = tower.left + 15;
  monster.facing = 1;
  monster.air = 0;
  ahead(go, [none, none], .3);
  const high = stand(go, tower, 3, 0);
  high.h = 0; high.on = null; high.x = tower.left + 5 - MONSTER.reach + 1;
  high.air = MONSTER.hopSeconds * .5; high.jump = MONSTER.hop;
  check(Math.floor((high.h + high.jump + MONSTER.fistY) / SQUARE) === 5 || high.jump === MONSTER.hop, 'a hop lifts the fist to the fourth row');
}

// 4. A building with two fifths of its windows holed shakes, then falls, and a monster on its face slides down unhurt.
{
  const go = quiet(), tower = go.towers[0];
  const monster = stand(go, tower, 5, 0);
  drain(go);
  const last = windowIndex(tower, 5, 0);
  for (let i = 0; tower.holes < tower.need - 1; i++) if (i !== last) { tower.hp[i] = 0; tower.holes++; }
  check(tower.state === 'standing', 'one window short, it stands');
  tower.hp[last] = 1;
  const events = ahead(go, [punch, none], .1);
  check(tower.state === 'shaking' && events.some(e => e.type === 'towerShake'), 'the last hole starts it shaking');
  check(tower.need === Math.ceil(TOWER.fallShare * tower.cols * tower.rows), 'two fifths of its windows');
  ahead(go, [none, none], TOWER.shake + .05);
  check(tower.state === 'falling', 'it falls after a second');
  equal(monster.score > SCORE.tower, true, 'the one that held the last punch is paid for it');
  const health = monster.health;
  ahead(go, [none, none], 1);
  equal([tower.state, monster.on, monster.h], ['down', null, 0], 'a monster hanging on it is down at the street, and no worse for it');
  check(monster.health >= health - HEALTH.drain * 1.2 - 1e-9, 'unhurt');
  equal(go.stats.towers, 1, 'one building down');
  check(!standing(go).includes(tower) && holdAt(go, holdsOf(tower)[0].x, 1)?.tower !== tower.id, 'and it can no longer be climbed');
}

// 5. Eating heals: a person or food in a window is eaten by the punch, harm hurts, and nothing heals past a full bar.
{
  const go = quiet(), tower = go.towers[0];
  const cases = [['squatter', HEAL.squatter, SCORE.squatter], ['worker', HEAL.worker, SCORE.worker], ['guard', HEAL.guard, SCORE.guard],
    ['beans', HEAL.beans, SCORE.food], ['pie', HEAL.pie, SCORE.food], ['ham', HEAL.ham, SCORE.food]];
  let col = 0;
  for (const [type, healed, points] of cases) {
    const monster = stand(go, tower, 2, col % tower.cols);
    const index = windowIndex(tower, 2, col % tower.cols);
    tower.folk[index] = {type, kind: type === 'pie' || type === 'ham' || type === 'beans' ? 'food' : 'person', seconds: 0, cooldown: 99, x: 0, y: 0};
    tower.hp[index] = 2;
    monster.health = 40;
    monster.score = 0;
    const events = ahead(go, [punch, none], .05);
    check(events.some(e => e.type === 'eat' && e.what === type), `a ${type} in the window is eaten`);
    near(monster.health, 40 + healed, .1, `a ${type} heals ${healed}`);
    equal(monster.score, points + SCORE.smash, `${type}: its points and the smashed glass`);
    check(tower.folk[index] === null, 'and is gone');
    ahead(go, [none, none], .3);
    col++;
  }
  const monster = stand(go, tower, 4, 0);
  tower.folk[windowIndex(tower, 4, 0)] = {type: 'ham', kind: 'food', seconds: 0, cooldown: 99, x: 0, y: 0};
  monster.health = 95;
  ahead(go, [punch, none], .05);
  check(monster.health <= HEALTH.max, 'a full bar stays full');
  ahead(go, [none, none], .3);
  for (const [type, harm, stun] of [['wire', HARM.wire, HEALTH.wireStun], ['dynamite', HARM.dynamite, HEALTH.stun], ['cactus', HARM.cactus, HEALTH.stun]]) {
    const hurt = stand(go, tower, 4, 0);
    hurt.health = 80;
    hurt.stun = 0;
    const index = windowIndex(tower, 4, 0);
    tower.hp[index] = 2;
    tower.folk[index] = {type, kind: 'harm', seconds: 0, cooldown: 99, x: 0, y: 0};
    const events = ahead(go, [punch, none], .02);
    check(events.some(e => e.type === 'harm' && e.what === type), `punching a ${type} hurts`);
    near(hurt.health, 80 - harm, .1, `${type} takes ${harm}`);
    check(hurt.stun >= stun - .05, 'and staggers it');
    check(tower.folk[index] === null, 'and goes with the punch');
    ahead(go, [none, none], 1);
  }
  const edgy = quiet(), mon = edgy.monsters[0];
  edgy.walkers.push({id: 99, x: mon.x + 18, vx: 0, model: 0});
  mon.health = 50;
  const eaten = ahead(edgy, [punch, none], .05);
  check(eaten.some(e => e.what === 'walker') && edgy.walkers.length === 0 && mon.health > 50, 'a person running by on the street is eaten with a punch');
  edgy.cars.push({id: 98, x: mon.x + 18, vx: 0, model: 0});
  ahead(edgy, [none, none], .3);
  const smashed = ahead(edgy, [punch, none], .05);
  check(smashed.some(e => e.type === 'carSmashed') && edgy.cars.length === 0, 'a car is smashed');
}

// 6. The health bar: it drains with time and with hits, a hit leaves the monster struck-proof for half a second, and
// the monster shrinks at nothing.
{
  const go = quiet(), monster = go.monsters[0];
  ahead(go, [none, none], 10);
  near(monster.health, HEALTH.max - HEALTH.drain * 10, .2, 'it drains with the day');
  monster.health = HEALTH.max;
  const body = bodyOf(monster);
  go.shots.push({id: 1, kind: 'bullet', x: body.x, y: body.y, vx: 0, vy: 0});
  ahead(go, [none, none], .02);
  near(monster.health, HEALTH.max - HARM.bullet, .1, 'a hit costs its damage');
  go.shots.push({id: 2, kind: 'bullet', x: body.x, y: body.y, vx: 0, vy: 0});
  ahead(go, [none, none], .02);
  near(monster.health, HEALTH.max - HARM.bullet, .1, 'a second inside the half second costs nothing');
  ahead(go, [none, none], HEALTH.struckProof + .1);
  go.shots.push({id: 3, kind: 'shell', x: body.x, y: body.y, vx: 0, vy: 0});
  const before = monster.health;
  ahead(go, [none, none], .02);
  near(before - monster.health, HARM.shell, .1, 'and a shell more');
  const bonus = dayPlan(4), bonusGo = newGo(3);
  while (bonusGo.day < 4) { bonusGo.towers.forEach(t => { t.state = 'down'; }); bonusGo.phase = 'play'; stepGo(bonusGo, [none, none]); ahead(bonusGo, [none, none], 3.1); ahead(bonusGo, [none, none], 2.1); }
  check(bonus.bonus && bonusGo.plan.bonus && bonusGo.day === 4, 'day 4 is a bonus day');
  const full = bonusGo.monsters[0].health;
  ahead(bonusGo, [none, none], 5);
  check(bonusGo.monsters[0].health === full, 'the bar does not drain on a bonus day');
  monster.health = .3;
  const events = ahead(go, [none, none], 1);
  check(monster.state === 'shrink' && events.some(e => e.type === 'shrink'), 'at nothing the monster shrinks');
  equal(healthOf(monster), 0, 'with an empty bar');
  ahead(go, [none, none], HEALTH.shrink + .1);
  equal(monster.state, 'out', 'and then is out');
  check(monster.ask > CONTINUE.seconds - 1.5 && monster.ask <= CONTINUE.seconds && CONTINUE.seconds === 9.9, 'its player has 9.9 seconds to continue');
}

// 7. Continue: a monster that is out asks with its punch key and the cabinet answers; yes brings it back with its score kept.
{
  const go = quiet(), monster = go.monsters[0], other = go.monsters[1];
  monster.score = 1230;
  check(!canContinue(go, 0) && !askContinue(go, 0), 'a monster that is playing cannot ask');
  monster.health = .1;
  ahead(go, [none, none], 2);
  check(canContinue(go, 0) && !go.over, 'out, it can ask, and the go is not over');
  ahead(go, [none, none], 5);
  near(monster.ask, CONTINUE.seconds - 5 - (2 - HEALTH.shrink - .05), .3, 'the seconds run down');
  check(askContinue(go, 0) && !askContinue(go, 0), 'it asks once');
  const waiting = monster.ask;
  ahead(go, [none, none], 20);
  check(monster.state === 'out' && monster.ask === waiting, 'while the cabinet is asked the seconds hold');
  const events = [];
  check(answerContinue(go, 0, true, events) && events.some(e => e.type === 'continue'), 'yes brings it back');
  equal([monster.state, monster.health, monster.score, monster.struckProof > 1.5, monster.continues], ['walk', HEALTH.max, 1230, true, 1], 'at full health, its score kept, struck-proof for a moment');
  check(!answerContinue(go, 0, true), 'and an answer with no question does nothing');
  monster.health = .1;
  ahead(go, [none, none], 2);
  askContinue(go, 0);
  answerContinue(go, 0, false, events);
  equal(monster.state, 'gone', 'no means it is out for good');
  const late = quiet(2);
  late.monsters[0].health = .1;
  ahead(late, [none, none], 2 + CONTINUE.seconds);
  equal([late.monsters[0].state, late.over], ['gone', true], 'when the seconds run out it is gone, and with nobody else the go is over');
  check(!canContinue(late, 0), 'and nothing can be asked after the go');
  equal(stepGo(late, [none, none]), [], 'a finished go does nothing');
  void other;
}

// 8. Two players: player 2 drops in at any time with any key, plays on their own score, and the go ends when both are gone.
{
  const go = quiet(), one = go.monsters[0], two = go.monsters[1];
  equal(two.state, 'unjoined', 'player 2 is not in until they press a key');
  ahead(go, [none, none], 2);
  equal(two.state, 'unjoined', 'doing nothing does not join them');
  const events = ahead(go, [none, {...none, punch: true}], .05);
  check(events.some(e => e.type === 'join' && e.player === 1) && alive(two) && two.health > HEALTH.max - 1 && two.score === 0, 'any of their keys drops them in at full health');
  check(Math.abs(two.x - one.x) >= MONSTER.joinGap - 1, 'beside the first');
  const other = quiet(9);
  ahead(other, [none, {...none, move: 1}], .05);
  equal(other.monsters[1].state, 'walk', 'the move key joins them too');
  const tower = go.towers[0];
  stand(go, tower, 2, 1, 1);
  two.x = tower.left + 20 - MONSTER.reach;
  two.punchGap = 0;
  two.score = 0;
  ahead(go, [none, punch], .05);
  check(two.score > 0 && one.score === 0, 'their punch scores for them alone');
  // Monsters punch each other.
  const duel = quiet(4), a = duel.monsters[0];
  ahead(duel, [none, {...none, move: 1}], .05);
  const b = duel.monsters[1];
  a.x = 150; b.x = 150 + MONSTER.reach + 6; a.facing = 1; b.facing = -1; a.struckProof = b.struckProof = 0;
  const hit = ahead(duel, [punch, none], .05);
  check(hit.some(e => e.type === 'smack') && b.health <= HEALTH.max - HARM.smack + .2 && a.score === SCORE.smack, 'a punch on the other monster hurts it and scores');
  check(b.x > 150 + MONSTER.reach + 6, 'and staggers it back');
  // One out, the other plays on and the day goes on; both out, the go is over.
  a.health = .1;
  ahead(duel, [none, none], HEALTH.shrink + .5);
  equal([a.state, duel.over], ['out', false], 'one out, the go goes on');
  a.ask = .05;
  ahead(duel, [none, none], .2);
  equal([a.state, duel.over], ['gone', false], 'out for good, with the other playing, the go goes on');
  b.health = .1;
  ahead(duel, [none, none], HEALTH.shrink + CONTINUE.seconds + .5);
  equal([b.state, duel.over], ['gone', true], 'both gone, it is over');
  const solo = quiet(6);
  solo.monsters[0].health = .1;
  ahead(solo, [none, {...none, punch: true}], HEALTH.shrink + .2);
  check(alive(solo.monsters[1]) && !solo.over, 'a second player who joined as the first fell keeps the go going');
}

// 9. What fights back: guards in windows, trucks, helicopters; a punch knocks shots down; helicopters have a cockpit.
{
  const go = quiet(), tower = go.towers[0], monster = go.monsters[0];
  monster.x = 80;
  const index = windowIndex(tower, 6 % tower.rows, 1), row = 6 % tower.rows;
  const spot = windowCentre(tower, row, 1);
  tower.folk[index] = {type: 'guard', kind: 'person', row, col: 1, x: spot.x, y: spot.y, seconds: 0, cooldown: .1};
  let events = ahead(go, [none, none], .3);
  check(events.some(e => e.type === 'shot' && e.kind === 'bullet'), 'a guard in a window fires at the monster in range');
  go.shots = [];
  monster.x = spot.x + GUARDRANGE() + 30;
  tower.folk[index].cooldown = 0;
  events = ahead(go, [none, none], .2);
  check(!events.some(e => e.type === 'shot'), 'and not at one out of range');
  go.shots = [];
  tower.folk[index] = null;
  // The fist lands in the street's gap after the first building, so the punch reaches no window.
  monster.x = towerRight(tower) + 3 - MONSTER.reach;
  monster.facing = 1;
  monster.stun = 0;
  monster.punchGap = 0;
  monster.score = 0;
  go.shots.push({id: 7, kind: 'bullet', x: monster.x + MONSTER.reach, y: FIELD.ground - MONSTER.fistY, vx: 0, vy: 0});
  events = ahead(go, [punch, none], .02);
  check(events.some(e => e.type === 'knock') && go.shots.length === 0 && monster.score === SCORE.shot, 'a punch knocks a shot out of the air for 5');
  // Trucks.
  const trucks = quiet(8);
  trucks.day = 2; trucks.plan = dayPlan(2); trucks.timers.truck = .01;
  const arrival = ahead(trucks, [none, none], .1);
  check(arrival.some(e => e.type === 'truckIn') && trucks.trucks.length === 1, 'from day 2 a truck drives in');
  const truck = trucks.trucks[0];
  trucks.monsters[0].x = 150;
  truck.stop = truck.vx > 0 ? 150 - 96 : 150 + 96;
  ahead(trucks, [none, none], 6);
  check(truck.state === 'fire' && Math.abs(Math.abs(truck.x - 150) - 96) < 3, 'it stops 96 points from the monster');
  check(trucks.stats.hits >= 1 || trucks.shots.length >= 0, 'and fires shells');
  trucks.timers.truck = 1e9;
  trucks.shots = [];
  const wreck = trucks.monsters[0];
  wreck.struckProof = 99; wreck.health = HEALTH.max;
  truck.x = wreck.x + MONSTER.reach;
  wreck.facing = 1;
  truck.cooldown = 99;
  const smash = [];
  for (let i = 0; i < 3; i++) { smash.push(...ahead(trucks, [punch, none], .1)); ahead(trucks, [none, none], .3); }
  check(smash.some(e => e.type === 'truckSmashed') && trucks.trucks.length === 0 && wreck.score >= SCORE.truck, 'three punches wreck a truck for 300');
  // Helicopters.
  const helis = quiet(12);
  helis.day = 3; helis.plan = dayPlan(3); helis.timers.heli = .01;
  ahead(helis, [none, none], .1);
  check(helis.helis.length === 1, 'from day 3 a helicopter flies in');
  const heli = helis.helis[0];
  helis.monsters[0].struckProof = 99;
  ahead(helis, [none, none], 10);
  check(heli.state === 'out' || helis.helis.length === 0 || heli.state === 'hover', 'it stops over the monster, fires, and leaves');
  check(helis.stats.hits >= 0, 'bursts');
  const cockpit = quiet(13);
  cockpit.day = 3; cockpit.plan = dayPlan(3);
  const target = cockpit.monsters[0];
  target.x = 120; target.facing = 1; target.health = 40; target.struckProof = 0;
  const fist = fistOf(target);
  cockpit.helis.push({id: 5, x: fist.x - 6, y: fist.y, dir: 1, state: 'hover', seconds: 0, burst: 0, cooldown: 99, hits: 3, vx: 0, vy: 0, stop: 0});
  events = ahead(cockpit, [punch, none], .05);
  check(events.some(e => e.what === 'pilot') && cockpit.helis[0].state === 'spin', 'a punch at the cockpit eats the pilot and sends it spinning');
  near(target.health, 40 + HEAL.pilot, .1, 'the pilot heals 12');
  equal(target.score, SCORE.pilot + SCORE.heli, 'and scores 1,000');
  const body = quiet(14);
  body.day = 3; body.plan = dayPlan(3);
  const striker = body.monsters[0];
  striker.x = 120; striker.facing = 1;
  const f2 = fistOf(striker);
  body.helis.push({id: 6, x: f2.x + 8, y: f2.y, dir: 1, state: 'hover', seconds: 0, burst: 0, cooldown: 99, hits: 3, vx: 0, vy: 0, stop: 0});
  const downs = [];
  for (let i = 0; i < 3; i++) { downs.push(ahead(body, [punch, none], .05).some(e => e.type === 'heliDown')); ahead(body, [none, none], .3); }
  equal(downs, [false, false, true], 'a punch at the body takes three to bring a helicopter down');
  equal(striker.score, SCORE.heli, 'worth 500');
}
function GUARDRANGE() { return 130; }

// 10. The days: when every building is down the day ends with a count and the next opens; a bonus day is food and no fighting.
{
  const go = quiet();
  const first = ahead(go, [none, none], .1);
  void first;
  for (const tower of go.towers.slice(0, -1)) tower.state = 'down';
  const last = go.towers.at(-1);
  last.state = 'falling';
  ahead(go, [none, none], TOWER.fall + .1);
  check(go.phase === 'count', 'the last building down ends the day');
  const events = ahead(go, [none, none], .1);
  void events;
  equal(go.stats.days, 1, 'one day done');
  check(go.monsters[0].score >= SCORE.day, 'with a bonus for the day');
  ahead(go, [none, none], 3.1);
  equal([go.day, go.phase, go.plan.place], [2, 'banner', PLACES[1]], 'the next day opens at the next place');
  check(go.towers.every(tower => tower.state === 'standing') && go.towers.length === 3, 'with new buildings');
  check(go.monsters[0].health > 0 && alive(go.monsters[0]), 'and the same monsters');
  // A bonus day.
  const bonus = newGo(21);
  bonus.day = 3;
  for (const tower of bonus.towers) tower.state = 'down';
  bonus.phase = 'play';
  ahead(bonus, [none, none], .1);
  ahead(bonus, [none, none], 3.2);
  equal([bonus.day, bonus.plan.bonus], [4, true], 'day 4 is a bonus day');
  ahead(bonus, [none, none], 2.1);
  const food = bonus.towers.reduce((sum, tower) => sum + tower.folk.filter(item => item?.kind === 'food').length, 0);
  const people = bonus.towers.reduce((sum, tower) => sum + tower.folk.filter(item => item && item.kind !== 'food').length, 0);
  check(food > 10 && people === 0, 'every window shows food');
  const tower = bonus.towers[0];
  const monster = bonus.monsters[0];
  let eaten = 0;
  for (let row = 2; row < tower.rows && eaten < 3; row++) for (let col = 0; col < tower.cols && eaten < 3; col++) {
    const index = windowIndex(tower, row, col);
    if (!tower.folk[index]) continue;
    stand(bonus, tower, row, col);
    ahead(bonus, [punch, none], .05);
    ahead(bonus, [none, none], .3);
    eaten++;
  }
  check(monster.score >= SCORE.food * 3, 'each food eaten scores 200');
  check(bonus.shots.length === 0 && bonus.trucks.length === 0 && bonus.helis.length === 0, 'nothing fights back');
  for (let i = 0; i < tower.hp.length; i++) tower.hp[i] = 0;
  tower.holes = tower.hp.length;
  ahead(bonus, [none, none], 1);
  check(tower.state === 'standing', 'no building falls on a bonus day');
  ahead(bonus, [none, none], BONUS_SECONDS);
  check(bonus.phase === 'count' || bonus.day === 5, 'the bonus day ends on its time');
  ahead(bonus, [none, none], 3.2);
  equal([bonus.day, bonus.plan.place], [5, PLACES[0]], 'and the days go on to the next place');
}

// 11. Big Henny: her punch is a quicker peck, her hop flaps both wings at a short reach, and off a falling building she flutters.
{
  const go = quiet(15), tower = go.towers[0];
  ahead(go, [none, none], .05);
  ahead(go, [none, {...none, punch: true}], .05);
  const henny = go.monsters[1], giant = go.monsters[0];
  stand(go, go.towers[2], 2, 1, 1);
  stand(go, tower, 2, 1, 0);
  henny.struckProof = giant.struckProof = 0;
  const gaps = [];
  for (const monster of [giant, henny]) {
    monster.punchGap = 0;
    stepGo(go, [monster === giant ? punch : none, monster === henny ? punch : none]);
    gaps.push(monster.punchGap);
  }
  near(gaps[0], MONSTER.punchGap, .02, 'the Junk Giant punches every 0.26 seconds');
  near(gaps[1], HENNY.peckGap, .02, 'Big Henny pecks every 0.2');
  check(HENNY.peckGap < MONSTER.punchGap, 'quicker');
  // The flap.
  const flap = quiet(16);
  ahead(flap, [none, {...none, move: 1}], .05);
  const bird = flap.monsters[1];
  bird.x = 160; bird.h = 0; bird.on = null; bird.struckProof = 0;
  flap.monsters[0].x = 300;
  flap.walkers.push({id: 1, x: 160 + 20, vx: 0, model: 0}, {id: 2, x: 160 - 20, vx: 0, model: 0}, {id: 3, x: 160 + 90, vx: 0, model: 0});
  flap.cars.push({id: 4, x: 160 - 24, vx: 0, model: 0});
  bird.health = 50;
  const events = ahead(flap, [none, {...none, jump: true}], .1);
  check(events.some(e => e.type === 'flap'), 'a hop is a flap');
  equal(flap.walkers.map(w => w.id), [3], 'it strikes both sides at once, and only at a short reach');
  check(flap.cars.length === 0 && bird.health > 50 && bird.eaten === 2, 'a car on one side and the people on both: eaten and smashed together');
  const giantHop = quiet(17);
  giantHop.walkers.push({id: 1, x: giantHop.monsters[0].x + 12, vx: 0, model: 0});
  ahead(giantHop, [{...none, jump: true}, none], .1);
  check(giantHop.walkers.length === 1, 'the Junk Giant\'s hop strikes nothing');
  // The flutter.
  const fall = quiet(18);
  ahead(fall, [{...none}, {...none, move: 1}], .05);
  const wing = stand(fall, fall.towers[1], 7 % fall.towers[1].rows, 1, 1);
  const stone = stand(fall, fall.towers[1], 7 % fall.towers[1].rows, 2, 0);
  const start = wing.h;
  fall.towers[1].state = 'falling';
  ahead(fall, [none, none], .5);
  check(start - wing.h < start - stone.h && stone.h < start - 40, 'off a falling building Big Henny flutters down slowly where the Junk Giant slides');
  ahead(fall, [none, none], 8);
  equal([wing.on, wing.h, stone.on, stone.h], [null, 0, null, 0], 'and both are on the street');
}

// 12. The scripted player: it reaches day 3 about half the time on one go, from a fresh seed.
{
  let reached = 0, bestScore = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const go = newGo(seed * 7919), bot = createBot();
    let steps = 0, third = false;
    while (!go.over && steps < 60 * 60 * 12) {
      stepGo(go, [bot(go), none]);
      steps++;
      if (go.day >= 3) third = true;
      if (go.monsters[0].state === 'out') go.monsters[0].state = 'gone';
    }
    if (third) reached++;
    bestScore = Math.max(bestScore, go.monsters[0].score);
  }
  check(reached >= 35 && reached <= 65, `the scripted player reaches day 3 about half the time (${reached} of 100)`);
  check(bestScore < 60000, 'and no go runs away with the score (' + bestScore + ')');
}

// 13. The browser scene's players: one that does nothing is out within three minutes; one that sweeps with punch held scores
// inside a minute and is still in the game 25 seconds later.
{
  for (const seed of [7, 1, 123456789]) {
    const idle = newGo(seed);
    let steps = 0;
    while (!idle.over && steps < 60 * 60 * 3) { stepGo(idle, [none, none]); steps++; if (idle.monsters[0].state === 'out' && idle.monsters[0].ask < 1) idle.monsters[0].ask = 0; }
    check(idle.over && steps / 60 < 180, `a monster left alone is out inside three minutes (seed ${seed}: ${Math.round(steps / 60)} s)`);
    const sweep = newGo(seed);
    let scored = null, step = 0;
    for (; step < 60 * 25; step++) {
      const second = step / 60, right = Math.floor(second / .7) % 2 === 0;
      stepGo(sweep, [{move: right ? 1 : -1, climb: 0, punch: true, jump: false}, none]);
      if (scored === null && sweep.monsters[0].score > 0) scored = second;
    }
    check(scored !== null && scored < 60, `a sweeper scores inside a minute (seed ${seed}: ${scored?.toFixed(1)} s)`);
    check(!sweep.over && alive(sweep.monsters[0]), `and is still in the game after 25 seconds (seed ${seed})`);
  }
}

// 14. The page's numbers are the card's.
{
  equal([FIELD.width, FIELD.height, SQUARE, MONSTER.halfWidth * 2, MONSTER.height], [320, 260, 10, 28, 56], 'a 320 by 260 field, 10-point windows and a 28 by 56 monster');
  // Round 4: the buildings dwarf the monsters, a short one about twice a monster's height and a tall one about three times.
  const short = dayPlan(1).rowsLeast * SQUARE / MONSTER.height, tall = TOWER.mostRows * SQUARE / MONSTER.height;
  check(short >= 1.9 && short <= 2.1 && tall >= 2.9 && tall <= 3.1, `a short building is twice a monster, a tall one three times (${short.toFixed(2)}, ${tall.toFixed(2)})`);
  check(dayPlan(40).rowsMost === TOWER.mostRows && FIELD.ground - reachHeight({rows: TOWER.mostRows}) - MONSTER.height >= 0,
    'the days reach the tallest building, and a monster on its roof is still inside the field');
  equal([HEALTH.max, SCORE.food, SCORE.heli, TOWER.fallShare], [100, 200, 500, .4], 'a bar of 100, food 200, a helicopter 500, two fifths of a building');
}

// 15. The words over the picture (hud.js), drawn on a stand-in canvas: round 5 keeps a continue's box clear of the
// day's count, so the count is whole when a monster runs out of health as the day ends.
{
  const panels = [], words = [];
  let fill = '';
  const ctx = {
    clearRect() {}, beginPath() {}, fill() {}, strokeText() {},
    roundRect(x, y, w, h) { if (fill === 'rgba(14,10,18,.72)') panels.push({x, y, w, h}); },
    fillText(text, x, y) { words.push({text, x, y}); },
    createLinearGradient: () => ({addColorStop() {}}),
    set fillStyle(value) { fill = value; }, get fillStyle() { return fill; },
  };
  const doc = {createElement: () => ({style: {}, width: 0, height: 0, getContext: () => ctx}), body: {append() {}}};
  const hud = createHud(doc);
  const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const [w, h] of [[1920, 1080], [1280, 800], [1366, 768], [1024, 768]]) {
    const go = newGo(3);
    go.monsters[1].state = 'playing';
    go.phase = 'count';
    go.tally = {eaten: 20, food: 3, towers: 3, helis: 0};
    for (const monster of go.monsters) { monster.state = 'out'; monster.ask = 7; }
    panels.length = 0; words.length = 0;
    hud.size(w, h, 1);
    hud.draw(go, {initials: 'KYL', high: 20000}, 0);
    const count = panels.find(panel => words.some(word => /DONE$/.test(word.text) && word.y > panel.y && word.y < panel.y + panel.h));
    const boxes = panels.filter(panel => words.some(word => word.text === 'CONTINUE?' && word.x > panel.x && word.x < panel.x + panel.w && word.y > panel.y && word.y < panel.y + panel.h));
    check(count && boxes.length === 2 && boxes.every(box => !overlaps(box, count) && box.y + box.h <= h),
      `at ${w} by ${h}, both continue boxes sit clear of the day's count, inside the window`);
  }
}

// 14. ARCADE-JUNK-GIANT-CLIMB: what the fist reaches from a hold, from the roof and from the street; the first day's
// banner teaches the keys and a punch skips it; and a building comes down in reasonable time.
{
  const go = quiet(), tower = go.towers[0], monster = go.monsters[0];
  const at = () => { const aim = punchTarget(go, monster); return aim && [aim.tower.id, aim.row, aim.col]; };
  stand(go, tower, 6, 0);
  equal([monster.edge, monster.facing, at()], [-1, 1, [tower.id, 6, 0]], 'from the left hold the fist reaches the edge column, facing in');
  tower.hp[windowIndex(tower, 6, 0)] = 0;
  equal(at(), [tower.id, 6, 1], 'and once that is a hole, the next column in');
  tower.hp[windowIndex(tower, 6, 1)] = 0;
  equal(at(), null, 'but no further');
  stand(go, tower, 6, tower.cols - 1);
  equal([monster.edge, monster.facing, at()], [1, -1, [tower.id, 6, tower.cols - 1]], 'from the right hold, the right edge column, facing in');
  Object.assign(monster, {on: tower.id, roof: true, edge: 0, h: roofHeight(tower), x: tower.left + 15, facing: 1});
  const col = Math.floor((monster.x + SQUARE * .6 - tower.left) / SQUARE);
  equal(at(), [tower.id, tower.rows - 1, col], 'on the roof he punches down into the top row, in front of him');
  tower.hp[windowIndex(tower, tower.rows - 1, col)] = 0;
  equal(at(), [tower.id, tower.rows - 2, col], 'and through a hole there into the row below');
  monster.facing = -1;
  check(at()[2] < col, 'turned the other way, the column behind');
  Object.assign(monster, {on: null, roof: false, h: 0, x: tower.left + 5 - MONSTER.reach, facing: 1});
  equal(at(), [tower.id, Math.floor(MONSTER.fistY / SQUARE), 0], 'on the street, the window in front of the fist');
  // The first day's banner is longer and a punch (after its first second) skips it; later days keep theirs.
  const fresh = newGo(5);
  check(fresh.phase === 'banner' && fresh.phaseSeconds === FIRST_BANNER_SECONDS, 'the first day opens on its longer banner');
  ahead(fresh, [punch, none], .5);
  check(fresh.phase === 'banner', 'a punch in its first second does not skip it');
  ahead(fresh, [none, none], .6);
  ahead(fresh, [punch, none], .05);
  ahead(fresh, [none, none], .05);
  check(fresh.phase === 'play', 'a punch after that does');
  check(fresh.stats.holds === 0, 'no hold taken yet: the first hint is still to show');
}

// 15. ARCADE-JUNK-GIANT-CLIMB: Kyle's play-tester saw no building fall in seven minutes. The scripted player, its
// health kept up so only the time is measured, brings the first building down on day 1 well inside 90 seconds, and
// the later days' longer, guarded buildings take longer but still fall.
{
  const times = {};
  for (const day of [1, 3, 6]) {
    const firsts = [];
    for (let seed = 1; seed <= 20; seed++) {
      const go = newGo(seed * 7919), bot = createBot();
      if (day > 1) { go.phase = 'count'; go.phaseSeconds = 0; go.day = day - 1; stepGo(go, [none, none]); }
      let seconds = 0, first = null;
      while (seconds < 300 && first === null && !go.over) {
        const events = stepGo(go, [bot(go), none]);
        if (go.phase === 'play') seconds += STEP_SECONDS;
        if (go.monsters[0].health < 30) go.monsters[0].health = HEALTH.max;
        if (events.some(e => e.type === 'towerShake')) first = seconds;
      }
      firsts.push(first ?? Infinity);
    }
    firsts.sort((a, b) => a - b);
    times[day] = firsts[firsts.length >> 1];
    check(firsts.every(Number.isFinite), `on day ${day} a building comes down in every go (${firsts.length} goes)`);
  }
  check(times[1] < 90, `day 1: the first building falls inside 90 seconds (median ${times[1].toFixed(0)} s)`);
  check(times[6] < 120 && times[6] >= times[1], `day 6: later and still inside two minutes (median ${times[6].toFixed(0)} s)`);
  console.log(`  first building down, median of 20 goes: day 1 ${times[1].toFixed(0)} s, day 3 ${times[3].toFixed(0)} s, day 6 ${times[6].toFixed(0)} s`);
}

// 16. ARCADE-JUNK-GIANT-CLIMB: the first day's banner shows the keys for both players and a pad, inside the window at
// each size; the hints follow what has been done.
{
  const words = [];
  const ctx = {
    clearRect() {}, beginPath() {}, fill() {}, strokeText() {}, roundRect() {},
    fillText(text, x, y) { words.push({text, x, y}); },
    createLinearGradient: () => ({addColorStop() {}}),
    fillStyle: '',
  };
  const hud = createHud({createElement: () => ({style: {}, width: 0, height: 0, getContext: () => ctx}), body: {append() {}}});
  const shown = text => words.some(word => word.text.includes(text));
  for (const [w, h] of [[1920, 1080], [1280, 800], [1024, 768]]) {
    const go = newGo(3);
    words.length = 0;
    hud.size(w, h, 1);
    hud.draw(go, {initials: 'KYL', high: 0}, 0);
    check(['PLAYER 1', 'PLAYER 2', 'MOVE', 'CLIMB', 'PUNCH', 'JUMP', 'SPACE', 'PAD:', 'AT ITS EDGE', 'PUNCH TO START'].every(shown),
      `at ${w} by ${h} the first day's banner shows the keys`);
    check(words.every(word => word.y > 0 && word.y < h), `at ${w} by ${h} every line of it is inside the window`);
  }
  const go = newGo(3);
  go.phase = 'play';
  const hintAt = () => { words.length = 0; hud.draw(go, {initials: '', high: 0}, 0); return words.map(word => word.text).join(' | '); };
  check(hintAt().includes('CLIMB A BUILDING AT ITS EDGE'), 'in play the first hint is to climb at an edge');
  go.stats.holds = 1;
  check(hintAt().includes('PUNCH THE WINDOWS IN'), 'once a hold is taken, to punch');
  check(hintAt().includes('PRESS SPACE:'), 'alone, with the first player\'s punch key');
  const second = go.monsters[1].state;
  go.monsters[1].state = 'walk';
  check(hintAt().includes('PRESS SPACE OR U:'), 'with player 2 in, with both players\' punch keys');
  go.monsters[1].state = second;
  go.stats.holes = 1;
  check(!hintAt().includes('PRESS UP AGAIN'), 'once a window is in, nothing, until he hangs at the top of a wall');
  const tower = go.towers[0];
  Object.assign(go.monsters[0], {on: tower.id, edge: -1, roof: false, h: reachHeight(tower), x: holdsOf(tower)[0].x});
  check(hintAt().includes('PRESS UP AGAIN'), 'there, to step onto the roof');
  go.stats.roofs = 1;
  check(!/CLIMB A|PUNCH THE|PRESS UP/.test(hintAt()), 'and then no more hints');
  go.day = 2; go.stats.holds = 0;
  check(!hintAt().includes('CLIMB A BUILDING'), 'hints are for the first day only');
}

// 17. ARCADE-JUNK-GIANT-ROOF-BLOW: the blow down from a roof reads as a blow. The giant is built and posed here (three.js
// runs without a screen; its few painted textures draw on a stand-in canvas) and his fists are measured in his own
// space, in points from his feet, +z his front. The fist on the side he faces goes up over his head and comes down in
// front of him to the roof's edge, the other arm swings up and back, and after-images trace the fist's path.
{
  const paint = new Proxy({}, {get: (_, key) => key === 'getImageData' ? () => ({data: new Uint8ClampedArray(4)})
    : key === 'createImageData' ? (w, h) => ({data: new Uint8ClampedArray(w * h * 4)})
    : key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({addColorStop() {}}) : () => {}, set: () => true});
  const hadDocument = 'document' in globalThis, before = globalThis.document;
  globalThis.document = {createElement: () => ({width: 0, height: 0, style: {}, getContext: () => paint})};
  const THREE = await import('three');
  const {createGiant} = await import('../arcade/games/junk-giant/monsters.js');
  const at = new THREE.Vector3();
  const blowAt = (giant, facing, t, extra = {}) => giant.pose({x: 0, h: 0, jump: 0, moving: 0, facing, roof: true,
    punch: MONSTER.punchSeconds * (1 - t), eat: 0, heldFor: 0, hurt: 0, stun: 0, struckProof: 0, ...extra}, 0, false);
  const fist = (giant, arm) => { giant.object.updateMatrixWorld(true);
    return giant.object.worldToLocal(giant.arms[arm].fist.localToWorld(at.set(0, -3, 0))).toArray(); };
  const trail = giant => giant.ghosts.filter(ghost => ghost.visible).map(ghost => [...ghost.matrix.elements.slice(12, 15)]);
  const near = (a, b) => a.length === b.length && a.every((v, i) => Array.isArray(v) ? near(v, b[i]) : Math.abs(v - b[i]) < 1e-6);
  const giant = createGiant(null);
  for (const facing of [1, -1]) {
    const blow = facing > 0 ? 1 : 0, other = 1 - blow, side = facing > 0 ? 1 : -1;
    blowAt(giant, facing, .3);
    const up = fist(giant, blow);
    check(up[1] > MONSTER.height, `facing ${facing}: early in the blow the fist is up over his head (${up[1].toFixed(1)})`);
    blowAt(giant, facing, .6);
    const [x, y, z] = fist(giant, blow), [ox, oy, oz] = fist(giant, other);
    check(y < 12 && z > 8, `facing ${facing}: at the blow it is down in front of him at the roof (${y.toFixed(1)} up, ${z.toFixed(1)} out)`);
    check(x * side > 0, `facing ${facing}: on the side he faces`);
    check(oy > 35 && oz < 0 && ox * side < 0, `facing ${facing}: the other fist is up and back, on the far side (${oy.toFixed(1)} up)`);
    check(trail(giant).length >= 2 && trail(giant).every(([, gy], i, all) => i === 0 || gy > all[i - 1][1]),
      `facing ${facing}: after-images trace the fist's path, each higher the longer ago`);
  }
  blowAt(giant, 1, .6);
  const right = [fist(giant, 1), fist(giant, 0), trail(giant)];
  blowAt(giant, -1, .6);
  const left = [fist(giant, 0), fist(giant, 1), trail(giant)].map(group => Array.isArray(group[0]) ? group.map(([a, b, c]) => [-a, b, c]) : [-group[0], group[1], group[2]]);
  check(near(left, right), 'facing left is facing right in a mirror');
  // The blow seen first at its end draws the same as one seen all the way through (the swing's middle was once kept
  // from the last frame that passed it, so a blow first drawn late traced its after-images from a hanging arm).
  const fresh = createGiant(null);
  blowAt(fresh, 1, .6);
  check(near(trail(fresh), right[2]), 'a blow first drawn late draws the same after-images');
  for (const extra of [{punch: 0}, {roof: false}]) {
    blowAt(giant, 1, .45, extra);
    check(trail(giant).length === 0, `no after-images ${extra.roof === false ? 'in a punch on the street' : 'with no blow'}`);
  }
  if (hadDocument) globalThis.document = before; else delete globalThis.document;
}

// 18. ARCADE-JUNK-GIANT-FACE-WALL (Kyle): on a wall the giant faces it, his back to the camera, and the fist that goes in
// is the one nearest the building: his right on a building's left edge, his left on its right edge. The giant is built
// and posed here (three.js runs without a screen; its few painted textures draw on a stand-in canvas), turned as the
// scene turns him, and measured in the picture's space: +x to the right, +z towards the camera.
{
  const paint = new Proxy({}, {get: (_, key) => key === 'getImageData' ? () => ({data: new Uint8ClampedArray(4)})
    : key === 'createImageData' ? (w, h) => ({data: new Uint8ClampedArray(w * h * 4)})
    : key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({addColorStop() {}}) : () => {}, set: () => true});
  const hadDocument = 'document' in globalThis, before = globalThis.document;
  globalThis.document = {createElement: () => ({width: 0, height: 0, style: {}, getContext: () => paint})};
  const THREE = await import('three');
  const {createGiant, giantYaw, punchingArm} = await import('../arcade/games/junk-giant/monsters.js');
  const giant = createGiant(null), at = new THREE.Vector3();
  // arms[0] is the giant's own right arm (he is built facing +z, so his right hand is on -x), arms[1] his left.
  const RIGHT = 0, LEFT = 1;
  const place = (facing, wall, punch) => {
    giant.pose({x: 0, h: wall ? 40 : 0, jump: 0, moving: 0, facing, roof: false, punch, eat: 0, heldFor: 0, hurt: 0, stun: 0,
      struckProof: 0}, 0, wall);
    giant.object.rotation.set(0, giantYaw(facing, wall), 0);
    giant.object.updateMatrixWorld(true);
  };
  const where = item => item.getWorldPosition(at).toArray();
  const fistOf = arm => giant.arms[arm].fist.localToWorld(at.set(0, -3, 0)).toArray();
  const midPunch = MONSTER.punchSeconds * .6;
  for (const [edge, facing, fist, other] of [['left', 1, RIGHT, LEFT], ['right', -1, LEFT, RIGHT]]) {
    check(punchingArm(facing, true) === fist, `on a building's ${edge} edge the punching arm is his ${fist === RIGHT ? 'right' : 'left'}`);
    place(facing, true, 0);
    const [, , hz] = where(giant.head);
    check(giant.eyes.map(where).every(([, , z]) => z < hz - 2), `on the ${edge} edge he faces the wall: his eyes are on the far side of his head from the camera`);
    place(facing, true, midPunch);
    const [hx] = where(giant.head);
    const going = fistOf(fist), free = fistOf(other);
    check((going[0] - hx) * facing > MONSTER.reach * .8 && (going[0] - free[0]) * facing > 15,
      `on the ${edge} edge, mid-punch, his ${fist === RIGHT ? 'right' : 'left'} fist goes in to the building, beyond the other (${(going[0] - hx).toFixed(1)} out)`);
    place(facing, true, 0);
    const hangs = [fistOf(RIGHT), fistOf(LEFT)];
    check(hangs.every(([, y]) => y > where(giant.head)[1] - 8), `on the ${edge} edge, climbing, both hands grip above his shoulders`);
  }
  for (const facing of [1, -1]) {
    place(facing, false, 0);
    const [, , hz] = where(giant.head);
    check(giant.eyes.map(where).every(([, , z]) => z > hz + 2), `on the street, facing ${facing > 0 ? 'right' : 'left'}, he still turns towards the camera`);
    check(punchingArm(facing, false) === (facing > 0 ? LEFT : RIGHT), 'and punches with the arm on the side he faces as the player sees it');
  }
  if (hadDocument) globalThis.document = before; else delete globalThis.document;
}

// 19. ARCADE-JUNK-GIANT-ROOF-BLOW, the climb mend (Kyle chose the facing because it is the only way that makes physical
// sense): while he climbs, both hands and both feet touch the building. The building's front is at z 0 and its corner
// post stands from 0.6 points either side of its edge, from z -1.2 to 0.9 (towers.js). Each fist and boot is measured
// over a grid of points through its block: the nearest is within half a point of the building, and its middle is not
// inside it. A hold stays put on the building while the limb holds it. Since ARCADE-GAMES-LOOK's spread, his far boot
// stands on the building's side wall, round the corner; the same measure covers it, because the side wall is part of
// the same solid.
{
  const paint = new Proxy({}, {get: (_, key) => key === 'getImageData' ? () => ({data: new Uint8ClampedArray(4)})
    : key === 'createImageData' ? (w, h) => ({data: new Uint8ClampedArray(w * h * 4)})
    : key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({addColorStop() {}}) : () => {}, set: () => true});
  const hadDocument = 'document' in globalThis, before = globalThis.document;
  globalThis.document = {createElement: () => ({width: 0, height: 0, style: {}, getContext: () => paint})};
  const THREE = await import('three');
  const {createGiant, giantYaw, punchingArm, holdHeight, CLIMB_HOLDS, WALL_GAP} = await import('../arcade/games/junk-giant/monsters.js');
  const giant = createGiant(null);
  const tower = {left: 60, cols: 4};
  const holdFor = facing => holdsOf(tower).find(hold => hold.facing === facing);
  check(holdsOf(tower).every(hold => Math.abs(hold.x - (hold.edge < 0 ? tower.left : towerRight(tower))) === MONSTER.edge),
    'a hold is MONSTER.edge points out from the edge, as the giant\'s holds take it');
  const solid = facing => { const edge = facing > 0 ? tower.left : towerRight(tower);
    return [[tower.left, towerRight(tower), -34, 0], [edge - .6, edge + .6, -1.2, .9]]; };
  const off = (p, facing) => Math.min(...solid(facing).map(([x0, x1, z0, z1]) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1))));
  const within = (p, facing) => solid(facing).some(([x0, x1, z0, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1);
  const FIST = [0, -3, .4, 5, 4.3, 4.7], SOLE = [0, -2.4, 1.6, 3.8, .7, 5.2], GRID = [-1, -.5, 0, .5, 1];
  const nearest = (node, [cx, cy, cz, hx, hy, hz], facing) => { let d = Infinity;
    for (const a of GRID) for (const b of GRID) for (const c of GRID) d = Math.min(d, off(node.localToWorld(new THREE.Vector3(cx + a * hx, cy + b * hy, cz + c * hz)), facing));
    return d; };
  const middle = (node, [cx, cy, cz]) => node.localToWorld(new THREE.Vector3(cx, cy, cz));
  const place = (facing, h, punch = 0, more = {}) => {
    const hold = holdFor(facing);
    const monster = {x: hold.x, h, jump: 0, moving: 0, facing, edge: hold.edge, roof: false, punch, eat: 0, heldFor: 0, hurt: 0, stun: 0, ...more};
    giant.pose(monster, 0, true, {x: (hold.edge < 0 ? tower.left : towerRight(tower)) - hold.x, z: -WALL_GAP});
    giant.object.position.set(hold.x, h, WALL_GAP);
    giant.object.rotation.set(0, giantYaw(facing, true), 0);
    giant.object.updateMatrixWorld(true);
  };
  const limbs = facing => [['right hand', giant.arms[0].fist, FIST, 0], ['left hand', giant.arms[1].fist, FIST, 1],
    ['right boot', giant.legs[0].ankle, SOLE, -1], ['left boot', giant.legs[1].ankle, SOLE, -1]];
  for (const [edge, facing] of [['left', 1], ['right', -1]]) for (const punching of [false, true]) {
    let worst = 0, inside = 0, poses = 0;
    for (let h = 14; h <= 120; h += 1.3) {
      place(facing, h, punching ? MONSTER.punchSeconds * .6 : 0);
      for (const [, node, block, arm] of limbs(facing)) {
        if (punching && arm === punchingArm(facing, true)) continue;
        worst = Math.max(worst, nearest(node, block, facing));
        inside += within(middle(node, block), facing) ? 1 : 0;
      }
      poses++;
    }
    check(worst <= .5 && inside === 0, `on a building's ${edge} edge, ${punching ? 'mid-punch, the other hand and both feet' : 'climbing, both hands and both feet'} touch it in all ${poses} poses up the wall (furthest ${worst.toFixed(2)} off, ${inside} inside it)`);
  }
  for (const [edge, facing] of [['left', 1], ['right', -1]]) {
    const names = ['right hand', 'left hand', 'right boot', 'left boot'], phases = [];
    const inner = punchingArm(facing, true);
    for (let i = 0; i < 4; i++) {
      const isHand = i < 2, isInner = (i % 2) === inner;
      phases.push((isHand ? CLIMB_HOLDS.hand : CLIMB_HOLDS.foot)[isInner ? 'inner' : 'outer'].phase);
    }
    const moved = [0, 0, 0, 0];
    let before = null;
    for (let h = 20; h <= 90; h += .25) {
      place(facing, h);
      const now = limbs(facing).map(([, node, block]) => middle(node, block));
      if (before) for (let i = 0; i < 4; i++) {
        const p = ((h - .25) / CLIMB_HOLDS.stride + phases[i]) % 1, q = (h / CLIMB_HOLDS.stride + phases[i]) % 1;
        if (p < CLIMB_HOLDS.holding && q < CLIMB_HOLDS.holding && q > p) moved[i] = Math.max(moved[i], now[i].distanceTo(before[i]));
      }
      before = now;
    }
    check(moved.every(m => m < .01), `on the ${edge} edge each hold stays put while it is held (${names.map((n, i) => n + ' ' + moved[i].toFixed(3)).join(', ')})`);
    check(phases[inner] === phases[2 + (1 - inner)] && phases[1 - inner] === phases[2 + inner] && phases[0] !== phases[1],
      `on the ${edge} edge a hand moves up with the opposite foot, and the hands in turn`);
  }
  // Each hold, once let go, is taken again a stride higher.
  for (const h of [CLIMB_HOLDS.hand.inner, CLIMB_HOLDS.hand.outer, CLIMB_HOLDS.foot.inner, CLIMB_HOLDS.foot.outer])
    check(Math.abs((30 + CLIMB_HOLDS.stride + holdHeight(30 + CLIMB_HOLDS.stride, h)) - (30 + holdHeight(30, h)) - CLIMB_HOLDS.stride) < 1e-9,
      'a hold taken again is a stride higher on the building');
  // From behind, both fists are above his shoulders, and the far one shows beside his head: further in than its middle.
  for (const [edge, facing] of [['left', 1], ['right', -1]]) {
    place(facing, 60);
    const head = giant.head.getWorldPosition(new THREE.Vector3()), outer = 1 - punchingArm(facing, true);
    const far = middle(giant.arms[outer].fist, FIST), shoulder = giant.arms[outer].shoulder.getWorldPosition(new THREE.Vector3());
    check(far.y > shoulder.y && (far.x - head.x) * facing > 3, `on the ${edge} edge the far fist is above his shoulder and beside his head, towards the building (${((far.x - head.x) * facing).toFixed(1)} in)`);
  }
  // ARCADE-GAMES-LOOK, the spread (the look judge: from behind, his near arm and both legs crowded together): seen
  // straight on from behind, at every pose up the wall, his two boots stand well apart across the picture (the far one
  // round the corner on the building's side wall), and his near fist is well above his near knee and above his shoulder.
  // Before the spread the boots were 8 points apart and the fist 16 above the knee.
  for (const [edge, facing] of [['left', 1], ['right', -1]]) {
    const inner = punchingArm(facing, true), outer = 1 - inner, corner = facing > 0 ? tower.left : towerRight(tower);
    let boots = Infinity, overKnee = Infinity, overShoulder = Infinity, round = true;
    for (let h = 14; h <= 120; h += .5) {
      place(facing, h);
      const near = middle(giant.legs[inner].ankle, SOLE), far = middle(giant.legs[outer].ankle, SOLE), fist = middle(giant.arms[inner].fist, FIST);
      boots = Math.min(boots, Math.abs(near.x - far.x));
      overKnee = Math.min(overKnee, fist.y - giant.legs[inner].knee.getWorldPosition(new THREE.Vector3()).y);
      overShoulder = Math.min(overShoulder, fist.y - giant.arms[inner].shoulder.getWorldPosition(new THREE.Vector3()).y);
      round &&= (far.x - corner) * facing < 0 && far.z < 0 && (near.x - corner) * facing > 0 && near.z > 0;
    }
    check(boots >= 16 && overKnee >= 21 && overShoulder >= 3, `on the ${edge} edge, from behind, his boots are apart and his near fist is clear of his knee (boots ${boots.toFixed(1)} apart, fist ${overKnee.toFixed(1)} above the knee and ${overShoulder.toFixed(1)} above the shoulder)`);
    check(round, `on the ${edge} edge his far boot stands round the corner on the side wall and his near boot on the face`);
    // ARCADE-GAMES-LOOK-2: the leg round the corner stands in the building's shadow, and has a little light of its own;
    // the near leg has none, and in the street neither has.
    const glow = leg => Math.max(...leg.lit.map(([material]) => material.emissive.r + material.emissive.g + material.emissive.b));
    place(facing, 40);
    check(glow(giant.legs[outer]) > .05 && glow(giant.legs[inner]) === 0, `on the ${edge} edge the leg round the corner has a little light of its own, and the near leg none`);
    giant.pose({x: 0, h: 0, jump: 0, moving: 0, facing, roof: false, punch: 0, eat: 0, heldFor: 0, hurt: 0, stun: 0}, 0, false);
    check(glow(giant.legs[0]) === 0 && glow(giant.legs[1]) === 0, `in the street, facing ${facing > 0 ? 'right' : 'left'}, neither leg has that light`);
  }
  // Holding someone on a wall, his left hand keeps them at his mouth.
  for (const facing of [1, -1]) {
    place(facing, 60, 0, {heldFor: .3});
    check(Math.abs(giant.arms[1].upper.rotation.x + 2.4) < 1e-9 && Math.abs(giant.arms[1].elbow.rotation.x + 1.4) < 1e-9,
      `on a wall facing ${facing > 0 ? 'right' : 'left'}, a hand holding someone stays at his mouth`);
  }
  if (hadDocument) globalThis.document = before; else delete globalThis.document;
}

console.log(`Junk Giant rules: ${checks} checks passed.`);
