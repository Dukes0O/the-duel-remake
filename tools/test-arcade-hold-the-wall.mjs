// ARCADE-HOLD-THE-WALL-MECHANICS: Hold the Wall plays the mechanics of the 1978 invaders machines, which are never
// changed (docs/board/cards/ARCADE-HOLD-THE-WALL-MECHANICS.md). This suite plays the pure rules headlessly: the march,
// its drop and speeding up, one shot at a time, the bombs, the bunkers eaten bit by bit, the mystery raider, the scores
// and the extra gun, both endings, waves starting lower, and the go as a whole with three scripted players.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as rules from '../arcade/games/hold-the-wall/rules.js';
import {BEAT, BOMBS, BUNKER, CROSSING_STEPS, EXTRA_GUN_AT, FIELD, FORMATION, GUN, KINDS, MARCH, MOST_SCORE, MYSTERY,
  OLD_CROSSING_STEPS, POINTS, SHOT, STEP_SECONDS, beatSeconds, bunkerCellsLeft, bunkersLeft, lowestRaider, marchSeconds, newGo,
  raiderX, raiderY, stepGo, wavePlan} from '../arcade/games/hold-the-wall/rules.js';

let checks = 0;
const check = (condition, message) => { assert.ok(condition, message); checks++; };
const equal = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks++; };

// A go past its banner, in play. `steps` runs a go for n steps and gathers the events by type.
const playing = seed => { const go = newGo(seed); while (go.phase === 'banner') stepGo(go, {}); return go; };
const steps = (go, n, input = {}) => {
  const events = [];
  for (let i = 0; i < n && !go.over; i++) events.push(...stepGo(go, typeof input === 'function' ? input(go) : input));
  return events;
};
const ofType = (events, type) => events.filter(event => event.type === type);
const columnX = col => rules.START_X + col * FORMATION.gapX;
const shape = go => JSON.stringify({score: go.score, guns: go.guns, wave: go.wave, seconds: +go.seconds.toFixed(6), over: go.over,
  raiders: go.raiders.map(raider => [raider.row, raider.col]), formation: go.formation, gun: go.gun, shot: go.shot,
  bombs: go.bombs.map(bomb => [bomb.kind, bomb.x, bomb.y]), bunkers: go.bunkers.map(bunker => bunker.cells.join('')), mystery: go.mystery});

// 1. The formation: five rows of eleven, one kind to each pair of rows, the higher rows worth more.
{
  const go = newGo(3);
  equal([FORMATION.rows, FORMATION.cols, go.raiders.length], [5, 11, 55], 'five rows of eleven raiders');
  check(new Set(go.raiders.map(raider => raider.id)).size === 55, 'every raider has its own id');
  equal(KINDS, ['rig', 'buggy', 'buggy', 'bike', 'bike'], 'a rig on top, then two rows of buggies, then two of bikes');
  equal(go.raiders.map(raider => raider.kind === KINDS[raider.row]).every(Boolean), true, 'each raider has the kind of its row');
  check(POINTS.rig > POINTS.buggy && POINTS.buggy > POINTS.bike, 'the higher the row, the more it is worth');
  const span = go.raiders.map(raider => raiderX(go, raider));
  check(Math.min(...span) - FORMATION.halfWidth >= FORMATION.margin && Math.max(...span) + FORMATION.halfWidth <= FIELD.width - FORMATION.margin,
    'the formation starts inside the sides');
  equal([go.guns, go.score, go.phase, go.wave], [3, 0, 'banner', 1], 'three guns, no score, a banner, wave one');
  equal(go.bunkers.length, 4, 'four bunkers');
  check(go.shot === null && go.bombs.length === 0 && go.mystery === null, 'no shot, bomb or mystery raider yet');
  equal(Object.keys(rules).filter(name => /hopper|catch|pot|wall|fire/i.test(name) && !/^(BOMBS|GAME_TITLE)$/.test(name)), [],
    'nothing of the old hopper, catching, fire pots or plank wall is left among the exports');
  const source = readFileSync(new URL('../arcade/games/hold-the-wall/rules.js', import.meta.url), 'utf8');
  check(!/hopper|firepot|fire pot|catching/i.test(source), 'nor in the rules');
  // The banner holds the board still, then play begins.
  const before = shape(go);
  steps(go, 60, {move: 1, fire: true});
  check(go.phase === 'banner' && shape(go).replace(/"seconds":[\d.]+/, '') === before.replace(/"seconds":[\d.]+/, ''), 'nothing moves under the banner');
  steps(go, 80);
  equal(go.phase, 'play', 'the banner ends');
}

