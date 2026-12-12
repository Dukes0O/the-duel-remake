// RAIDER RUN, the arcade's third game (docs/board/cards/ARCADE-RAIDER-RUN.md; the contract between cabinet and game is
// docs/ARCADE.md). Pure rules: no DOM and no Three.js, so a headless suite can play a whole go. The page (main.js)
// steps a go at a fixed rate, draws it (screen.js) and plays the sounds its events name.
//
// The mechanics are those of the vertical-scrolling shooters, Sky Force Reloaded most closely, and are never changed
// (Kyle, 9 December 2026): the land scrolls down the screen, seen from above, and the player's car steers across the
// bottom of it; its guns fire on their own; a special weapon clears the screen; a health bar; downed enemies drop stars
// which are kept between goes and spent in a garage on upgrades; four medals a stage; stranded people to rescue by
// stopping over them; rare bonus cards; a boss of several parts at the end of each stage; a second difficulty that opens
// when a stage's four medals are won. The car is a scrap buggy and the enemies are Scablands raiders; those are only
// assets.
//
// A go is one plain object, changed in place by stepGo. Its randomness (drops) comes from the kit's seeded generator;
// the stages' patterns are fixed (set patterns, the same every go). What is kept between goes is `go.progress`: a small
// record the cabinet keeps under the player's initials (docs/ARCADE.md, "Keeping progress").
import {makeRng} from '../../kit/seeded.js';

export const GAME_ID = 'raider-run';
export const GAME_TITLE = 'RAIDER RUN';
// The field is 480 points across and 320 deep (the card's "The field"): twice the first design's width, so the game fills a
// wide window. ACROSS is that doubling: every number across the field below is the first design's, times ACROSS.
export const ACROSS = 2;
export const FIELD = Object.freeze({width: 240 * ACROSS, height: 320});
export const SCROLL = 36;
export const STEP_SECONDS = 1 / 60;
export const MOST_SCORE = 999999;

// The car steers at 90 points a second every way, as in the first design (27 metres a second), so it takes about five
// seconds to cross the wide field; a faster car overshot the parts of a swaying boss (the change note's tuning).
export const CAR = Object.freeze({halfWidth: 6, halfHeight: 8, hit: 5, speed: 90, left: 10 * ACROSS, right: 230 * ACROSS, top: 150, bottom: 302,
  startY: 280, health: 150, armourStep: 20, invulnerable: 1.2, blinkSeconds: 1.2});
export const RAM = 10;
export const SHOT_DAMAGE = 8;
export const BOSS_SHOT_DAMAGE = 10;
export const BULLET = Object.freeze({speed: 150, enemySpeed: 90, enemyHardSpeed: 112, enemyRadius: 2.5});
export const MOST_LEVEL = 5;
export const UPGRADES = Object.freeze(['gun', 'wings', 'side', 'rockets', 'armour', 'magnet', 'special', 'shield']);
export const UPGRADE_NAMES = Object.freeze({gun: 'MAIN GUN', wings: 'WING GUNS', side: 'SIDE GUNS', rockets: 'ROCKETS',
  armour: 'ARMOUR', magnet: 'MAGNET', special: 'BIG ONE', shield: 'SHIELD'});
// The price of the next level, from the one the upgrade is at: 30 times (level+1) to the power 1.5, to the nearest 10.
export const upgradeCost = level => Math.round(30 * Math.pow(level + 1, 1.5) / 10) * 10;
// The magnet reaches 36 points (24 in the first design): on the wide field stars fall further from the car.
export const STAR = Object.freeze({magnet: 36, magnetStep: 14, pull: 150, pickup: 8, lucky: 1.25});
export const SPECIAL = Object.freeze({charges: 2, damage: 30, bossDamage: 10, flashSeconds: .45});
export const RESCUE = Object.freeze({radius: 13, seconds: .5, speed: 30, points: 500});
export const MEDAL_BITS = Object.freeze({most: 1, all: 2, clean: 4, people: 8, cleared: 16});
export const MEDAL_POINTS = 1000;
export const CARD_KINDS = Object.freeze(['lucky', 'thick', 'bang']);
export const CARD_NAMES = Object.freeze({lucky: 'LUCKY CHARM', thick: 'THICK SKIN', bang: 'BIG BANG'});
export const CARD_PIECES = 3;
export const CARD_CHANCE = 1 / 16;
export const GARAGE_SECONDS = 30;
// How long the garage shows a refused purchase, and why, beside the row (RAIDER-RUN-LOADOUT's look sheet: a refusal had only a sound).
export const REFUSED_SECONDS = 1.6;
export const BANNER_SECONDS = 2;
export const CLEAR_SECONDS = 5;
export const WAIT_SECONDS = .6;
export const KEEP_SECONDS = 2;
export const POWER_KINDS = Object.freeze(['speed', 'fan', 'power', 'rocket']);
export const POWER_NAMES = Object.freeze({speed: 'SPEED', fan: 'FAN', power: 'POWER', rocket: 'ROCKET'});
export const POWER_COLOURS = Object.freeze({speed: '#3ad0ff', fan: '#7aff98', power: '#ff9a38', rocket: '#d49aff'});
export const POWER = Object.freeze({levels: 3, drift: 18, radius: 15});
// The rendered Rattler is scaled 1.7 at .3 metres per point. Include its roof/side gun fittings;
// CAR.hit remains the deliberately forgiving damage box. The floating crate label is only a sign.
const PICKUP_CAR = Object.freeze({halfWidth: 14, halfHeight: 14});
// The crate rate, ruled 12 December 2026 (RAIDER-RUN-POWER-UPS, "The crate rate, ruled"): as first merged, a crate every
// 4 kills took losing out of stage 1 for every kind of player. Normal: every 6 kills on stages 1 and 2, every 4 on 3
// and 4. Hard: every 8, then every 5; on Hard toughness is a cliff, not a slope, so the rate is its lever.
export const powerDropEvery = (stage, difficulty = 0) => difficulty === 1 ? (stage < 3 ? 8 : 5) : (stage < 3 ? 6 : 4);
// Each of the fan's outer streams does this share of the centre stream's damage: three to five full streams was the
// single biggest jump in the game. The other levels keep their merged steps.
export const FAN_OUTER = .7;
// How many hits raiders and boss parts take. Normal with crates on is tougher, so the crates buy back what they give;
// Normal without crates keeps the first balance. Hard is unchanged.
export const toughness = go => go.difficulty === 1 ? {raider: 1.35, boss: 1.3} : go.powerUps ? {raider: 1.45, boss: 1.45} : {raider: 1, boss: 1};
const newPower = () => Object.fromEntries(POWER_KINDS.map(kind => [kind, 0]));
export const SYSTEMS = Object.freeze({
  scatter: {name: 'SCATTER GUN', effect: 'TWO EXTRA FAN SHOTS'},
  breaker: {name: 'RIG BREAKER', effect: 'HITS BOSSES HARDER, RAIDERS HALF AS HARD'},
  plate: {name: 'ARMOUR PLATE', effect: '+20 HEALTH PER LEVEL'},
  pull: {name: 'STAR MAGNET', effect: '+14 STAR REACH PER LEVEL'},
  block: {name: 'HIT SHIELD', effect: 'BLOCK ONE HIT PER LEVEL'},
});
export const SLOTS = Object.freeze(['main', 'special', 'defence']);
export const EQUIPMENT = Object.freeze({main: ['standard', 'scatter'], special: ['standard', 'breaker'], defence: ['standard', 'plate', 'pull', 'block']});
// The free starting gear, named for what it is (the garage look sheet, round 1: STANDARD said nothing), and each slot's name.
export const STANDARD_NAMES = Object.freeze({main: 'STRAIGHT GUN', special: 'BIG ONE', defence: 'BARE HULL'});
export const STANDARD_EFFECTS = Object.freeze({main: 'ONE STRAIGHT STREAM OF SHOTS', special: 'A BLAST THAT HITS EVERY RAIDER AND CLEARS THEIR SHOTS', defence: 'NO EXTRA DEFENCE'});
export const SLOT_NAMES = Object.freeze({main: 'GUN', special: 'SPECIAL', defence: 'DEFENCE'});
export const systemCost = level => level === 0 ? 60 : upgradeCost(level);
export const GARAGE_ROWS = 2 + UPGRADES.length + SLOTS.length;
const newEquipment = () => Object.fromEntries(SLOTS.flatMap(slot => [0, 1].map(index => [slot + index, 0])));