// 2. The march: together, one step at a time, with a four-note beat at the old machine's pace.
{
  const go = playing(4);
  const x0 = go.formation.x, offsets = go.raiders.map(raider => raiderX(go, raider) - go.formation.x);
  const every = marchSeconds(55);
  equal(every, MARCH.full, 'the full formation steps every ' + MARCH.full.toFixed(3) + ' seconds');
  const events = steps(go, Math.round(every * 3.5 / STEP_SECONDS) + 2);
  const marches = ofType(events, 'march');
  equal(marches.length, 3, 'three steps in three and a half step-lengths');
  check(go.formation.x - x0 === 3 * FORMATION.stepX, 'each step moves the whole formation along by one step');
  equal(go.raiders.map(raider => raiderX(go, raider) - go.formation.x), offsets, 'the raiders keep their places in the formation');
  // The wide field (round 2): room for more steps, each shorter in time, so a crossing takes the old machine's time.
  const room = FIELD.width - 2 * FORMATION.margin - (FORMATION.cols - 1) * FORMATION.gapX - 2 * FORMATION.halfWidth;
  equal([room % FORMATION.stepX, room / FORMATION.stepX, CROSSING_STEPS, OLD_CROSSING_STEPS], [0, 13, 13, 9], 'the full formation has room for 13 steps across the wide field, where the old one had 9');
  check(Math.abs(CROSSING_STEPS * marchSeconds(55) - OLD_CROSSING_STEPS * BEAT.full) < 1e-9 && Math.abs(CROSSING_STEPS * marchSeconds(55) - 8.1) < 1e-9,
    'so the full formation crosses in the old 8.1 seconds');
  // The beat: a note of four at the old pace, and the raiders' feet change on it.
  const beat = playing(4);
  beat.timers.bomb = 1e9;
  beat.timers.mystery = 1e9;
  equal(beatSeconds(55), BEAT.full, 'the full formation\'s beat is a note every ' + BEAT.full + ' seconds');
  const beats = ofType(steps(beat, Math.round(BEAT.full * 3.5 / STEP_SECONDS) + 2), 'beat');
  equal(beats.map(event => event.note), [0, 1, 2], 'three notes in three and a half beats, going round');
  equal(beats.map(event => event.frame), [1, 0, 1], 'the raiders\' feet change on each note');
  const more = ofType(steps(beat, Math.round(BEAT.full * 2 / STEP_SECONDS)), 'beat');
  equal(more.map(event => event.note), [3, 0], 'a fourth note, then round again');
  check(beatSeconds(1) * 20 < beatSeconds(55) && beatSeconds(28) < beatSeconds(55) * .55, 'and the beat quickens as raiders fall, as the march does');
}

// 3. The drop: at a side the whole formation goes down a row and turns back.
{
  const go = playing(5);
  go.timers.bomb = 1e9;
  const drops = [];
  let was = {x: go.formation.x, y: go.formation.y, dir: go.formation.dir};
  for (let i = 0; i < 60 * 40 && drops.length < 3; i++) {
    const events = stepGo(go, {});
    if (ofType(events, 'drop').length) {
      const xs = go.raiders.map(raider => raiderX(go, raider));
      drops.push({was, y: go.formation.y, dir: go.formation.dir, x: go.formation.x,
        left: Math.min(...xs) - FORMATION.halfWidth, right: Math.max(...xs) + FORMATION.halfWidth});
    }
    was = {x: go.formation.x, y: go.formation.y, dir: go.formation.dir};
  }
  equal(drops.length, 3, 'the formation drops three times in the first forty seconds');
  check(drops.every(drop => drop.y - drop.was.y === FORMATION.drop), 'it drops one row each time');
  check(drops.every(drop => drop.dir === -drop.was.dir), 'and turns back');
  check(drops.every(drop => drop.x === drop.was.x), 'the drop is the step: it does not slide as well');
  check(drops[0].was.dir === 1 && drops[0].right + FORMATION.stepX > FIELD.width - FORMATION.margin, 'the first drop is at the right side, with no room for another step');
  check(drops[1].was.dir === -1 && drops[1].left - FORMATION.stepX < FORMATION.margin, 'the second is at the left side');
  // Between the first two drops the full formation crosses the field: the old machine's time.
  const crossing = playing(5);
  crossing.timers.bomb = 1e9;
  crossing.timers.mystery = 1e9;
  const at = [];
  let stepsBetween = 0;
  for (let i = 0; i < 60 * 40 && at.length < 2; i++) {
    const events = stepGo(crossing, {});
    if (at.length === 1) stepsBetween += ofType(events, 'march').length - ofType(events, 'drop').length;
    if (ofType(events, 'drop').length) at.push(crossing.seconds);
  }
  equal(stepsBetween, CROSSING_STEPS, 'between the first two drops the formation takes ' + CROSSING_STEPS + ' steps across');
  check(Math.abs(at[1] - at[0] - (CROSSING_STEPS + 1) * MARCH.full) < .05, 'in ' + (at[1] - at[0]).toFixed(2) + ' seconds, the old machine\'s crossing and its drop');
}

// 4. Speeding up: the fewer the raiders, the faster the steps, until the last one races.
{
  let last = Infinity;
  for (let alive = 55; alive >= 1; alive--) {
    const now = marchSeconds(alive);
    if (now > last) assert.fail('the march slowed down at ' + alive);
    last = now;
  }
  checks++;
  check(marchSeconds(55) === MARCH.full && marchSeconds(1) === MARCH.least, 'from the full pace to the fastest');
  check(marchSeconds(1) * 20 < marchSeconds(55), 'the last raider races at more than twenty times the pace');
  check(marchSeconds(28) < marchSeconds(55) * .55 && marchSeconds(28) > marchSeconds(55) * .45, 'half the raiders, about half the time between steps');
  // In play: kill raiders and the steps come faster.
  const go = playing(6);
  const gaps = alive => {
    go.raiders = go.raiders.slice(0, alive);
    go.march.seconds = 0;
    const times = [];
    for (let i = 0; i < 60 * 8 && times.length < 3; i++) if (ofType(stepGo(go, {}), 'march').length) times.push(go.seconds);
    return times[2] - times[1];
  };
  go.timers.mystery = 1e9;
  go.timers.bomb = 1e9;
  const slow = gaps(40), mid = gaps(20), fast = gaps(5);
  check(slow > mid && mid > fast, 'steps come faster as raiders fall (' + [slow, mid, fast].map(value => value.toFixed(2)).join(', ') + ')');
}

// 5. One shot at a time: fire held makes one shot, and the next only when the first is spent.
{
  const go = playing(7);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  go.gun.x = columnX(5);
  let shots = 0, spent = 0;
  const events = steps(go, 30, {fire: true});
  shots += ofType(events, 'shot').length;
  equal(shots, 1, 'holding fire for half a second makes one shot');
  check(go.shot && go.shot.y < GUN.y - GUN.halfHeight, 'and it is flying');
  const more = steps(go, 120, {fire: true});
  shots += ofType(more, 'shot').length;
  spent += ofType(more, 'shotSpent').length + ofType(more, 'raiderDown').length;
  check(spent >= 1 && shots >= 2 && shots <= spent + 1, 'another shot goes only after the first has hit something (' + shots + ' shots, ' + spent + ' ended)');
  // At no moment are there two shots.
  const again = playing(8);
  let most = 0;
  for (let i = 0; i < 60 * 20 && !again.over; i++) { stepGo(again, {move: Math.sin(i / 40), fire: true}); most = Math.max(most, again.shot ? 1 : 0); }
  check(most === 1 && again.stats.shots > 5, 'a go of held fire never has more than the one shot on screen');
  check(Array.isArray(again.bombs) && !Array.isArray(again.shot) && !('catching' in again) && !('hopper' in again), 'a shot is one thing, not a list');
  // It stops at the top, and the gun may fire again.
  const top = playing(9);
  top.raiders = [];
  top.raiders.push({id: 999, row: 0, col: 0, kind: 'rig'});
  top.formation.x = 500; // out of the way
  top.timers.mystery = 1e9;
  top.timers.bomb = 1e9;
  top.gun.x = 100;
  const shot = steps(top, 90, {fire: true});
  check(ofType(shot, 'shotSpent').length >= 1, 'a shot that hits nothing is spent at the top of the screen');
  check(SHOT.speed * 1 > FIELD.height * .7 && SHOT.speed < FIELD.height * 1.2, 'it crosses the screen in about a second');
}