// What an enemy is: hit points, size, speed down the screen, what it drops (stars), its points and how it fires.
export const ENEMIES = Object.freeze({
  bike: Object.freeze({hp: 3, halfWidth: 4, halfHeight: 6, speed: 62, stars: 2, points: 50, fire: null}),
  buggy: Object.freeze({hp: 8, halfWidth: 7, halfHeight: 8, speed: 46, stars: 4, points: 120, fire: Object.freeze({every: 2.3, kind: 'aimed'})}),
  truck: Object.freeze({hp: 24, halfWidth: 9, halfHeight: 15, speed: 26, stars: 10, points: 300, fire: Object.freeze({every: 2.6, kind: 'fan'})}),
  turret: Object.freeze({hp: 12, halfWidth: 7, halfHeight: 7, speed: SCROLL, stars: 6, points: 150, fire: Object.freeze({every: 2.4, kind: 'aimed'}), ground: true}),
});

// The four stages. `seconds` is how long the raiders keep coming before the boss; `groups` are what comes, by name.
export const STAGES = Object.freeze([
  Object.freeze({id: 1, name: 'THE WASH', ground: 'wash', seconds: 62, boss: 'rig', people: 4,
    groups: Object.freeze(['line', 'line', 'vee', 'sweep', 'sweep', 'pair', 'turrets'])}),
  Object.freeze({id: 2, name: 'THE SALT CRUST', ground: 'salt', seconds: 68, boss: 'gunship', people: 5,
    groups: Object.freeze(['vee', 'sweep', 'pair', 'pair', 'truck', 'turrets', 'turrets'])}),
  Object.freeze({id: 3, name: 'THE EVERBURN', ground: 'ash', seconds: 70, boss: 'gate', people: 5,
    groups: Object.freeze(['line', 'vee', 'sweep', 'truck', 'truck', 'pair', 'turrets'])}),
  Object.freeze({id: 4, name: 'THE DEAD MALL ROAD', ground: 'road', seconds: 74, boss: 'doubleRig', people: 6,
    groups: Object.freeze(['line', 'vee', 'sweep', 'pair', 'truck', 'truck', 'turrets', 'turrets'])}),
]);
export const MOST_STAGE = STAGES.length;
export const DIFFICULTIES = 2;

// A boss is parts: each has a place on the boss, a size, hit points, an order (a part is hit for nothing while a part of
// a lower order stands) and how it fires. On the wide field a boss is drawn and hit at ACROSS times the first design's
// width and DEEP times its depth, so it fills as much of the window as it did on the narrow one; it sways 1.75 times as
// far (twice as far was too hard for the scripted player, as far too easy: the change note's tuning).
export const DEEP = 1.5;
export const BOSSES = Object.freeze({
  rig: Object.freeze({name: 'THE WAR RIG', halfWidth: 30 * ACROSS, halfHeight: 26 * DEEP, stops: 58, sway: 112, swayRate: .55, points: 3000, stars: 60, parts: Object.freeze([
    Object.freeze({id: 'podL', dx: -22 * ACROSS, dy: 8 * DEEP, halfWidth: 8 * ACROSS, halfHeight: 9 * DEEP, hp: 46, order: 0, fire: Object.freeze({every: 1.5, kind: 'aimed'}), points: 500, stars: 16}),
    Object.freeze({id: 'podR', dx: 22 * ACROSS, dy: 8 * DEEP, halfWidth: 8 * ACROSS, halfHeight: 9 * DEEP, hp: 46, order: 0, fire: Object.freeze({every: 1.5, kind: 'aimed', offset: .75}), points: 500, stars: 16}),
    Object.freeze({id: 'core', dx: 0 * ACROSS, dy: -6 * DEEP, halfWidth: 14 * ACROSS, halfHeight: 16 * DEEP, hp: 130, order: 1, fire: Object.freeze({every: 2.2, kind: 'fan', n: 5}), points: 1000, stars: 16})])}),
  gunship: Object.freeze({name: 'THE GUNSHIP', halfWidth: 32 * ACROSS, halfHeight: 20 * DEEP, stops: 54, sway: 122, swayRate: .7, points: 4000, stars: 68, parts: Object.freeze([
    Object.freeze({id: 'gunL', dx: -26 * ACROSS, dy: 6 * DEEP, halfWidth: 7 * ACROSS, halfHeight: 8 * DEEP, hp: 52, order: 0, fire: Object.freeze({every: 1.3, kind: 'aimed'}), points: 600, stars: 18}),
    Object.freeze({id: 'gunR', dx: 26 * ACROSS, dy: 6 * DEEP, halfWidth: 7 * ACROSS, halfHeight: 8 * DEEP, hp: 52, order: 0, fire: Object.freeze({every: 1.3, kind: 'aimed', offset: .65}), points: 600, stars: 18}),
    Object.freeze({id: 'tail', dx: 0 * ACROSS, dy: -22 * DEEP, halfWidth: 5 * ACROSS, halfHeight: 8 * DEEP, hp: 40, order: 0, fire: null, points: 400, stars: 12}),
    Object.freeze({id: 'core', dx: 0 * ACROSS, dy: 4 * DEEP, halfWidth: 12 * ACROSS, halfHeight: 14 * DEEP, hp: 150, order: 1, fire: Object.freeze({every: 2, kind: 'fan', n: 5}), points: 1200, stars: 20})])}),
  gate: Object.freeze({name: 'RATCHET\'S GATE', halfWidth: 54 * ACROSS, halfHeight: 20 * DEEP, stops: 50, sway: 46, swayRate: .3, points: 5000, stars: 76, parts: Object.freeze([
    Object.freeze({id: 'towerL', dx: -44 * ACROSS, dy: 0 * DEEP, halfWidth: 9 * ACROSS, halfHeight: 14 * DEEP, hp: 70, order: 0, fire: Object.freeze({every: 1.2, kind: 'aimed'}), points: 700, stars: 18}),
    Object.freeze({id: 'towerR', dx: 44 * ACROSS, dy: 0 * DEEP, halfWidth: 9 * ACROSS, halfHeight: 14 * DEEP, hp: 70, order: 0, fire: Object.freeze({every: 1.2, kind: 'aimed', offset: .6}), points: 700, stars: 18}),
    Object.freeze({id: 'door', dx: 0 * ACROSS, dy: 2 * DEEP, halfWidth: 26 * ACROSS, halfHeight: 14 * DEEP, hp: 170, order: 1, fire: Object.freeze({every: 1.9, kind: 'fan', n: 7}), points: 1500, stars: 24})])}),
  doubleRig: Object.freeze({name: 'THE DOUBLE RIG', halfWidth: 44 * ACROSS, halfHeight: 28 * DEEP, stops: 56, sway: 98, swayRate: .5, points: 6000, stars: 88, parts: Object.freeze([
    Object.freeze({id: 'podA', dx: -36 * ACROSS, dy: 10 * DEEP, halfWidth: 7 * ACROSS, halfHeight: 8 * DEEP, hp: 50, order: 0, fire: Object.freeze({every: 1.4, kind: 'aimed'}), points: 600, stars: 16}),
    Object.freeze({id: 'podB', dx: -12 * ACROSS, dy: 12 * DEEP, halfWidth: 7 * ACROSS, halfHeight: 8 * DEEP, hp: 50, order: 0, fire: Object.freeze({every: 1.4, kind: 'aimed', offset: .35}), points: 600, stars: 16}),
    Object.freeze({id: 'podC', dx: 12 * ACROSS, dy: 12 * DEEP, halfWidth: 7 * ACROSS, halfHeight: 8 * DEEP, hp: 50, order: 0, fire: Object.freeze({every: 1.4, kind: 'aimed', offset: .7}), points: 600, stars: 16}),
    Object.freeze({id: 'podD', dx: 36 * ACROSS, dy: 10 * DEEP, halfWidth: 7 * ACROSS, halfHeight: 8 * DEEP, hp: 50, order: 0, fire: Object.freeze({every: 1.4, kind: 'aimed', offset: 1.05}), points: 600, stars: 16}),
    Object.freeze({id: 'core', dx: 0 * ACROSS, dy: -10 * DEEP, halfWidth: 18 * ACROSS, halfHeight: 16 * DEEP, hp: 210, order: 1, fire: Object.freeze({every: 1.8, kind: 'fan', n: 7}), points: 1600, stars: 24})])}),
});

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const whole = (value, low, high) => Math.max(low, Math.min(high, Math.floor(Number(value) || 0)));