// 6. A shot takes the lowest raider in its column, and scores its row's points.
{
  const go = playing(10);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  go.gun.x = columnX(5);
  const events = steps(go, 50, {fire: true});
  const down = ofType(events, 'raiderDown')[0];
  check(down && down.row === 4 && down.col === 5 && down.kind === 'bike' && down.points === POINTS.bike, 'the first shot takes the bottom raider of the column, a bike worth ' + POINTS.bike);
  equal(go.score, POINTS.bike, 'the score is its points');
  equal(go.raiders.length, 54, 'one raider fewer');
  check(!go.raiders.some(raider => raider.row === 4 && raider.col === 5) && go.raiders.some(raider => raider.row === 3 && raider.col === 5), 'the raider above is now the bottom of its column');
  // Each row is worth its kind.
  for (const [row, kind] of KINDS.entries()) {
    const test = playing(11);
    test.timers.bomb = 1e9;
    test.timers.mystery = 1e9;
    test.raiders = test.raiders.filter(raider => raider.col !== 5 || raider.row <= row);
    // The march held for the shot's flight: on the wide field it would carry the column off the gun before a shot at
    // the higher rows arrives.
    test.march.seconds = -60;
    test.gun.x = columnX(5);
    const first = ofType(steps(test, 120, {fire: true}), 'raiderDown')[0];
    equal([first.row, first.kind, first.points], [row, kind, POINTS[kind]], 'row ' + row + ' is worth ' + POINTS[kind] + ' as ' + kind);
  }
}

// 7. The bombs: from the bottom raider of a column, three kinds, never more than three at once.
{
  const kinds = new Set(), seen = {most: 0, bottoms: true, speeds: {}, zig: new Set()};
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const go = playing(seed);
    go.timers.mystery = 1e9;
    for (let i = 0; i < 60 * 40 && !go.over; i++) {
      const before = new Set(go.bombs.map(bomb => bomb.id));
      const bottoms = new Map();
      for (const raider of go.raiders) if (!bottoms.has(raider.col) || raider.row > bottoms.get(raider.col).row) bottoms.set(raider.col, raider);
      stepGo(go, {move: Math.sin(i / 50 + seed)});
      seen.most = Math.max(seen.most, go.bombs.length);
      for (const bomb of go.bombs) {
        if (before.has(bomb.id)) continue;
        kinds.add(bomb.kind);
        const column = [...bottoms.values()].find(raider => Math.abs(bomb.startX - (go.formation.x + raider.col * FORMATION.gapX)) < FORMATION.stepX + 1e-6);
        if (!column) seen.bottoms = false;
      }
    }
  }
  equal([...kinds].sort(), ['pot', 'rolling', 'zigzag'], 'bombs come in three kinds');
  check(seen.most >= 2 && seen.most <= BOMBS.most, 'there are never more than ' + BOMBS.most + ' bombs on the screen');
  check(seen.bottoms, 'every bomb starts under the bottom raider of a column');
  check(BOMBS.rolling.speed > BOMBS.pot.speed && BOMBS.pot.speed > BOMBS.zigzag.speed, 'the kinds fall at their own speeds');
  // The kinds do what they are named for.
  const go = playing(12);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  go.bunkers = [];
  go.gun.shieldSeconds = 1e9;
  go.bombs.push({id: 801, kind: 'pot', x: 40, y: 120, startX: 40, age: 0},
    {id: 802, kind: 'zigzag', x: 120, y: 120, startX: 120, age: 0}, {id: 803, kind: 'rolling', x: 200, y: 120, startX: 200, age: 0});
  const xs = new Set();
  const y0 = go.bombs.map(bomb => bomb.y);
  for (let i = 0; i < 40; i++) { stepGo(go, {}); xs.add(go.bombs.find(bomb => bomb.id === 802)?.x); }
  const [pot, zig, roll] = go.bombs;
  check(pot.x === 40 && roll.x === 200 && xs.size >= 2, 'a zigzag bomb wobbles while the others fall straight');
  check(roll.y - y0[2] > pot.y - y0[0] && pot.y - y0[0] > zig.y - y0[1], 'the rolling bomb falls fastest and the zigzag slowest');
  // A shot can stop a bomb.
  const stop = playing(13);
  stop.timers.bomb = 1e9;
  stop.timers.mystery = 1e9;
  stop.bunkers = [];
  stop.raiders = [{id: 950, row: 0, col: 0, kind: 'rig'}];
  stop.formation.x = 4;
  stop.gun.x = 112;
  stop.bombs.push({id: 951, kind: 'pot', x: 112, y: 150, startX: 112, age: 0});
  const events = steps(stop, 30, {fire: true});
  check(ofType(events, 'bombDown').length === 1 && stop.bombs.length === 0 && stop.guns === 3, 'a shot that meets a bomb stops it');
}