// ---------------------------------------------------------------------------------------------------------------------
// What is kept: the progress record.

export const newProgress = () => ({stars: 0, up: Object.fromEntries(UPGRADES.map(name => [name, 0])), medals: {}, cards: {lucky: 0, thick: 0, bang: 0},
  systems: Object.fromEntries(Object.keys(SYSTEMS).map(name => [name, 0])), equipment: newEquipment()});
export const medalKey = (stage, difficulty) => `${stage}-${difficulty}`;

// Any record the cabinet hands back, made whole: unknown things dropped, every number held inside its range.
export function cleanProgress(raw) {
  const out = newProgress();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  out.stars = whole(raw.stars, 0, 99999999);
  for (const name of UPGRADES) out.up[name] = whole(raw.up?.[name], 0, MOST_LEVEL);
  for (let stage = 1; stage <= MOST_STAGE; stage++) for (let difficulty = 0; difficulty < DIFFICULTIES; difficulty++) {
    const mask = whole(raw.medals?.[medalKey(stage, difficulty)], 0, 31);
    if (mask) out.medals[medalKey(stage, difficulty)] = mask;
  }
  for (const kind of CARD_KINDS) out.cards[kind] = whole(raw.cards?.[kind], 0, 99);
  for (const name of Object.keys(SYSTEMS)) out.systems[name] = whole(raw.systems?.[name], 0, MOST_LEVEL);
  if (raw.second && typeof raw.second === 'object' && !Array.isArray(raw.second)) {
    const second = cleanProgress({...raw.second, second: null});
    out.second = {stars: second.stars, up: second.up, systems: second.systems, cards: second.cards};
  }
  for (const slot of SLOTS) for (const index of [0, 1]) {
    const choice = whole(raw.equipment?.[slot + index], 0, EQUIPMENT[slot].length - 1);
    if (choice === 0 || (index === 1 && out.second ? out.second : out).systems[EQUIPMENT[slot][choice]] > 0) out.equipment[slot + index] = choice;
  }
  return out;
}
const copyProgress = progress => cleanProgress(JSON.parse(JSON.stringify(progress)));

export const medalsOf = (progress, stage, difficulty) => progress.medals[medalKey(stage, difficulty)] ?? 0;
export const stageCleared = (progress, stage, difficulty = 0) => (medalsOf(progress, stage, difficulty) & MEDAL_BITS.cleared) !== 0;
export const stageOpen = (progress, stage) => stage === 1 || (stage > 1 && stage <= MOST_STAGE && stageCleared(progress, stage - 1, 0));
export const hardOpen = (progress, stage) => stageOpen(progress, stage) && (medalsOf(progress, stage, 0) & 15) === 15;
export const medalCount = mask => [1, 2, 4, 8].filter(bit => mask & bit).length;
// The stage a go opens on: the first one not yet cleared, or the last.
export const firstStage = progress => { for (let stage = 1; stage <= MOST_STAGE; stage++) if (stageOpen(progress, stage) && !stageCleared(progress, stage, 0)) return stage; return MOST_STAGE; };
export const cheapest = progress => Math.min(...UPGRADES.filter(name => progress.up[name] < MOST_LEVEL).map(name => upgradeCost(progress.up[name])), Infinity);

// ---------------------------------------------------------------------------------------------------------------------
// What a car does with its upgrades.

export function weapons(up, levels = newPower()) {
  const rocketEvery = up.rockets === 0 ? 0 : 1.7 - .15 * up.rockets;
  const boost = 1 + .5 * levels.power;
  return {
    interval: (.16 - .01 * up.gun) * .8 ** levels.speed, damage: (1 + .4 * up.gun) * boost,
    fan: 1 + 2 * levels.fan,
    wings: up.wings === 0 ? 0 : up.wings < 3 ? 2 : 4, wingDamage: (.5 + .15 * up.wings) * boost,
    side: up.side === 0 ? 0 : up.side < 3 ? 2 : 4, sideDamage: (.6 + .15 * up.side) * boost, sideInterval: .32,
    rocketEvery: levels.rocket ? Math.min(rocketEvery || Infinity, 1 / (1 + .4 * levels.rocket)) / (up.rockets ? 1 + .2 * levels.rocket : 1) : rocketEvery,
    rocketDamage: levels.rocket ? Math.max(5 + 2 * levels.rocket, up.rockets ? 5 + up.rockets : 0) * (up.rockets ? 1 + .2 * levels.rocket : 1) : 5 + up.rockets,
    maxHealth: CAR.health + CAR.armourStep * up.armour,
    magnet: STAR.magnet + STAR.magnetStep * up.magnet,
    charges: SPECIAL.charges + (up.special >= 2 ? 1 : 0) + (up.special >= 4 ? 1 : 0), specialBoost: 1 + .25 * up.special,
    shield: 2 * up.shield,
  };
}

export function carWeapons(go, car) {
  const p = driverProgress(go, car.index), w = weapons(p.up, car.power);
  const equipment = go.progress.equipment;
  const level = slot => p.systems[EQUIPMENT[slot][equipment[slot + car.index]]] || 0;
  const defence = EQUIPMENT.defence[equipment['defence' + car.index]];
  const scatter = level('main');
  w.scatterDamage = w.damage * (.45 + .1 * scatter);
  w.scatter = scatter ? 2 : 0;
  if (level('special')) { w.specialBoost *= 1 + .2 * level('special'); w.breaker = true; }
  if (defence === 'plate') w.maxHealth += 20 * level('defence');
  if (defence === 'pull') w.magnet += 14 * level('defence');
  w.blocks = defence === 'block' ? level('defence') : 0;
  return w;
}

// ---------------------------------------------------------------------------------------------------------------------
// A stage's pattern: a list of things that come in at set times, the same every go.