// 8. Bunkers, eaten bit by bit by shots, by bombs and by marching raiders.
{
  const go = playing(14);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  const whole = go.bunkers.map(bunkerCellsLeft);
  check(whole.every(count => count === whole[0] && count > 60 && count < BUNKER.cols * BUNKER.rows), 'each bunker is a heap of many planks, shaped, all alike');
  const first = go.bunkers[0];
  // Shots from below, one at a time, eat the first bunker bit by bit.
  go.raiders = [{id: 960, row: 0, col: 5, kind: 'rig'}];
  go.formation.x = columnX(0);
  go.formation.y = FORMATION.top;
  go.gun.x = first.left + BUNKER.cols * BUNKER.cell / 2;
  const counts = [bunkerCellsLeft(first)];
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 80 && go.shot === null && j < 2; j++) stepGo(go, {fire: true});
    let n = 0;
    while (go.shot && n++ < 300) stepGo(go, {});
    counts.push(bunkerCellsLeft(first));
  }
  const bites = counts.slice(1).map((count, index) => counts[index] - count);
  check(bites.every(bite => bite >= 0 && bite <= 9) && bites.filter(bite => bite > 0).length >= 3, 'each shot eats a few planks and no more (' + bites.join(',') + ')');
  check(bunkerCellsLeft(first) > 0 && bunkerCellsLeft(first) < counts[0], 'a bunker is eaten bit by bit, not taken whole');
  check(go.bunkers.slice(1).every((bunker, index) => bunkerCellsLeft(bunker) === whole[index + 1]), 'the other bunkers are as they were');
  check(go.stats.bunkerCells === counts[0] - bunkerCellsLeft(first), 'the count of eaten planks is kept');
  // A bomb eats a bunker from above.
  const bomb = playing(15);
  bomb.timers.bomb = 1e9;
  bomb.timers.mystery = 1e9;
  bomb.gun.x = GUN.left;
  const target = bomb.bunkers[2];
  const hole = bunkerCellsLeft(target);
  bomb.bombs.push({id: 970, kind: 'pot', x: target.left + 12, y: target.top - 14, startX: target.left + 12, age: 0});
  const events = steps(bomb, 60);
  const eaten = hole - bunkerCellsLeft(target);
  check(eaten >= 1 && eaten <= 25 && bomb.bombs.length === 0 && ofType(events, 'bunkerHit').some(event => event.from === 'raiders'), 'a bomb eats planks of the bunker it lands on and is spent (' + eaten + ')');
  // Marching raiders eat the planks they march through.
  const march = playing(16);
  march.timers.bomb = 1e9;
  march.timers.mystery = 1e9;
  march.formation.y = BUNKER.top - (FORMATION.rows - 1) * FORMATION.gapY; // the bottom row level with the bunkers' tops
  march.formation.x = columnX(0) + 3;
  march.gun.x = 112;
  const heaps = bunkersLeft(march);
  march.march.seconds = marchSeconds(55);
  steps(march, 2);
  check(bunkersLeft(march) < heaps && !march.over, 'raiders marching into the bunkers eat them (' + (heaps - bunkersLeft(march)) + ' planks)');
  check(march.stats.bunkerCells === heaps - bunkersLeft(march), 'and are counted');
}

// 9. The mystery raider: crosses the top now and then, for a bonus that varies, and a shot takes it.
{
  const go = playing(17);
  go.timers.bomb = 1e9;
  equal([MYSTERY.firstSeconds > 5, MYSTERY.bonuses.length >= 4, go.mystery], [true, true, null], 'none at the start, and a spread of bonuses');
  go.timers.mystery = 0;
  const entered = steps(go, 2);
  check(ofType(entered, 'mysteryIn').length === 1 && go.mystery && go.mystery.dir === 1 && MYSTERY.bonuses.includes(go.mystery.points), 'it comes in from the left with a bonus');
  const x1 = go.mystery.x;
  steps(go, 30);
  check(Math.abs(go.mystery.x - x1 - MYSTERY.speed * 30 * STEP_SECONDS) < 1e-6, 'it crosses at its own speed');
  let gone = [];
  for (let i = 0; i < 60 * 8 && go.mystery; i++) gone.push(...stepGo(go, {}));
  check(ofType(gone, 'mysteryGone').length === 1 && go.mystery === null && go.score === 0, 'left alone, it crosses and goes');
  go.timers.mystery = 0;
  steps(go, 2);
  equal(go.mystery.dir, -1, 'the next one comes from the right');
  // It is worth more than a raider, and a shot at it scores its bonus.
  const hit = playing(18);
  hit.timers.bomb = 1e9;
  hit.formation.x = 600;
  hit.raiders = hit.raiders.filter(raider => raider.row < 2);
  hit.timers.mystery = 0;
  hit.gun.x = 112;
  steps(hit, 2);
  hit.mystery.x = 112 - hit.mystery.dir * MYSTERY.speed * .94;
  const events = steps(hit, 120, {fire: true});
  const down = ofType(events, 'mysteryDown')[0];
  check(down && hit.score === down.points && hit.mystery === null && down.points >= 50, 'a shot that meets it takes its bonus (' + (down && down.points) + ')');
  check(hit.popup === null || hit.popup.points === down.points, 'and the screen says what it was worth');
  // The bonus varies from one to the next, and the mystery raider waits for the formation to thin out never.
  const values = new Set();
  for (let seed = 1; seed <= 30; seed++) { const test = playing(seed); test.timers.mystery = 0; test.timers.bomb = 1e9; steps(test, 2); if (test.mystery) values.add(test.mystery.points); }
  check(values.size >= 3, 'the bonus varies (' + [...values].sort((a, b) => a - b).join(', ') + ')');
  const few = playing(19);
  few.timers.bomb = 1e9;
  few.timers.mystery = 0;
  few.raiders = few.raiders.slice(0, MYSTERY.fewest - 1);
  steps(few, 5);
  check(few.mystery === null, 'it does not cross when the screen is nearly cleared');
}

// 10. Scores and the extra gun: one extra gun, at a set score, once.
{
  const go = playing(20);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  go.score = EXTRA_GUN_AT - 10;
  go.gun.x = columnX(5);
  const events = steps(go, 50, {fire: true});
  equal([go.score, go.guns, ofType(events, 'extraGun').length, go.extraGiven], [EXTRA_GUN_AT, 4, 1, true], 'the score reaches ' + EXTRA_GUN_AT + ' and an extra gun comes');
  go.gun.x = columnX(4);
  const more = steps(go, 90, {fire: true});
  check(go.score > EXTRA_GUN_AT && go.guns === 4 && !ofType(more, 'extraGun').length, 'it comes once');
  const high = playing(21);
  high.score = MOST_SCORE - 3;
  high.timers.bomb = 1e9;
  high.timers.mystery = 1e9;
  high.gun.x = columnX(5);
  steps(high, 90, {fire: true});
  equal(high.score, MOST_SCORE, 'the score stops at the most the cabinet takes');
  // Past the extra gun by a long way it never gives another: a single bonus at a set score.
  const lots = playing(22);
  lots.score = EXTRA_GUN_AT * 5;
  lots.extraGiven = true;
  lots.timers.bomb = 1e9;
  lots.timers.mystery = 1e9;
  lots.gun.x = columnX(5);
  steps(lots, 90, {fire: true});
  equal(lots.guns, 3, 'no extra gun after the one is given');
}

// 11. The ends of a go: the last gun lost, or the formation reaching the bottom.
{
  const go = playing(23);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  go.bunkers = [];
  go.gun.x = 100;
  go.bombs.push({id: 990, kind: 'pot', x: 100, y: GUN.y - 8, startX: 100, age: 0});
  const events = steps(go, 5);
  check(ofType(events, 'gunLost').length === 1 && go.guns === 2 && !go.over && go.gun.downSeconds > 0, 'a bomb on the gun takes it, and the next waits its turn');
  check(go.bombs.length === 0 && go.shot === null, 'the screen clears of bombs while the gun is down');
  const x = go.formation.x, marching = go.march.seconds;
  steps(go, 30, {move: 1, fire: true});
  check(go.formation.x === x && go.march.seconds === marching && go.stats.shots === 0, 'the march holds still while the gun is down, and the gun cannot fire');
  const back = steps(go, 80);
  check(ofType(back, 'gunBack').length === 1 && go.gun.x === FIELD.width / 2 && go.gun.shieldSeconds > 0, 'a new gun comes back in the middle, safe for a moment');
  go.bombs.push({id: 991, kind: 'pot', x: go.gun.x, y: GUN.y - 8, startX: go.gun.x, age: 0});
  steps(go, 5);
  equal(go.guns, 2, 'a bomb in that moment does nothing');
  steps(go, 90);
  // Lose the last two.
  for (let i = 0; i < 2; i++) {
    go.bombs.push({id: 992 + i, kind: 'pot', x: go.gun.x, y: GUN.y - 8, startX: go.gun.x, age: 0});
    steps(go, 5);
    steps(go, 190);
  }
  check(go.over && go.guns === 0 && !go.overrun && go.phase === 'over', 'the go ends when the last gun is lost');
  const ending = newGo(24);
  while (ending.phase === 'banner') stepGo(ending, {});
  ending.guns = 1;
  ending.bunkers = [];
  ending.timers.mystery = 1e9;
  ending.bombs.push({id: 1, kind: 'pot', x: ending.gun.x, y: GUN.y - 8, startX: ending.gun.x, age: 0});
  const last = steps(ending, 5);
  check(ofType(last, 'gameOver').length === 1 && ofType(last, 'gameOver')[0].overrun === false, 'a game over event says it was the last gun');
  const frozen = shape(ending);
  stepGo(ending, {move: 1, fire: true});
  equal(shape(ending), frozen, 'a finished go stays still');
  // The formation reaching the bottom ends it with guns to spare.
  const low = playing(25);
  low.timers.bomb = 1e9;
  low.timers.mystery = 1e9;
  low.bunkers = [];
  low.formation.y = GUN.y - GUN.halfHeight - FORMATION.halfHeight - (FORMATION.rows - 1) * FORMATION.gapY - 1;
  low.march.seconds = marchSeconds(55);
  const stay = steps(low, 2);
  check(!low.over && !ofType(stay, 'overrun').length, 'just short of the gun\'s row, it goes on');
  low.formation.y += FORMATION.drop;
  low.march.seconds = marchSeconds(55);
  const down = steps(low, 2);
  check(low.over && low.overrun && low.guns === 3 && ofType(down, 'overrun').length === 1 && ofType(down, 'gameOver')[0].overrun === true,
    'a raider reaching the gun\'s row ends the go with all three guns still there');
  check(lowestRaider(low) + FORMATION.halfHeight >= GUN.y - GUN.halfHeight, 'because the lowest raider has got to the gun');
}