const stageRng = stage => makeRng(7000 + stage * 101);
export function stageScript(stage, difficulty = 0) {
  const spec = STAGES[stage - 1], rng = stageRng(stage), events = [];
  const hard = difficulty === 1;
  const spread = (n, left = 30 * ACROSS, right = 210 * ACROSS) => Array.from({length: n}, (_, i) => n === 1 ? (left + right) / 2 : left + (right - left) * i / (n - 1));
  let t = 3;
  while (t < spec.seconds) {
    const group = rng.pick(spec.groups);
    const more = hard ? 1 : 0;
    if (group === 'line') {
      const n = 4 + more + rng.int(0, 1);
      for (const x of spread(n)) events.push({t, kind: 'bike', x, path: 'drop', amp: 0, dir: 0});
      t += 4.6;
    } else if (group === 'vee') {
      const n = 5 + more, mid = rng.int(70 * ACROSS, 170 * ACROSS);
      for (let i = 0; i < n; i++) events.push({t: t + Math.abs(i - (n - 1) / 2) * .35, kind: 'bike', x: mid + (i - (n - 1) / 2) * 14 * ACROSS, path: 'drop', amp: 0, dir: 0});
      t += 5;
    } else if (group === 'sweep') {
      const n = 4 + more, x = rng.int(70 * ACROSS, 170 * ACROSS), dir = rng.chance(.5) ? 1 : -1;
      for (let i = 0; i < n; i++) events.push({t: t + i * .5, kind: 'bike', x, path: 'sweep', amp: 55 * ACROSS, dir});
      t += 5;
    } else if (group === 'pair') {
      const kind = rng.chance(.5 + .1 * stage) ? 'buggy' : 'bike', n = hard ? 3 : 2;
      for (let i = 0; i < n; i++) events.push({t: t + i * .9, kind: 'buggy', x: (i % 2 ? 205 : 35) * ACROSS, path: 'swoop', amp: 0, dir: i % 2 ? -1 : 1});
      void kind;
      t += 5.5;
    } else if (group === 'truck') {
      const n = hard ? 2 : 1;
      for (let i = 0; i < n; i++) events.push({t: t + i * 1.2, kind: 'truck', x: rng.int(60 * ACROSS, 180 * ACROSS), path: 'drop', amp: 0, dir: 0, carrier: i === 0});
      t += 6;
    } else if (group === 'turrets') {
      const n = 2 + more + (stage > 2 ? 1 : 0), xs = spread(n, 40 * ACROSS, 200 * ACROSS);
      xs.forEach((x, i) => events.push({t: t + i * .35, kind: 'turret', x: clamp(x + rng.int(-14, 14) * ACROSS, 20 * ACROSS, 220 * ACROSS), path: 'ground', amp: 0, dir: 0}));
      t += 4.4;
    }
  }
  // The stranded people, spread over the stage, never in the first or last seconds.
  for (let i = 0; i < spec.people; i++) events.push({t: 6 + (spec.seconds - 12) * (i + .5) / spec.people, kind: 'person', x: rng.int(36 * ACROSS, 204 * ACROSS), path: 'ground', amp: 0, dir: 0});
  events.sort((a, b) => a.t - b.t);
  return events;
}

// ---------------------------------------------------------------------------------------------------------------------
// A go.

function newCar(go, index) {
  const w = carWeapons(go, {index, power: newPower()}), boost = index === 1 && go.twoPlayer ? go.secondBoost : go.boost;
  const maxHealth = w.maxHealth + (boost.thick ? 25 : 0);
  return {index, x: (index === 0 ? 112 : 132) * ACROSS, y: CAR.startY, health: maxHealth, maxHealth, alive: true, invulnerable: 0,
    shield: w.shield, blocks: w.blocks, charges: w.charges + (boost.bang ? 2 : 0), fire: 0, sideFire: .1, rocketIn: 1, vx: 0, vy: 0, hurt: 0,
    power: newPower(), powerHistory: [], powerFlash: 0, powerKind: 'speed'};
}

export function newGo(seed = 1, progress = null, {powerUps = true, loadouts = true, twoPlayer = false} = {}) {
  const go = {
    seed: seed >>> 0, rng: makeRng(seed), powerUps, loadouts, seconds: 0, score: 0, scores: [0, 0], joined: false, wantSecond: false, over: false,
    phase: 'wait', phaseSeconds: WAIT_SECONDS, idleSeconds: 0, progress: cleanProgress(progress), applied: progress != null,
    boost: {thick: false, bang: false}, stage: 1, difficulty: 0, stageTime: 0, scroll: 0, garage: null, cars: [], enemies: [], bullets: [],
    shots: [], stars: [], cards: [], pickups: [], powerDrops: 0, people: [], boss: null, script: [], next: 0, special: {flash: 0}, stageEnd: 0, medals: 0, starFrac: 0,
    twoPlayer: false, secondBoost: {thick: false, bang: false}, starFractions: [0, 0], earnedStars: [0, 0], collected: [0, 0],
    keepDue: false, keepIn: KEEP_SECONDS, popup: null, nextId: 1,
    stats: {hits: 0, spawned: 0, downed: 0, escaped: 0, people: 0, rescued: 0, stars: 0, shots: 0, specials: 0, stagesCleared: 0, bosses: 0},
  };
  if (twoPlayer) enableTwoPlayer(go);
  go.cars = [newCar(go, 0)];
  return go;
}

// The cabinet's record for these initials, handed over after `ready`: it counts only while the go waits for it.
export function applyProgress(go, raw) {
  if (go.phase !== 'wait' || go.applied) return false;
  go.progress = cleanProgress(raw);
  if (go.twoPlayer) enableTwoPlayer(go);
  go.applied = true;
  go.cars = [newCar(go, 0)];
  return true;
}

// Separate ownership in the offered two-player round. Old records keep all their fields.
export const driverProgress = (go, index) => index === 1 && go.twoPlayer ? go.progress.second : go.progress;
export function enableTwoPlayer(go) {
  go.twoPlayer = true;
  go.wantSecond = go.joined = true;
  if (!go.progress.second) {
    const p = copyProgress(go.progress);
    go.progress.second = {stars: 0, up: p.up, systems: p.systems, cards: p.cards};
  }
}

export const secondScore = go => go.joined ? go.scores[1] : null;
export const luckyOn = progress => progress.cards.lucky >= CARD_PIECES;
export const carsAlive = go => go.cars.filter(car => car.alive);
const nearestCar = (go, x, y, accepts = () => true) => carsAlive(go).filter(accepts).reduce((best, car) => !best || Math.hypot(car.x - x, car.y - y) < Math.hypot(best.x - x, best.y - y) ? car : best, null);

function keep(go, events, now = false) {
  if (now) { go.keepIn = KEEP_SECONDS; go.keepDue = false; events.push({type: 'keep', progress: copyProgress(go.progress)}); } else go.keepDue = true;
}

export function startStage(go, stage, difficulty, events = []) {
  const previousCars = go.cars;
  go.stage = stage;
  go.difficulty = difficulty;
  go.stageTime = 0;
  go.script = stageScript(stage, difficulty);
  go.next = 0;
  go.pickups = []; go.powerDrops = 0;
  go.enemies = []; go.bullets = []; go.shots = []; go.stars = []; go.cards = []; go.people = []; go.boss = null;
  go.special.flash = 0;
  go.stageEnd = 0;
  go.stats.hits = 0; go.stats.spawned = 0; go.stats.downed = 0; go.stats.escaped = 0; go.stats.people = 0; go.stats.rescued = 0;
  go.cars = [newCar(go, 0)];
  if (go.wantSecond) { go.cars.push(newCar(go, 1)); go.joined = true; }
  for (const car of go.cars) {
    const previous = previousCars.find(item => item.index === car.index);
    if (previous) { car.power = {...previous.power}; car.powerHistory = [...previous.powerHistory]; }
  }
  go.garage = null;
  go.phase = 'banner';
  go.phaseSeconds = BANNER_SECONDS;
  events.push({type: 'stage', stage, difficulty});
}

function openGarage(go, events, stage) {
  const target = stageOpen(go.progress, stage) ? stage : go.stage;
  go.phase = 'garage';
  go.garage = {cursor: 0, cursors: [0, 0], browsing: [{}, {}], stage: target, difficulty: 0, seconds: GARAGE_SECONDS, refused: [0, 0], short: [0, 0]};
  events.push({type: 'garage'});
}

function useCards(go, index, events) {
  const cards = driverProgress(go, index).cards, boost = index === 0 ? go.boost : go.secondBoost;
  for (const kind of ['thick', 'bang']) if (cards[kind] >= CARD_PIECES && !boost[kind]) {
    cards[kind] -= CARD_PIECES; boost[kind] = true;
    events.push({type: 'cardUsed', kind, player: index});
  }
}

// The go's first moment after the wait: a one-go card is used up; with stars to spend the go opens in the garage.
function begin(go, events) {
  useCards(go, 0, events);
  if (go.twoPlayer) useCards(go, 1, events);
  go.cars = [newCar(go, 0)];
  if (go.boost.thick || go.boost.bang || go.secondBoost.thick || go.secondBoost.bang) keep(go, events, true);
  const stage = firstStage(go.progress);
  if (go.loadouts || go.progress.stars >= cheapest(go.progress)) { go.stage = stage; openGarage(go, events, stage); } else startStage(go, stage, 0, events);
}

function stepGarage(go, inputs, dt, events) {
  const g = go.garage, equipment = go.progress.equipment;
  const rows = go.loadouts ? GARAGE_ROWS : 2 + UPGRADES.length;
  g.seconds -= dt;
  let touched = false;
  for (const index of [0, 1]) g.refused[index] = Math.max(0, g.refused[index] - dt);
  // A refusal is shown for a moment with the stars still needed (0 when the item is already full).
  const refuse = (index, cost, stars) => { g.refused[index] = REFUSED_SECONDS; g.short[index] = cost > stars ? cost - stars : 0; };
  const open = []; for (let s = 1; s <= MOST_STAGE; s++) if (stageOpen(go.progress, s)) open.push(s);
  for (const index of [0, 1]) {
    const input = inputs[index], p = driverProgress(go, index);
    if (!input || (index === 1 && !go.wantSecond)) continue;
    if (index === 1) g.cursor = g.cursors[1];
    if (input.up) { g.cursor = (g.cursor + rows - 1) % rows; touched = true; }
    if (input.down) { g.cursor = (g.cursor + 1) % rows; touched = true; }
    const slot = SLOTS[g.cursor - 2 - UPGRADES.length];
    if (slot) {
      const choices = EQUIPMENT[slot], key = slot + index;
      let choice = g.browsing[index][slot] ?? equipment[key];
      if (input.left || input.right) { choice = (choice + choices.length + (input.right ? 1 : -1)) % choices.length; touched = true; events.push({type: 'move'}); }
      g.browsing[index][slot] = choice;
      if (input.buy) {
        touched = true;
        const name = choices[choice], level = p.systems[name] || 0;
        if (choice === 0 || (level && equipment[key] !== choice)) {
          equipment[key] = choice; events.push({type: 'equip', player: index, name}); keep(go, events, true);
        } else if (level < MOST_LEVEL && p.stars >= systemCost(level)) {
          const cost = systemCost(level); p.stars -= cost; p.systems[name] = level + 1; equipment[key] = choice;
          events.push({type: 'buy', name, cost, level: level + 1}); keep(go, events, true);
        } else { events.push({type: 'refused', name}); refuse(index, level < MOST_LEVEL ? systemCost(level) : 0, p.stars); }
      }
    }
    if (index === 0 && (input.left || input.right) && g.cursor === 0) {
      g.stage = open[(open.indexOf(g.stage) + open.length + (input.right ? 1 : -1)) % open.length];
      if (g.difficulty === 1 && !hardOpen(p, g.stage)) g.difficulty = 0;
      touched = true;
    }
    if (input.buy) {
      touched = true;
      if (g.cursor === 1) { if (index === 0 && hardOpen(p, g.stage)) g.difficulty = 1 - g.difficulty; }
      else if (g.cursor >= 2 && !slot) {
        const name = UPGRADES[g.cursor - 2], level = p.up[name], cost = upgradeCost(level);
        if (level < MOST_LEVEL && p.stars >= cost) {
          p.stars -= cost; p.up[name] = level + 1;
          events.push({type: 'buy', name, level: level + 1, cost});
          keep(go, events, true);
        } else { events.push({type: 'refused', name}); refuse(index, level < MOST_LEVEL ? cost : 0, p.stars); }
      }
    }
    if (index === 0 && input.ride) { events.push({type: 'ride'}); startStage(go, g.stage, g.difficulty, events); return; }
    g.cursors[index] = g.cursor;
    g.cursor = g.cursors[0];
  }
  if (touched) g.seconds = GARAGE_SECONDS;
  if (g.seconds <= 0) { events.push({type: 'ride'}); startStage(go, g.stage, g.difficulty, events); }
}

// ----- an enemy

function spawn(go, event, events) {
  const spec = ENEMIES[event.kind] ?? null;
  if (event.kind === 'person') {
    go.people.push({id: go.nextId++, x: event.x, y: -10, progress: 0});
    go.stats.people++;
    return;
  }
  const hard = go.difficulty === 1;
  const hp = spec.hp * toughness(go).raider;
  const every = spec.fire ? spec.fire.every * (hard ? .85 : 1) : 0;
  go.enemies.push({id: go.nextId++, kind: event.kind, x: event.x, x0: event.x, y: -12, age: 0, hp, maxHp: hp, path: event.path, amp: event.amp,
    dir: event.dir, carrier: !!event.carrier, fireIn: spec.fire ? every * go.rng.range(.45, 1) : 0, every, hit: 0});
  go.stats.spawned++;
}

function enemyShot(go, from, kind, dmg, count, speed) {
  const target = nearestCar(go, from.x, from.y);
  const base = target ? Math.atan2(target.y - from.y, target.x - from.x) : Math.PI / 2;
  const n = kind === 'fan' ? count : 1;
  for (let i = 0; i < n; i++) {
    const angle = kind === 'fan' ? Math.PI / 2 + (i - (n - 1) / 2) * .3 : base;
    go.shots.push({id: go.nextId++, x: from.x, y: from.y + 6, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, dmg});
  }
}

function dropStars(go, at, count, events) {
  for (let i = 0; i < count; i++) go.stars.push({id: go.nextId++, x: at.x + go.rng.range(-8, 8), y: at.y + go.rng.range(-6, 6), vy: SCROLL * .5});
  void events;
}

function creditPoints(go, owner, points) {
  const o = owner === 1 ? 1 : 0;
  go.scores[o] = Math.min(MOST_SCORE, go.scores[o] + points);
  go.score = Math.min(MOST_SCORE, go.scores[0] + go.scores[1]);
}

function killEnemy(go, enemy, owner, events) {
  const spec = ENEMIES[enemy.kind];
  go.enemies.splice(go.enemies.indexOf(enemy), 1);
  go.stats.downed++;
  creditPoints(go, owner, spec.points);
  dropStars(go, enemy, spec.stars, events);
  if (enemy.kind !== 'bike' && go.rng.chance(CARD_CHANCE)) go.cards.push({id: go.nextId++, x: enemy.x, y: enemy.y, kind: go.rng.pick(CARD_KINDS)});
  if (go.powerUps && (enemy.carrier || go.stats.downed % powerDropEvery(go.stage, go.difficulty) === 0)) {
    const kind = POWER_KINDS[go.powerDrops++ % POWER_KINDS.length];
    const pickup = {id: go.nextId++, kind, x: clamp(enemy.x, CAR.left, CAR.right), y: Math.max(0, enemy.y)};
    go.pickups.push(pickup);
    events.push({type: 'powerDrop', ...pickup});
  }
  events.push({type: 'enemyDown', kind: enemy.kind, x: enemy.x, y: enemy.y});
}

function hurtEnemy(go, enemy, dmg, owner, events) {
  enemy.hp -= dmg;
  enemy.hit = .08;
  if (enemy.hp <= 0) killEnemy(go, enemy, owner, events);
  else events.push({type: 'enemyHit', kind: enemy.kind});
}

// ----- the boss

function spawnBoss(go, events) {
  const def = BOSSES[STAGES[go.stage - 1].boss], tough = toughness(go).boss;
  go.boss = {kind: STAGES[go.stage - 1].boss, def, x: FIELD.width / 2, y: -50, age: 0, down: false, parts: def.parts.map(part => ({...part, hp: part.hp * tough,
    maxHp: part.hp * tough, alive: true, fireIn: (part.fire?.offset ?? 0) + 1.8, hit: 0}))};
  events.push({type: 'bossIn', kind: go.boss.kind});
}
export const partPlace = (boss, part) => ({x: boss.x + part.dx, y: boss.y + part.dy});
const standing = (boss, order) => boss.parts.some(part => part.alive && part.order < order);