// 12. Waves: a cleared screen brings a new formation, a row lower each time, to a limit; the bunkers are whole again.
{
  const plans = [1, 2, 3, 4, 9, 10, 40].map(wavePlan);
  equal(plans.map(plan => plan.startRows), [0, 1, 2, 3, 8, 8, 8], 'each wave starts a row lower, to a limit');
  check(plans.every((plan, index) => !index || (plan.bombGap <= plans[index - 1].bombGap && plan.rollingShare >= plans[index - 1].rollingShare)), 'later waves drop bombs a little more often');
  check(plans.at(-1).bombGap >= .5 && plans.at(-1).rollingShare <= .5, 'to a limit');
  const go = playing(26);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  go.score = 1234;
  go.bunkers[0].cells.fill(0);
  go.formation.y = 100;
  go.raiders = [];
  const events = steps(go, 2);
  equal([ofType(events, 'waveCleared').length, ofType(events, 'wave').length, go.wave], [1, 1, 2], 'a cleared screen is wave two');
  equal([go.raiders.length, go.formation.y, go.formation.dir, go.phase, go.score, go.guns], [55, FORMATION.top + FORMATION.drop, 1, 'banner', 1234, 3],
    'a new formation a row lower, the score and the guns kept');
  check(bunkerCellsLeft(go.bunkers[0]) === bunkerCellsLeft(go.bunkers[1]) && bunkerCellsLeft(go.bunkers[0]) > 60, 'the bunkers are whole again');
  equal(go.stats.wavesCleared, 1, 'the waves won are counted');
  steps(go, 200);
  go.raiders = [];
  steps(go, 2);
  equal([go.wave, go.formation.y], [3, FORMATION.top + 2 * FORMATION.drop], 'and the third a row lower again');
  const deep = newGo(27);
  deep.wave = 1;
  for (let wave = 2; wave <= 12; wave++) { while (deep.phase === 'banner') stepGo(deep, {}); deep.timers.bomb = 1e9; deep.raiders = []; steps(deep, 2); }
  check(deep.wave === 12 && deep.formation.y === FORMATION.top + 8 * FORMATION.drop && !deep.over, 'the start stops going down at ' + rules.MOST_START_ROWS + ' rows, and the first formation of all is still clear of the gun');
  check(deep.formation.y + (FORMATION.rows - 1) * FORMATION.gapY + FORMATION.halfHeight < GUN.y - GUN.halfHeight - 40, 'with room to play');
}

// 13. The gun: moves along the bottom, held inside the screen.
{
  const go = playing(28);
  go.timers.bomb = 1e9;
  go.timers.mystery = 1e9;
  steps(go, 60 * 4, {move: 1});
  equal(go.gun.x, GUN.right, 'it stops at the right side');
  steps(go, 60 * 4, {move: -5});
  equal(go.gun.x, GUN.left, 'and at the left, however hard the stick is pushed');
  const x = go.gun.x;
  steps(go, 30, {move: 1});
  check(Math.abs(go.gun.x - x - GUN.speed * 30 * STEP_SECONDS) < 1e-9, 'it moves at its own speed');
}