function hurtPart(go, boss, part, dmg, owner, events) {
  if (standing(boss, part.order)) { events.push({type: 'ping'}); return; }
  part.hp -= dmg;
  part.hit = .08;
  if (part.hp <= 0) {
    part.alive = false;
    creditPoints(go, owner, part.points);
    const at = partPlace(boss, part);
    dropStars(go, at, part.stars, events);
    events.push({type: 'bossPart', id: part.id, x: at.x, y: at.y});
    if (boss.parts.every(item => !item.alive)) {
      boss.down = true;
      go.stats.bosses++;
      creditPoints(go, owner, boss.def.points);
      dropStars(go, boss, boss.def.stars, events);
      go.shots = [];
      go.stageEnd = 1.6;
      events.push({type: 'bossDown', kind: boss.kind, x: boss.x, y: boss.y});
    }
  } else events.push({type: 'bossHit'});
}

function stepBoss(go, dt, events) {
  const boss = go.boss;
  if (!boss) return;
  boss.age += dt;
  if (boss.down) return;
  boss.y = Math.min(boss.def.stops, boss.y + 40 * dt);
  boss.x = FIELD.width / 2 + Math.sin(boss.age * boss.def.swayRate) * boss.def.sway;
  const hard = go.difficulty === 1, speed = hard ? BULLET.enemyHardSpeed : BULLET.enemySpeed;
  for (const part of boss.parts) {
    part.hit = Math.max(0, part.hit - dt);
    if (!part.alive || !part.fire || boss.y < boss.def.stops - 14) continue;
    part.fireIn -= dt;
    if (part.fireIn <= 0) {
      part.fireIn = part.fire.every * (hard ? .85 : 1);
      enemyShot(go, partPlace(boss, part), part.fire.kind, BOSS_SHOT_DAMAGE, part.fire.n ?? 3, speed);
      events.push({type: 'enemyShot'});
    }
  }
}

// ----- the cars

function stepCar(go, car, input, dt, events) {
  car.powerFlash = Math.max(0, car.powerFlash - dt);
  car.invulnerable = Math.max(0, car.invulnerable - dt);
  car.shield = Math.max(0, car.shield - dt);
  car.hurt = Math.max(0, car.hurt - dt);
  const w = carWeapons(go, car);
  const dx = clamp(input?.dx || 0, -1, 1), dy = clamp(input?.dy || 0, -1, 1);
  const x = clamp(car.x + dx * CAR.speed * dt, CAR.left, CAR.right), y = clamp(car.y + dy * CAR.speed * dt, CAR.top, CAR.bottom);
  car.vx = (x - car.x) / dt; car.vy = (y - car.y) / dt;
  car.x = x; car.y = y;
  // The guns fire on their own.
  car.fire -= dt;
  while (car.fire <= 0) {
    car.fire += w.interval;
    for (let i = 0; i < w.fan; i++) {
      const angle = (i - (w.fan - 1) / 2) * .13;
      go.bullets.push({id: go.nextId++, x: car.x, y: car.y - 9, vx: Math.sin(angle) * BULLET.speed,
        vy: -Math.cos(angle) * BULLET.speed, dmg: i === (w.fan - 1) / 2 ? w.damage : w.damage * FAN_OUTER, owner: car.index, kind: 'gun'});
    }
    for (let i = 0; i < w.wings; i++) go.bullets.push({id: go.nextId++, x: car.x + (i % 2 ? 1 : -1) * (i < 2 ? 8 : 13), y: car.y - 6, vx: 0, vy: -BULLET.speed,
      dmg: w.wingDamage, owner: car.index, kind: 'wing'});
    for (const dir of w.scatter ? [-1, 1] : []) go.bullets.push({id: go.nextId++, x: car.x, y: car.y - 9,
      vx: dir * BULLET.speed * .25, vy: -BULLET.speed * .97, dmg: w.scatterDamage, owner: car.index, kind: 'gun'});
    go.stats.shots++;
    if (go.stats.shots % 6 === 0) events.push({type: 'shot'});
  }
  car.sideFire -= dt;
  if (w.side && car.sideFire <= 0) {
    car.sideFire += w.sideInterval;
    for (let i = 0; i < w.side; i++) {
      const dir = i % 2 ? 1 : -1, steep = i < 2 ? .4 : .75;
      go.bullets.push({id: go.nextId++, x: car.x + dir * 6, y: car.y - 4, vx: dir * BULLET.speed * steep, vy: -BULLET.speed * (1 - steep * .35), dmg: w.sideDamage, owner: car.index, kind: 'side'});
    }
  }
  car.rocketIn -= dt;
  if (w.rocketEvery && car.rocketIn <= 0) {
    car.rocketIn += w.rocketEvery;
    go.bullets.push({id: go.nextId++, x: car.x, y: car.y - 4, vx: 0, vy: -60, dmg: w.rocketDamage, owner: car.index, kind: 'rocket', age: 0});
    events.push({type: 'rocket'});
  }
  // The special weapon.
  if (input?.special && car.charges > 0 && car.alive) {
    car.charges--;
    go.stats.specials++;
    go.special.flash = SPECIAL.flashSeconds;
    go.shots = [];
    const boost = w.specialBoost;
    for (const enemy of go.enemies.slice()) if (enemy.y > -6 && enemy.y < FIELD.height) hurtEnemy(go, enemy, SPECIAL.damage * boost * (w.breaker ? .5 : 1), car.index, events);
    if (go.boss && !go.boss.down) for (const part of go.boss.parts) if (part.alive) hurtPart(go, go.boss, part, SPECIAL.bossDamage * boost * (w.breaker ? 2 : 1), car.index, events);
    events.push({type: 'special', player: car.index});
  }
}

function hurtCar(go, car, dmg, events) {
  if (!car.alive || car.invulnerable > 0) return false;
  if (car.shield > 0) { events.push({type: 'shieldHit'}); return true; }
  if (car.blocks > 0) { car.blocks--; car.invulnerable = CAR.invulnerable; events.push({type: 'shieldHit'}); return true; }
  car.health -= dmg;
  car.invulnerable = CAR.invulnerable;
  car.hurt = .3;
  go.stats.hits++;
  events.push({type: 'carHit', player: car.index, dmg});
  if (car.health <= 0) {
    car.health = 0; car.alive = false;
    const kind = car.powerHistory.pop();
    if (kind) {
      car.power[kind]--;
      go.popup = {text: `PLAYER ${car.index + 1}: ${POWER_NAMES[kind]} LEVEL LOST`, seconds: 2};
      events.push({type: 'powerLost', kind, player: car.index});
    }
    events.push({type: 'carDown', player: car.index, x: car.x, y: car.y});
  }
  return true;
}

// ----- one step of play

const rectHit = (ax, ay, aw, ah, bx, by, bw, bh) => Math.abs(ax - bx) <= aw + bw && Math.abs(ay - by) <= ah + bh;

// Sweep the ring relative to the visible car box. Its rounded contact area is the union
// of two side rectangles and four corner circles. Return the first touch (0..1), or Infinity.
function pickupContact(before, car, pickup, previousY) {
  const ax = pickup.x - before.x, ay = previousY - before.y;
  const dx = before.x - car.x, dy = pickup.y - previousY + before.y - car.y;
  const w = PICKUP_CAR.halfWidth, h = PICKUP_CAR.halfHeight, r = POWER.radius;
  if (Math.max(0, Math.abs(ax) - w) ** 2 + Math.max(0, Math.abs(ay) - h) ** 2 <= r * r + 1e-9) return 0;
  let first = Infinity;
  for (const [width, height] of [[w + r, h], [w, h + r]]) {
    let enter = 0, leave = 1;
    for (const [start, delta, half] of [[ax, dx, width], [ay, dy, height]]) {
      if (delta === 0) { if (Math.abs(start) > half) { enter = Infinity; break; } }
      else {
        const t0 = (-half - start) / delta, t1 = (half - start) / delta;
        enter = Math.max(enter, Math.min(t0, t1)); leave = Math.min(leave, Math.max(t0, t1));
      }
    }
    if (enter <= leave) first = Math.min(first, enter);
  }
  const length2 = dx * dx + dy * dy;
  if (length2) for (const x of [-w, w]) for (const y of [-h, h]) {
    const ox = ax - x, oy = ay - y, dot = ox * dx + oy * dy;
    const discriminant = dot * dot - length2 * (ox * ox + oy * oy - r * r);
    if (discriminant < -length2 * 1e-9) continue;
    const t = (-dot - Math.sqrt(Math.max(0, discriminant))) / length2;
    if (t >= 0 && t <= 1) first = Math.min(first, t);
  }
  return first;
}

function stepPlay(go, inputs, dt, events) {
  go.stageTime += dt;
  go.scroll += SCROLL * dt;
  const spec = STAGES[go.stage - 1];
  go.special.flash = Math.max(0, go.special.flash - dt);
  if (go.popup && (go.popup.seconds -= dt) <= 0) go.popup = null;
  // What comes in.
  while (go.next < go.script.length && go.script[go.next].t <= go.stageTime) spawn(go, go.script[go.next++], events);
  if (!go.boss && go.stageTime >= spec.seconds + 4) spawnBoss(go, events);
  const carPaths = new Map();
  for (const car of go.cars) if (car.alive) {
    carPaths.set(car, {x: car.x, y: car.y});
    stepCar(go, car, inputs[car.index], dt, events);
  }
  // The cars' bullets.
  for (const bullet of go.bullets.slice()) {
    if (bullet.kind === 'rocket') {
      bullet.age += dt;
      const target = go.enemies.filter(enemy => enemy.y > 0).reduce((best, enemy) => !best || Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y) < Math.hypot(best.x - bullet.x, best.y - bullet.y) ? enemy : best, null);
      const boss = go.boss && !go.boss.down ? go.boss.parts.find(part => part.alive && !standing(go.boss, part.order)) : null;
      const at = target ?? (boss ? partPlace(go.boss, boss) : null);
      if (at) {
        const angle = Math.atan2(at.y - bullet.y, at.x - bullet.x), now = Math.atan2(bullet.vy, bullet.vx);
        const turn = clamp(((angle - now + Math.PI * 3) % (Math.PI * 2)) - Math.PI, -6 * dt, 6 * dt);
        const speed = Math.min(170, Math.hypot(bullet.vx, bullet.vy) + 260 * dt);
        bullet.vx = Math.cos(now + turn) * speed; bullet.vy = Math.sin(now + turn) * speed;
      } else bullet.vy = Math.max(-170, bullet.vy - 260 * dt);
    }
    bullet.x += bullet.vx * dt; bullet.y += bullet.vy * dt;
    if (bullet.y < -8 || bullet.x < -8 || bullet.x > FIELD.width + 8 || bullet.y > FIELD.height) { go.bullets.splice(go.bullets.indexOf(bullet), 1); continue; }
    let hit = null;
    for (const enemy of go.enemies) {
      const spec2 = ENEMIES[enemy.kind];
      if (enemy.y > -4 && rectHit(bullet.x, bullet.y, 1.5, 3, enemy.x, enemy.y, spec2.halfWidth, spec2.halfHeight)) { hit = {enemy}; break; }
    }
    if (!hit && go.boss && !go.boss.down && go.boss.y > -20) {
      for (const part of go.boss.parts) {
        if (!part.alive) continue;
        const at = partPlace(go.boss, part);
        if (rectHit(bullet.x, bullet.y, 1.5, 3, at.x, at.y, part.halfWidth, part.halfHeight)) { hit = {part}; break; }
      }
    }
    if (!hit) continue;
    go.bullets.splice(go.bullets.indexOf(bullet), 1);
    if (bullet.kind === 'rocket') {
      events.push({type: 'boom', x: bullet.x, y: bullet.y});
      for (const enemy of go.enemies.slice()) if (Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y) <= 16) hurtEnemy(go, enemy, bullet.dmg, bullet.owner, events);
      if (hit.part) hurtPart(go, go.boss, hit.part, bullet.dmg, bullet.owner, events);
    } else if (hit.enemy) { if (go.enemies.includes(hit.enemy)) hurtEnemy(go, hit.enemy, bullet.dmg, bullet.owner, events); }
    else hurtPart(go, go.boss, hit.part, bullet.dmg, bullet.owner, events);
  }
  // The raiders.
  for (const enemy of go.enemies.slice()) {
    const kind = ENEMIES[enemy.kind];
    enemy.age += dt;
    enemy.hit = Math.max(0, enemy.hit - dt);
    if (enemy.path === 'sweep') { enemy.x = enemy.x0 + enemy.dir * enemy.amp * Math.sin(enemy.age * 1.4); enemy.y += kind.speed * dt; }
    else if (enemy.path === 'swoop') { enemy.x += enemy.dir * 34 * ACROSS * dt; enemy.y += kind.speed * dt; }
    else if (enemy.path === 'ground') enemy.y += SCROLL * dt;
    else enemy.y += kind.speed * dt;
    if (enemy.y > FIELD.height + 20 || enemy.x < -24 || enemy.x > FIELD.width + 24) {
      go.enemies.splice(go.enemies.indexOf(enemy), 1);
      go.stats.escaped++;
      continue;
    }
    if (kind.fire && enemy.y > 8 && enemy.y < 250) {
      enemy.fireIn -= dt;
      if (enemy.fireIn <= 0) {
        enemy.fireIn = enemy.every;
        enemyShot(go, enemy, kind.fire.kind, SHOT_DAMAGE, 3, go.difficulty === 1 ? BULLET.enemyHardSpeed : BULLET.enemySpeed);
      }
    }
    if (!kind.ground) for (const car of go.cars) {
      if (car.alive && rectHit(car.x, car.y, CAR.hit, CAR.hit, enemy.x, enemy.y, kind.halfWidth, kind.halfHeight) && hurtCar(go, car, RAM, events)) {
        hurtEnemy(go, enemy, 20, car.index, events);
        break;
      }
    }
  }
  if (go.boss && !go.boss.down) for (const car of go.cars) {
    const b = go.boss;
    if (car.alive && b.y > -10 && rectHit(car.x, car.y, CAR.hit, CAR.hit, b.x, b.y, b.def.halfWidth * .7, b.def.halfHeight * .7)) hurtCar(go, car, RAM, events);
  }
  stepBoss(go, dt, events);
  // The raiders' shots.
  for (const shot of go.shots.slice()) {
    shot.x += shot.vx * dt; shot.y += shot.vy * dt;
    if (shot.y < -6 || shot.y > FIELD.height + 6 || shot.x < -6 || shot.x > FIELD.width + 6) { go.shots.splice(go.shots.indexOf(shot), 1); continue; }
    for (const car of go.cars) {
      if (car.alive && Math.hypot(shot.x - car.x, shot.y - car.y) <= BULLET.enemyRadius + CAR.hit && hurtCar(go, car, shot.dmg, events)) { go.shots.splice(go.shots.indexOf(shot), 1); break; }
    }
  }
  // Stars and cards drift down with the ground; a magnet draws stars in.
  for (const star of go.stars.slice()) {
    const car = nearestCar(go, star.x, star.y, item => Math.hypot(item.x - star.x, item.y - star.y) <= carWeapons(go, item).magnet);
    if (car) {
      const d = Math.hypot(car.x - star.x, car.y - star.y) || 1;
      star.x += (car.x - star.x) / d * STAR.pull * dt; star.y += (car.y - star.y) / d * STAR.pull * dt;
    } else star.y += star.vy * dt;
    if (car && Math.hypot(car.x - star.x, car.y - star.y) <= STAR.pickup) {
      go.stars.splice(go.stars.indexOf(star), 1);
      const p = driverProgress(go, car.index);
      const fraction = go.twoPlayer ? go.starFractions[car.index] : go.starFrac;
      const value = fraction + (luckyOn(p) ? STAR.lucky : 1), whole1 = Math.floor(value);
      if (go.twoPlayer) go.starFractions[car.index] = value - whole1;
      else go.starFrac = value - whole1;
      p.stars = Math.min(99999999, p.stars + whole1);
      go.earnedStars[car.index] += whole1;
      go.stats.stars += whole1;
      keep(go, events);
      events.push({type: 'star', player: car.index});
    } else if (star.y > FIELD.height + 6) go.stars.splice(go.stars.indexOf(star), 1);
  }
  for (const card of go.cards.slice()) {
    card.y += SCROLL * dt;
    const car = nearestCar(go, card.x, card.y);
    if (car && Math.hypot(car.x - card.x, car.y - card.y) <= 11) {
      go.cards.splice(go.cards.indexOf(card), 1);
      const p = driverProgress(go, car.index);
      p.cards[card.kind] = Math.min(99, p.cards[card.kind] + 1);
      go.popup = {text: CARD_NAMES[card.kind], seconds: 1.6};
      keep(go, events, true);
      events.push({type: 'card', player: car.index, kind: card.kind, done: p.cards[card.kind] % CARD_PIECES === 0});
    } else if (card.y > FIELD.height + 6) go.cards.splice(go.cards.indexOf(card), 1);
  }
  // Weapon crates collect on body contact, even still; the magnet never pulls them.
  for (const pickup of go.pickups.slice()) {
    const previousY = pickup.y;
    pickup.y += POWER.drift * dt;
    let car = null, firstTouch = Infinity;
    for (const item of carsAlive(go)) {
      const touch = pickupContact(carPaths.get(item), item, pickup, previousY);
      if (touch < firstTouch || (car && touch === firstTouch && item.index < car.index)) {
        car = item; firstTouch = touch;
      }
    }
    if (car) {
      go.pickups.splice(go.pickups.indexOf(pickup), 1);
      const first = POWER_KINDS.indexOf(pickup.kind);
      const kind = Array.from({length: POWER_KINDS.length}, (_, i) => POWER_KINDS[(first + i) % POWER_KINDS.length])
        .find(name => car.power[name] < POWER.levels);
      if (kind) {
        car.power[kind]++;
        car.powerHistory.push(kind);
        car.fire = 0; car.rocketIn = 0;
      }
      go.collected[car.index]++;
      car.powerFlash = .8; car.powerKind = kind ?? pickup.kind;
      go.popup = {text: `PLAYER ${car.index + 1}: ${kind ? `${POWER_NAMES[kind]} LEVEL ${car.power[kind]}` : 'FULL POWER'}`, seconds: 2};
      events.push({type: kind ? 'powerUp' : 'powerFull', kind: car.powerKind, level: kind ? car.power[kind] : POWER.levels, player: car.index, x: car.x, y: car.y});
    } else if (pickup.y > FIELD.height + POWER.radius) go.pickups.splice(go.pickups.indexOf(pickup), 1);
  }
  // The stranded people: the car holds still over one for a moment to take them in.
  for (const person of go.people.slice()) {
    person.y += SCROLL * dt;
    const car = carsAlive(go).find(item => Math.hypot(item.x - person.x, item.y - person.y) <= RESCUE.radius);
    if (car) {
      if (Math.hypot(car.vx, car.vy) <= RESCUE.speed) person.progress += dt;
      if (person.progress >= RESCUE.seconds) {
        go.people.splice(go.people.indexOf(person), 1);
        go.stats.rescued++;
        creditPoints(go, car.index, RESCUE.points);
        events.push({type: 'rescue', x: person.x, y: person.y});
        continue;
      }
    } else person.progress = 0;
    if (person.y > FIELD.height + 10) go.people.splice(go.people.indexOf(person), 1);
  }
  // The end of a stage: the boss down, then the medals.
  if (go.stageEnd > 0) {
    go.stageEnd -= dt;
    if (go.stageEnd <= 0) clearStage(go, events);
  }
  if (!carsAlive(go).length && !go.over) {
    go.over = true;
    go.phase = 'over';
    keep(go, events, true);
    events.push({type: 'gameOver'});
  }
}