// 14. A go is deterministic: the same seed and the same hands play the same go.
{
  const hands = go => ({move: Math.sin(go.seconds * 1.7), fire: Math.sin(go.seconds * 5) > -.3});
  const a = newGo(31), b = newGo(31), c = newGo(32);
  for (let i = 0; i < 60 * 45; i++) { stepGo(a, hands(a)); stepGo(b, hands(b)); stepGo(c, hands(c)); }
  equal(shape(a), shape(b), 'the same seed and inputs play the same go');
  check(shape(a) !== shape(c), 'another seed plays another');
}

// 15. Whole goes, with three scripted players.
{
  const idle = () => ({move: 0, fire: false});
  const sweep = go => ({move: Math.floor(go.seconds / .7) % 2 === 0 ? 1 : -1, fire: true});
  // Aims at the raider nearest its column and steps out from under a bomb.
  const bot = go => {
    const gun = go.gun;
    if (!go.raiders.length) return {move: 0, fire: false};
    let best = null, bestScore = Infinity;
    for (const raider of go.raiders) {
      const score = Math.abs(raiderX(go, raider) - gun.x) - raiderY(go, raider) * .05;
      if (score < bestScore) { bestScore = score; best = raider; }
    }
    // Its distances are the round-1 player's, scaled with the pieces (twice the size). It watches every bomb that can
    // still hit the cart, down to the cart's foot: round 1's stopped at the cart's middle, and with the taller cart
    // that gap had it step sideways into bombs level with it.
    const threat = go.bombs.filter(bomb => Math.abs(bomb.x - gun.x) < 26 && bomb.y < GUN.y + GUN.halfHeight && GUN.y - bomb.y < 88).sort((p, q) => q.y - p.y)[0];
    if (threat) {
      const side = threat.x >= gun.x ? -1 : 1;
      const out = gun.x + side * 40 < GUN.left || gun.x + side * 40 > GUN.right ? -side : side;
      return {move: out, fire: false};
    }
    const dx = raiderX(go, best) - gun.x;
    return {move: Math.abs(dx) < 4 ? 0 : Math.sign(dx), fire: Math.abs(dx) < 8};
  };
  const play = (seed, policy, limit = 60 * 60 * 5) => { const go = newGo(seed); for (let i = 0; i < limit && !go.over; i++) stepGo(go, policy(go)); return go; };
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
  // A go left alone ends, within the three minutes the cabinet's scene allows.
  const idles = seeds.map(seed => play(seed, idle));
  check(idles.every(go => go.over && go.seconds < 180), 'a go left alone ends in under three minutes (' + idles.map(go => go.seconds.toFixed(0) + 's').join(' ') + ')');
  check(idles.every(go => go.score === 0), 'and scores nothing');
  // The cabinet's scene sweeps with the button held: seed 7, a score inside a minute, still going at twenty-five seconds.
  const early = play(7, sweep, 60 * 25);
  check(!early.over && early.guns >= 1, 'the sweeping player is still playing at twenty-five seconds (score ' + early.score + ', guns ' + early.guns + ')');
  for (const seed of seeds) check(play(seed, sweep, 60 * 60).score > 0, 'the sweeping player scores inside a minute on seed ' + seed);
  const sweeps = seeds.map(seed => play(seed, sweep));
  check(sweeps.every(go => go.over && go.seconds < 180), 'and the sweeping player\'s go ends inside three minutes (' + sweeps.map(go => go.seconds.toFixed(0) + 's').join(' ') + ')');
  // A player who aims and dodges does much better, and can clear a wave, but the game is not given away.
  const bots = seeds.map(seed => play(seed, bot));
  const best = Math.max(...bots.map(go => go.score));
  check(bots.every(go => go.over), 'the aiming player does lose in the end');
  check(bots.some(go => go.wave >= 2), 'the aiming player clears the first screen on some goes (waves ' + bots.map(go => go.wave).join(' ') + ')');
  check(bots.every(go => go.score > 400), 'and scores something every time (' + bots.map(go => go.score).join(' ') + ')');
  check(bots.map(go => go.score).reduce((sum, value) => sum + value, 0) > sweeps.map(go => go.score).reduce((sum, value) => sum + value, 0), 'better than the sweeper');
  check(best < 8000 + 12000, 'and the cabinet\'s best of 8000 is a score to beat, not a given (best ' + best + ')');
  // Every bit of a go the bot plays is in the screen's bounds.
  const sample = play(2, bot, 60 * 60);
  check(sample.raiders.every(raider => raiderX(sample, raider) > 0 && raiderX(sample, raider) < FIELD.width) && sample.gun.x >= GUN.left && sample.gun.x <= GUN.right,
    'everything stays on the screen');
}

console.log(`Hold the Wall mechanics: ${checks} checks passed.`);