function clearStage(go, events) {
  const s = go.stats;
  let mask = MEDAL_BITS.cleared;
  if (s.downed >= Math.ceil(s.spawned * .7)) mask |= MEDAL_BITS.most;
  if (s.downed >= s.spawned) mask |= MEDAL_BITS.all;
  if (s.hits === 0) mask |= MEDAL_BITS.clean;
  if (s.rescued >= s.people) mask |= MEDAL_BITS.people;
  go.medals = mask;
  const key = medalKey(go.stage, go.difficulty);
  go.progress.medals[key] = (go.progress.medals[key] ?? 0) | mask;
  creditPoints(go, 0, medalCount(mask) * MEDAL_POINTS);
  s.stagesCleared++;
  go.phase = 'clear';
  go.phaseSeconds = CLEAR_SECONDS;
  keep(go, events, true);
  events.push({type: 'stageClear', stage: go.stage, medals: mask});
}

// One step of a go. `inputs` is [first, second]: {dx, dy, special} for a car; the first also {up, down, left, right, buy,
// ride} in the garage (each true for one step when pressed), and the second {join}. Returns the step's events.
export function stepGo(go, inputs = [], dt = STEP_SECONDS) {
  const events = [];
  if (go.over) return events;
  go.seconds += dt;
  // Driver controls reset inactivity in every phase. Automatic guns and crate contact do not.
  const active = inputs.some(input => input && ['dx', 'dy', 'special', 'join', 'up', 'down', 'left', 'right', 'buy', 'ride'].some(key => input[key]));
  go.idleSeconds = active ? 0 : go.idleSeconds + dt;
  if (go.idleSeconds >= 120) {
    go.over = true; go.phase = 'over';
    keep(go, events, true);
    events.push({type: 'gameOver'});
    return events;
  }
  if (inputs[1]?.join && !go.wantSecond) {
    if (inputs[1].independent) {
      enableTwoPlayer(go);
      if (go.phase !== 'wait') { useCards(go, 1, events); keep(go, events, true); }
    }
    go.wantSecond = true;
    if (go.phase === 'play' || go.phase === 'banner') { go.cars.push(newCar(go, 1)); go.joined = true; events.push({type: 'join'}); }
    else go.joined = true;
  }
  if (go.phase === 'wait') {
    go.phaseSeconds -= dt;
    if (go.phaseSeconds <= 0) begin(go, events);
  } else if (go.phase === 'garage') stepGarage(go, inputs, dt, events);
  else if (go.phase === 'banner') {
    for (const car of go.cars) if (car.alive) { car.x = clamp(car.x + clamp(inputs[car.index]?.dx || 0, -1, 1) * CAR.speed * dt, CAR.left, CAR.right); }
    go.scroll += SCROLL * dt;
    go.phaseSeconds -= dt;
    if (go.phaseSeconds <= 0) { go.phase = 'play'; events.push({type: 'go'}); }
  } else if (go.phase === 'play') stepPlay(go, inputs, dt, events);
  else if (go.phase === 'clear') {
    go.phaseSeconds -= dt;
    go.scroll += SCROLL * dt;
    if (go.phaseSeconds <= 0) {
      const next = go.stage < MOST_STAGE && stageOpen(go.progress, go.stage + 1) && go.difficulty === 0 ? go.stage + 1 : go.stage;
      openGarage(go, events, next);
    }
  }
  if (go.phase === 'play' || go.phase === 'banner') {
    go.keepIn -= dt;
    if (go.keepIn <= 0) { go.keepIn = KEEP_SECONDS; if (go.keepDue) keep(go, events, true); }
  }
  return events;
}
