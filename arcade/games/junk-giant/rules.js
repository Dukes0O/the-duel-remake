// JUNK GIANT, the arcade's second game (docs/board/cards/ARCADE-JUNK-GIANT.md, "Design" and "Design details"; the
// contract between cabinet and game is docs/ARCADE.md). Pure rules: no DOM and no Three.js, so a headless suite can play
// a whole go. The game's page (main.js) steps a go at a fixed rate, draws it (screen.js) and plays the sounds its events
// name.
//
// A go is one plain object, changed in place by stepGo, which returns the events of that step. Its randomness comes from
// the kit's seeded generator, so the same seed and the same inputs always play the same go.
//
// The mechanics follow the 1980s city-smashing machines: one or two monsters climb a building's left or right edge (and
// cross only on its roof) and punch it down window by window; punching a person or a food in a window eats it and refills the health bar, punching a harm in a
// window hurts; guards, trucks and helicopters fire back; a day ends when every building is down; and a monster that is
// out can be continued for another go's scrap. The names, the monsters, the places and the pictures are our own.
import {makeRng} from '../../kit/seeded.js';

export const GAME_ID = 'junk-giant';
export const GAME_TITLE = 'JUNK GIANT';
// The play field, in points (a point is a quarter of a metre in the picture). The street is the bottom 20 points; a window
// is 10 points on a side. Round 4 (Kyle, 9 December 2026): the buildings dwarf the monsters, a short one about twice a
// monster's height and a tall one about three times, so the field is taller than round 3's 320 by 200 screen.
export const FIELD = Object.freeze({width: 320, height: 260, ground: 240, top: 20});
export const SQUARE = 10;
export const STEP_SECONDS = 1 / 60;
export const MOST_SCORE = 999999;
export const BANNER_SECONDS = 2;
// The first day's banner shows the keys, for up to this long (a punch starts the day sooner).
export const FIRST_BANNER_SECONDS = 8;
export const COUNT_SECONDS = 3;
export const BONUS_SECONDS = 20;

// The two monsters: player 1 is the Junk Giant, Odessa's scrap giant; player 2 is Big Henny, a Home Ground hen grown huge.
export const MONSTERS = Object.freeze([
  Object.freeze({id: 'giant', name: 'JUNK GIANT', shrinks: 'a heap of scrap'}),
  Object.freeze({id: 'henny', name: 'BIG HENNY', shrinks: 'a hen'}),
]);
export const PLACES = Object.freeze(['TIN TOWN', 'THE DEAD MALL', 'RATCHETS WALL', 'THE BONEYARD']);
export const HEALTH = Object.freeze({max: 100, drain: 1.0, struckProof: .5, stun: .4, wireStun: .7, shrink: 1.2});
export const MONSTER = Object.freeze({halfWidth: 14, height: 56, speed: 44, climb: 48, slide: 170, reach: 20, fistY: 26,
  fistHalf: 7, punchGap: .26, punchSeconds: .18, hop: 30, hopSeconds: .55, leap: 70, leapFall: 200, startX: 24, left: 16,
  right: 304, cling: 10, edge: 8, roofIn: 5, eat: .3, joinGap: 60, returnProof: 2});
// ARCADE-JUNK-GIANT-CLIMB: a monster holds a building only beside its left or right edge, his middle `edge` points
// outside it, and takes hold within `cling` of that spot; on the roof he walks between points `roofIn` in from its ends.
// Big Henny pecks (a quicker punch with the beak), her hop is a flap of both wings that strikes both sides at a short reach, and
// off a falling building she flutters down slowly where the Junk Giant slides.
export const HENNY = Object.freeze({peckGap: .2, flapReach: 16, flutterSlide: 72, peckShow: .42, heldShow: .6});
export const CONTINUE = Object.freeze({seconds: 9.9});
export const TOWER = Object.freeze({fallShare: .4, shake: 1, fall: .9, windowFrom: 3, mostRows: 17, left: 52, roomRight: 308});
export const HEAL = Object.freeze({squatter: 6, worker: 6, guard: 8, beans: 14, pie: 18, ham: 22, walker: 5, pilot: 12});
export const HARM = Object.freeze({wire: 12, dynamite: 16, cactus: 7, bullet: 6, shell: 11, burst: 7, smack: 5});
export const SCORE = Object.freeze({smash: 10, hole: 20, squatter: 100, worker: 100, guard: 150, walker: 50, food: 200,
  car: 50, truck: 300, tower: 500, towerDay: 100, heli: 500, pilot: 500, smack: 20, shot: 5, day: 300});
export const FOLK = Object.freeze({squatter: 'person', worker: 'person', guard: 'person', pie: 'food', ham: 'food', beans: 'food',
  wire: 'harm', dynamite: 'harm', cactus: 'harm'});
export const CAR = Object.freeze({halfWidth: 14, halfHeight: 7, models: 5});
export const TRUCK = Object.freeze({halfWidth: 14, halfHeight: 8, hits: 3, speed: 40, stand: 96, shell: 90});
export const HELI = Object.freeze({halfWidth: 13, halfHeight: 6, hits: 3, speed: 78, hover: 2.2, burst: 3, burstGap: .14, bullet: 110, spin: 1.6});
export const GUARD = Object.freeze({range: 130, bullet: 130, firstGap: 2.5});

// Round 4's taller buildings hold more windows, so a day runs about this much longer than round 3's. The gaps between the
// attackers' shots and arrivals, and the health bar's drain, are stretched by the same share, so a day asks as much of a
// player as it did.
export const STRETCH = 1.2;

// What day n asks of the player. Every number moves the same way as the days go on, to a limit.
export function dayPlan(day) {
  const n = Math.max(1, Math.floor(day));
  const taller = Math.min(3, Math.floor((n - 1) / 2));
  const bonus = n % 4 === 0;
  return Object.freeze({
    day: n, place: PLACES[(n - 1) % PLACES.length], bonus,
    towers: bonus ? 3 : Math.min(5, 3 + Math.floor((n - 1) / 3)),
    rowsLeast: 11 + taller, rowsMost: Math.min(TOWER.mostRows, 14 + taller),
    steel: n < 3 || bonus ? 0 : Math.min(.4, .12 * (n - 2)),
    guards: bonus ? 0 : Math.min(9, 3 + n), guardGap: STRETCH * Math.max(2, 3.8 - .3 * n),
    showing: bonus ? 99 : Math.min(16, 9 + n), appearGap: Math.max(.8, 1.6 - .08 * n),
    mix: bonus ? Object.freeze({person: 0, food: 1, harm: 0}) :
      Object.freeze({person: .62, food: .13, harm: Math.min(.3, .15 + .02 * n)}),
    life: bonus ? 99 : Math.max(5, 11 - .5 * n),
    cars: Math.min(22, 9 + 1.5 * n), walkers: bonus ? 0 : Math.max(5, 12 - n),
    trucks: bonus || n < 2 ? 0 : Math.min(3, 1 + Math.floor(n / 3)), truckFirst: 14, truckGap: STRETCH * Math.max(2.6, 4 - .15 * n),
    truckReturn: STRETCH * Math.max(9, 24 - 2 * n),
    helis: bonus || n < 3 ? 0 : n >= 6 ? 2 : 1, heliFirst: 10, heliGap: STRETCH * Math.max(9, 22 - 1.5 * n),
  });
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const near = (ax, ay, aw, ah, bx, by, bw, bh) => Math.abs(ax - bx) <= aw + bw && Math.abs(ay - by) <= ah + bh;
const nextId = go => go.nextId++;
export const towerRight = tower => tower.left + tower.cols * SQUARE;
export const windowIndex = (tower, row, col) => row * tower.cols + col;
// The middle of a window, in screen points.
export const windowCentre = (tower, row, col) => ({x: tower.left + (col + .5) * SQUARE, y: FIELD.ground - (row + .5) * SQUARE});
export const reachHeight = tower => tower.rows * SQUARE - 6;
export const standing = go => go.towers.filter(tower => tower.state === 'standing' || tower.state === 'shaking');
export const alive = monster => monster.state === 'walk';
export const bodyOf = monster => ({x: monster.x, y: FIELD.ground - monster.h - monster.jump - MONSTER.height / 2});
// The point of a monster's fist.
export const fistOf = monster => ({x: monster.x + monster.facing * MONSTER.reach, y: FIELD.ground - monster.h - monster.jump - MONSTER.fistY});
export const healthOf = monster => Math.max(0, Math.ceil(monster.health));
export const scoreOf = (go, player) => go.monsters[player].score;
export const playing = go => go.monsters.filter(monster => monster.state !== 'unjoined');
const heightOf = progress => Math.sin(Math.PI * clamp(progress, 0, 1));

function addScore(go, player, points) {
  const monster = go.monsters[player];
  monster.score = Math.min(MOST_SCORE, monster.score + points);
}

function newMonster(index) {
  return {index, id: MONSTERS[index].id, state: index === 0 ? 'walk' : 'unjoined', x: MONSTER.startX, h: 0, jump: 0, air: 0,
    leaping: 0, on: null, edge: 0, roof: false, facing: 1, health: HEALTH.max, score: 0, struckProof: 0, punchGap: 0, punch: 0, stun: 0, eat: 0,
    hurt: 0, flap: 0, peck: 0, held: null, heldFor: 0, seconds: 0, ask: 0, waiting: false, jumped: false, continues: 0, eaten: 0};
}

export function newGo(seed = 1) {
  const go = {
    seed: seed >>> 0, rng: makeRng(seed), seconds: 0, over: false, nextId: 1, day: 0, plan: null, phase: 'banner',
    phaseSeconds: BANNER_SECONDS, monsters: [newMonster(0), newMonster(1)], towers: [], cars: [], walkers: [], trucks: [],
    shots: [], helis: [], debris: [], timers: {}, tally: null,
    stats: {punches: 0, windows: 0, holes: 0, towers: 0, eaten: 0, food: 0, hits: 0, helis: 0, trucks: 0, cars: 0, days: 0,
      continues: 0, holds: 0, roofs: 0},
  };
  startDay(go, 1, []);
  return go;
}

function startDay(go, day, events) {
  const plan = dayPlan(day), rng = go.rng;
  go.day = day;
  go.plan = plan;
  const cols = Array.from({length: plan.towers}, () => plan.towers === 5 ? 3 : rng.int(3, 4));
  const total = cols.reduce((sum, count) => sum + count * SQUARE, 0);
  const gap = clamp(Math.floor((TOWER.roomRight - TOWER.left - total) / plan.towers), 8, 48);
  let left = TOWER.left;
  go.towers = cols.map((count, index) => {
    const rows = rng.int(plan.rowsLeast, plan.rowsMost);
    const tower = {id: index, left, cols: count, rows, hp: new Array(count * rows).fill(2), folk: new Array(count * rows).fill(null),
      holes: 0, state: 'standing', seconds: 0, need: plan.bonus ? Infinity : Math.ceil(TOWER.fallShare * count * rows)};
    for (let i = 0; i < tower.hp.length; i++) if (rng.chance(plan.steel)) tower.hp[i] = 3;
    left += count * SQUARE + gap;
    return tower;
  });
  go.cars = [];
  go.walkers = [];
  go.trucks = [];
  go.shots = [];
  go.helis = [];
  go.debris = [];
  go.timers = {car: rng.range(3, plan.cars), walker: rng.range(2, plan.walkers), appear: 0, truck: plan.truckFirst, heli: plan.heliFirst,
    bonus: BONUS_SECONDS, guardCooldown: new Map()};
  go.tally = {eaten: 0, food: 0, windows: 0, towers: 0, helis: 0};
  for (let i = 0; i < 2; i++) go.cars.push(newCar(go, rng.range(90, 280), 0));
  // The first of the people in the windows are there as the day opens.
  const first = plan.bonus ? 99 : Math.ceil(plan.showing / 2);
  for (let i = 0; i < first; i++) appear(go);
  for (const monster of go.monsters) {
    if (monster.state === 'unjoined' || monster.state === 'gone') continue;
    monster.x = monster.index === 0 ? MONSTER.startX : MONSTER.startX + MONSTER.joinGap;
    monster.h = 0;
    monster.jump = 0;
    monster.air = 0;
    monster.leaping = 0;
    monster.on = null;
    monster.edge = 0;
    monster.roof = false;
  }
  go.phase = 'banner';
  go.phaseSeconds = day === 1 ? FIRST_BANNER_SECONDS : BANNER_SECONDS;
  events.push({type: 'day', day, place: plan.place, bonus: plan.bonus});
}

function newCar(go, x, vx) {
  return {id: nextId(go), x, vx, model: go.rng.int(0, CAR.models - 1), smashed: false};
}

// Someone or something shows in a window of a standing building that still has glass, if there is room for them.
function appear(go) {
  const plan = go.plan, rng = go.rng;
  const showing = go.towers.reduce((sum, tower) => sum + tower.folk.filter(Boolean).length, 0);
  if (showing >= plan.showing) return;
  const towers = go.towers.filter(tower => tower.state === 'standing');
  if (!towers.length) return;
  const tower = rng.pick(towers);
  for (let tries = 0; tries < 12; tries++) {
    const row = rng.int(TOWER.windowFrom - (plan.bonus ? 1 : 0), tower.rows - 1), col = rng.int(0, tower.cols - 1);
    const index = windowIndex(tower, row, col);
    if (tower.folk[index] || tower.hp[index] <= 0) continue;
    const roll = rng.float();
    const kind = roll < plan.mix.food ? 'food' : roll < plan.mix.food + plan.mix.harm ? 'harm' : 'person';
    let type;
    if (kind === 'food') type = rng.pick(['pie', 'ham', 'beans']);
    else if (kind === 'harm') type = rng.pick(['wire', 'dynamite', 'cactus']);
    else type = rng.chance(Math.min(.5, .22 + .03 * go.day)) && plan.guards > 0 ? 'guard' : rng.pick(['squatter', 'worker']);
    const spot = windowCentre(tower, row, col);
    tower.folk[index] = {id: nextId(go), type, kind: FOLK[type], row, col, x: spot.x, y: spot.y, seconds: 0, cooldown: rng.range(GUARD.firstGap, plan.guardGap)};
    return;
  }
}

// A building's two holds: beside its left edge facing right into it, and beside its right edge facing left.
export const holdsOf = tower => [{tower: tower.id, x: tower.left - MONSTER.edge, edge: -1, facing: 1},
  {tower: tower.id, x: towerRight(tower) + MONSTER.edge, edge: 1, facing: -1}];
// The hold a monster at x can take: the nearest within reach of a standing building's edge, the one he faces into first.
export function holdAt(go, x, facing = 1) {
  let best = null;
  for (const tower of go.towers) {
    if (tower.state !== 'standing') continue;
    for (const hold of holdsOf(tower)) {
      const gap = Math.abs(hold.x - x);
      if (gap > MONSTER.cling) continue;
      const rank = gap - (hold.facing === facing ? .5 : 0);
      if (!best || rank < best.rank) best = {...hold, rank};
    }
  }
  return best;
}
// Where a monster on a roof may stand, end to end.
export const roofEnds = tower => [tower.left + MONSTER.roofIn, towerRight(tower) - MONSTER.roofIn];
export const roofHeight = tower => tower.rows * SQUARE;

function nearestMonster(go, x) {
  let best = null;
  for (const monster of go.monsters) if (alive(monster) && (!best || Math.abs(monster.x - x) < Math.abs(best.x - x))) best = monster;
  return best;
}

function heal(go, monster, amount) {
  monster.health = Math.min(HEALTH.max, monster.health + amount);
}

function damage(go, monster, amount, events, stun = HEALTH.stun, kind = '') {
  if (!alive(monster) || monster.struckProof > 0) return false;
  monster.health -= amount;
  monster.struckProof = HEALTH.struckProof;
  monster.hurt = .3;
  monster.stun = Math.max(monster.stun, stun);
  go.stats.hits++;
  events.push({type: 'hurt', player: monster.index, amount, kind});
  if (monster.health <= 0) shrink(go, monster, events);
  return true;
}

// At nothing the monster shrinks back to its small self: a heap of scrap, or a hen.
function shrink(go, monster, events) {
  monster.health = 0;
  monster.state = 'shrink';
  monster.seconds = 0;
  monster.air = 0;
  monster.jump = 0;
  monster.leaping = 0;
  monster.on = null;
  monster.edge = 0;
  monster.roof = false;
  monster.h = 0;
  events.push({type: 'shrink', player: monster.index});
}

// Something fired at a monster: it flies straight, a punch knocks it out of the air, and it hurts if it lands.
function shoot(go, kind, from, monster, events) {
  const speed = kind === 'bullet' ? GUARD.bullet : kind === 'shell' ? TRUCK.shell : HELI.bullet;
  const to = bodyOf(monster), dx = to.x - from.x, dy = to.y - from.y, length = Math.hypot(dx, dy) || 1;
  go.shots.push({id: nextId(go), kind, x: from.x, y: from.y, vx: dx / length * speed, vy: dy / length * speed});
  events.push({type: 'shot', kind});
}

function stepShots(go, dt, events) {
  go.shots = go.shots.filter(shot => {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.x < -10 || shot.x > FIELD.width + 10 || shot.y < FIELD.top - 20 || shot.y > FIELD.ground + 4) return false;
    for (const monster of go.monsters) {
      if (!alive(monster)) continue;
      const body = bodyOf(monster);
      if (near(shot.x, shot.y, 2, 2, body.x, body.y, MONSTER.halfWidth, MONSTER.height / 2)) {
        damage(go, monster, HARM[shot.kind], events, HEALTH.stun, shot.kind);
        return false;
      }
    }
    return true;
  });
}

function stepFolk(go, dt, events) {
  const plan = go.plan;
  for (const tower of go.towers) {
    for (let index = 0; index < tower.folk.length; index++) {
      const folk = tower.folk[index];
      if (!folk) continue;
      folk.seconds += dt;
      if (tower.state !== 'standing' || folk.seconds > plan.life * (folk.type === 'guard' ? 1.4 : 1)) { tower.folk[index] = null; continue; }
      if (folk.type !== 'guard') continue;
      folk.cooldown -= dt;
      if (folk.cooldown > 0) continue;
      const target = nearestMonster(go, folk.x);
      // A guard fires at a monster within range: across and up or down the face, now that the buildings are tall.
      const body = target && bodyOf(target);
      if (!target || Math.hypot(folk.x - body.x, folk.y - body.y) > GUARD.range) continue;
      folk.cooldown = plan.guardGap * go.rng.range(.8, 1.25);
      shoot(go, 'bullet', {x: folk.x, y: folk.y}, target, events);
    }
  }
  go.timers.appear -= dt;
  if (go.timers.appear <= 0) {
    go.timers.appear = plan.appearGap * go.rng.range(.7, 1.3);
    appear(go);
  }
}

function stepTowers(go, dt, events) {
  for (const tower of go.towers) {
    if (tower.state === 'shaking') {
      tower.seconds += dt;
      if (tower.seconds >= TOWER.shake) {
        tower.state = 'falling';
        tower.seconds = 0;
        tower.folk.fill(null);
        go.stats.towers++;
        go.tally.towers++;
        const by = tower.by ?? 0;
        addScore(go, by, SCORE.tower + SCORE.towerDay * go.day);
        events.push({type: 'towerDown', tower: tower.id, player: by});
      }
    } else if (tower.state === 'falling') {
      tower.seconds += dt;
      if (tower.seconds >= TOWER.fall) { tower.state = 'down'; tower.seconds = 0; }
    }
  }
}

function stepCars(go, dt) {
  const plan = go.plan;
  for (const car of go.cars) car.x += car.vx * dt;
  go.cars = go.cars.filter(car => car.x > -20 && car.x < FIELD.width + 20);
  go.timers.car -= dt;
  if (go.timers.car <= 0) {
    go.timers.car = plan.cars * go.rng.range(.8, 1.3);
    if (go.cars.length < 3) {
      const side = go.rng.chance(.5) ? 1 : -1;
      go.cars.push(newCar(go, side > 0 ? -14 : FIELD.width + 14, side * go.rng.range(16, 24)));
    }
  }
  for (const walker of go.walkers) walker.x += walker.vx * dt;
  go.walkers = go.walkers.filter(walker => walker.x > -12 && walker.x < FIELD.width + 12);
  go.timers.walker -= dt;
  if (go.timers.walker <= 0) {
    go.timers.walker = plan.walkers * go.rng.range(.7, 1.3);
    if (plan.walkers > 0 && go.walkers.length < 4) {
      const side = go.rng.chance(.5) ? 1 : -1;
      go.walkers.push({id: nextId(go), x: side > 0 ? -8 : FIELD.width + 8, vx: side * go.rng.range(24, 34), model: go.rng.int(0, 3)});
    }
  }
}

function stepTrucks(go, dt, events) {
  const plan = go.plan;
  for (const truck of go.trucks) {
    if (truck.state === 'in') {
      truck.x += truck.vx * dt;
      if ((truck.vx > 0 && truck.x >= truck.stop) || (truck.vx < 0 && truck.x <= truck.stop)) truck.state = 'fire';
    } else {
      truck.cooldown -= dt;
      const target = nearestMonster(go, truck.x);
      if (truck.cooldown <= 0 && target) {
        truck.cooldown = plan.truckGap * go.rng.range(.9, 1.3);
        shoot(go, 'shell', {x: truck.x - Math.sign(truck.vx || 1) * 4, y: FIELD.ground - 14}, target, events);
      }
    }
  }
  go.timers.truck -= dt;
  if (go.timers.truck <= 0) {
    go.timers.truck = plan.truckReturn * go.rng.range(.8, 1.2);
    const target = nearestMonster(go, FIELD.width / 2);
    if (plan.trucks > 0 && go.trucks.length < plan.trucks && target) {
      const side = go.rng.chance(.5) ? 1 : -1;
      go.trucks.push({id: nextId(go), x: side > 0 ? -16 : FIELD.width + 16, vx: side * TRUCK.speed, hits: TRUCK.hits, state: 'in',
        stop: clamp(target.x - side * TRUCK.stand, 36, FIELD.width - 36), cooldown: 1.2});
      events.push({type: 'truckIn'});
    }
  }
}

function stepHelis(go, dt, events) {
  const plan = go.plan;
  for (const heli of go.helis) {
    if (heli.state === 'spin') {
      heli.seconds += dt;
      heli.vy += 160 * dt;
      heli.x += heli.vx * dt;
      heli.y += heli.vy * dt;
    } else if (heli.state === 'in') {
      heli.x += heli.dir * HELI.speed * dt;
      if ((heli.dir > 0 && heli.x >= heli.stop) || (heli.dir < 0 && heli.x <= heli.stop)) { heli.state = 'hover'; heli.seconds = 0; heli.burst = 0; heli.cooldown = .5; }
    } else if (heli.state === 'hover') {
      heli.seconds += dt;
      heli.cooldown -= dt;
      const target = nearestMonster(go, heli.x);
      if (target && heli.burst > 0 && heli.cooldown <= 0) {
        heli.burst--;
        heli.cooldown = HELI.burstGap;
        shoot(go, 'burst', {x: heli.x, y: heli.y + 5}, target, events);
      } else if (heli.burst === 0 && heli.cooldown <= 0 && heli.seconds < HELI.hover - .6) {
        heli.burst = HELI.burst;
        heli.cooldown = 0;
      }
      if (heli.seconds >= HELI.hover) heli.state = 'out';
    } else heli.x += heli.dir * HELI.speed * 1.2 * dt;
  }
  go.helis = go.helis.filter(heli => heli.x > -30 && heli.x < FIELD.width + 30 && heli.y > -20 && heli.seconds < HELI.spin + 1.5);
  go.timers.heli -= dt;
  if (go.timers.heli > 0 || plan.helis === 0) return;
  go.timers.heli = plan.heliGap * go.rng.range(.8, 1.2);
  if (go.helis.length >= plan.helis) return;
  const target = nearestMonster(go, FIELD.width / 2);
  if (!target) return;
  const dir = go.rng.chance(.5) ? 1 : -1;
  const tallest = Math.max(...standing(go).map(reachHeight), 40);
  go.helis.push({id: nextId(go), x: dir > 0 ? -20 : FIELD.width + 20, y: FIELD.ground - tallest * go.rng.range(.55, .9) - MONSTER.fistY, dir,
    state: 'in', seconds: 0, burst: 0, cooldown: 0, hits: HELI.hits, vx: 0, vy: 0,
    stop: clamp(target.x + go.rng.range(-50, 50), 40, FIELD.width - 40)});
  events.push({type: 'heliIn'});
}

function stepDebris(go, dt) {
  for (const piece of go.debris) {
    piece.age += dt;
    piece.vy += 260 * dt;
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
  }
  go.debris = go.debris.filter(piece => piece.age < 1.6);
}

function wantsAnything(input) {
  return !!input && (Math.abs(input.move || 0) > .2 || Math.abs(input.climb || 0) > .2 || input.punch || input.jump);
}

function stepMonster(go, monster, input, dt, events) {
  input ??= {};
  if (monster.state === 'unjoined') {
    // Player 2 drops in at any time by pressing any of their keys.
    if (wantsAnything(input) && (go.phase === 'play' || go.phase === 'banner') && alive(go.monsters[0]) + alive(go.monsters[1]) >= 0) {
      const other = go.monsters.find(item => item !== monster && alive(item));
      monster.state = 'walk';
      monster.health = HEALTH.max;
      monster.x = clamp((other?.x ?? MONSTER.startX) + MONSTER.joinGap, MONSTER.left, MONSTER.right);
      monster.h = 0;
      monster.struckProof = MONSTER.returnProof;
      events.push({type: 'join', player: monster.index});
    }
    return;
  }
  monster.seconds += dt;
  if (monster.state === 'shrink') {
    if (monster.seconds >= HEALTH.shrink) { monster.state = 'out'; monster.ask = CONTINUE.seconds; monster.waiting = false; events.push({type: 'out', player: monster.index}); }
    return;
  }
  if (monster.state === 'out') {
    if (!monster.waiting) {
      monster.ask -= dt;
      if (monster.ask <= 0) { monster.state = 'gone'; events.push({type: 'gone', player: monster.index}); }
    }
    return;
  }
  if (monster.state !== 'walk') return;
  monster.struckProof = Math.max(0, monster.struckProof - dt);
  monster.punchGap = Math.max(0, monster.punchGap - dt);
  monster.punch = Math.max(0, monster.punch - dt);
  monster.hurt = Math.max(0, monster.hurt - dt);
  monster.eat = Math.max(0, monster.eat - dt);
  monster.flap = Math.max(0, monster.flap - dt);
  // Only the picture reads these: how long Big Henny's peck shows, and what she holds in her beak.
  monster.peck = Math.max(0, monster.peck - dt);
  monster.heldFor = Math.max(0, monster.heldFor - dt);
  monster.stun = Math.max(0, monster.stun - dt);
  if (go.phase === 'play' && !go.plan.bonus) {
    monster.health -= HEALTH.drain * dt;
    if (monster.health <= 0) { shrink(go, monster, events); return; }
  }
  const hanging = monster.on === null ? null : go.towers[monster.on];
  if (hanging && hanging.state !== 'standing' && hanging.state !== 'shaking') {
    // The building it hung on, or stood on, is falling: down with it to the street, unhurt.
    monster.roof = false;
    monster.h = Math.max(0, monster.h - (monster.index === 1 ? HENNY.flutterSlide : MONSTER.slide) * dt);
    if (monster.h === 0) { monster.on = null; monster.edge = 0; }
    return;
  }
  const jumpHeld = !!input.jump, jumpPressed = jumpHeld && !monster.jumped;
  monster.jumped = jumpHeld;
  if (monster.leaping !== 0) {
    // Off a wall: away from it and down to the street.
    monster.x = clamp(monster.x + monster.leaping * MONSTER.leap * dt, MONSTER.left, MONSTER.right);
    monster.h = Math.max(0, monster.h - MONSTER.leapFall * dt);
    if (monster.h === 0) { monster.leaping = 0; monster.on = null; monster.edge = 0; }
    return;
  }
  if (monster.air > 0) {
    monster.air = Math.max(0, monster.air - dt);
    monster.jump = MONSTER.hop * heightOf(1 - monster.air / MONSTER.hopSeconds);
    if (monster.air === 0) monster.jump = 0;
  }
  if (monster.stun > 0 || go.phase === 'count') return;
  const move = clamp(Number(input.move) || 0, -1, 1), climb = clamp(Number(input.climb) || 0, -1, 1);
  if (jumpPressed) {
    if (monster.on !== null && monster.h > 0) {
      // Off a wall or the roof: away from the building's middle.
      const tower = go.towers[monster.on];
      monster.leaping = monster.x < tower.left + tower.cols * SQUARE / 2 ? -1 : 1;
      monster.facing = -monster.leaping;
      monster.roof = false;
      monster.edge = 0;
      return;
    }
    if (monster.air === 0 && monster.h === 0) {
      monster.air = MONSTER.hopSeconds;
      events.push({type: 'jump', player: monster.index});
      if (monster.index === 1) flap(go, monster, events);
    }
  }
  const tower = monster.on === null ? null : go.towers[monster.on];
  if (tower && monster.roof) {
    // On the roof: he walks along it, and off an end (or down) he climbs over that end onto the hold below it.
    const [low, high] = roofEnds(tower);
    if (Math.abs(move) > .2) {
      monster.facing = Math.sign(move);
      monster.x += Math.sign(move) * MONSTER.speed * dt;
    }
    const over = monster.x < low ? -1 : monster.x > high ? 1 : climb < -.2 ? (monster.x < (low + high) / 2 ? -1 : 1) : 0;
    if (over) {
      const hold = holdsOf(tower)[over < 0 ? 0 : 1];
      monster.roof = false;
      monster.edge = hold.edge;
      monster.x = hold.x;
      monster.facing = hold.facing;
      monster.h = reachHeight(tower);
    } else monster.x = clamp(monster.x, low, high);
  } else if (tower) {
    // On a wall: left and right do nothing; up and down climb, and at the top up (or a move into the building) steps
    // onto the roof.
    const into = Math.abs(move) > .2 && Math.sign(move) === monster.facing;
    if (monster.h >= reachHeight(tower) - 1e-9 && (climb > .2 || into)) {
      monster.roof = true;
      monster.edge = 0;
      monster.h = roofHeight(tower);
      go.stats.roofs++;
      monster.x = monster.facing > 0 ? roofEnds(tower)[0] : roofEnds(tower)[1];
    } else if (climb !== 0) {
      monster.h = clamp(monster.h + climb * MONSTER.climb * dt, 0, reachHeight(tower));
      if (monster.h === 0) { monster.on = null; monster.edge = 0; }
    }
  } else {
    if (Math.abs(move) > .2) {
      monster.facing = Math.sign(move);
      monster.x += Math.sign(move) * MONSTER.speed * dt;
    }
    monster.x = clamp(monster.x, MONSTER.left, MONSTER.right);
    // Up takes hold of a building only beside one of its edges.
    const hold = climb > .2 && monster.air === 0 ? holdAt(go, monster.x, monster.facing) : null;
    if (hold) {
      monster.on = hold.tower;
      monster.edge = hold.edge;
      monster.x = hold.x;
      monster.facing = hold.facing;
      monster.h = Math.min(reachHeight(go.towers[hold.tower]), climb * MONSTER.climb * dt);
      go.stats.holds++;
      events.push({type: 'hold', player: monster.index, tower: hold.tower, edge: hold.edge});
    }
  }
  if (input.punch && monster.punchGap <= 0) punch(go, monster, events);
}

function eat(go, monster, type, events) {
  const amount = HEAL[type], kind = FOLK[type] ?? 'person';
  heal(go, monster, amount);
  monster.eat = MONSTER.eat;
  if (kind === 'person') { monster.held = type; monster.heldFor = HENNY.heldShow; }
  monster.eaten++;
  go.stats.eaten++;
  go.tally.eaten++;
  if (kind === 'food') { go.stats.food++; go.tally.food++; }
  addScore(go, monster.index, kind === 'food' ? SCORE.food : SCORE[type] ?? SCORE.walker);
  events.push({type: 'eat', player: monster.index, what: type, kind});
}

function punch(go, monster, events) {
  const fist = fistOf(monster), reach = MONSTER.fistHalf;
  monster.punchGap = monster.index === 1 ? HENNY.peckGap : MONSTER.punchGap;
  monster.punch = MONSTER.punchSeconds;
  if (monster.index === 1) monster.peck = HENNY.peckShow;
  go.stats.punches++;
  events.push({type: 'punch', player: monster.index});
  // Anything in the air in front of the fist is knocked down.
  go.shots = go.shots.filter(shot => {
    if (!near(shot.x, shot.y, 2, 2, fist.x, fist.y, reach + 3, reach + 3)) return true;
    addScore(go, monster.index, SCORE.shot);
    events.push({type: 'knock', kind: shot.kind});
    return false;
  });
  // The other monster.
  for (const other of go.monsters) {
    if (other === monster || !alive(other)) continue;
    const body = bodyOf(other);
    if (!near(fist.x, fist.y, reach, reach, body.x, body.y, MONSTER.halfWidth, MONSTER.height / 2)) continue;
    if (damage(go, other, HARM.smack, events, HEALTH.stun, 'smack')) {
      other.x = clamp(other.x + monster.facing * 10, MONSTER.left, MONSTER.right);
      addScore(go, monster.index, SCORE.smack);
      events.push({type: 'smack', player: monster.index});
    }
    return;
  }
  for (const heli of go.helis) {
    if (heli.state === 'spin' || !near(heli.x, heli.y, HELI.halfWidth, HELI.halfHeight, fist.x, fist.y, reach, reach)) continue;
    const cockpit = (fist.x - heli.x) * heli.dir > 0;
    if (cockpit) {
      heal(go, monster, HEAL.pilot);
      monster.eat = MONSTER.eat;
      monster.held = 'pilot';
      monster.heldFor = HENNY.heldShow;
      addScore(go, monster.index, SCORE.pilot + SCORE.heli);
      go.stats.eaten++;
      go.tally.eaten++;
      events.push({type: 'eat', player: monster.index, what: 'pilot', kind: 'person'});
      heli.hits = 0;
    } else {
      heli.hits--;
      events.push({type: 'heliHit'});
      if (heli.hits > 0) return;
      addScore(go, monster.index, SCORE.heli);
    }
    heli.state = 'spin';
    heli.seconds = 0;
    heli.vx = monster.facing * 70;
    heli.vy = -60;
    go.stats.helis++;
    go.tally.helis++;
    events.push({type: 'heliDown', player: monster.index});
    return;
  }
  if (monster.h <= 2 && monster.jump <= 2) {
    // On the street, the fist is low: a truck is hit, people running by are eaten and cars are smashed.
    const ahead = x => (x - monster.x) * monster.facing >= -4 && Math.abs(x - monster.x) <= MONSTER.reach + 10;
    const truck = go.trucks.find(item => ahead(item.x));
    if (truck) {
      truck.hits--;
      events.push({type: 'truckHit'});
      if (truck.hits <= 0) {
        go.trucks.splice(go.trucks.indexOf(truck), 1);
        addScore(go, monster.index, SCORE.truck);
        go.stats.trucks++;
        events.push({type: 'truckSmashed', player: monster.index});
      }
      return;
    }
    const walker = go.walkers.find(item => ahead(item.x));
    if (walker) {
      go.walkers.splice(go.walkers.indexOf(walker), 1);
      heal(go, monster, HEAL.walker);
      monster.eat = MONSTER.eat;
      monster.held = 'walker';
      monster.heldFor = HENNY.heldShow;
      addScore(go, monster.index, SCORE.walker);
      go.stats.eaten++;
      go.tally.eaten++;
      events.push({type: 'eat', player: monster.index, what: 'walker', kind: 'person'});
      return;
    }
    const car = go.cars.find(item => ahead(item.x));
    if (car) {
      go.cars.splice(go.cars.indexOf(car), 1);
      addScore(go, monster.index, SCORE.car);
      go.stats.cars++;
      events.push({type: 'carSmashed', player: monster.index});
      return;
    }
  }
  const target = punchTarget(go, monster);
  if (!target) return;
  const {tower, row, col} = target, index = windowIndex(tower, row, col);
  const folk = tower.folk[index];
  tower.folk[index] = null;
  tower.hp[index]--;
  if (folk?.kind === 'harm') {
    damage(go, monster, HARM[folk.type], events, folk.type === 'wire' ? HEALTH.wireStun : HEALTH.stun, folk.type);
    events.push({type: 'harm', what: folk.type, player: monster.index, tower: tower.id, row, col});
  } else if (folk) eat(go, monster, folk.type, events);
  if (tower.hp[index] > 0) {
    addScore(go, monster.index, SCORE.smash);
    go.stats.windows++;
    go.tally.windows++;
    events.push({type: 'smash', tower: tower.id, row, col});
    return;
  }
  tower.holes++;
  go.stats.holes++;
  addScore(go, monster.index, SCORE.hole);
  events.push({type: 'hole', tower: tower.id, row, col});
  if (tower.holes >= tower.need) {
    tower.state = 'shaking';
    tower.seconds = 0;
    tower.by = monster.index;
    events.push({type: 'towerShake', tower: tower.id});
  }
}

// The window a punch lands on, if any. From a hold: at the fist's row, the edge column's window, or once that is a hole
// the next column in. From the roof: down into the column under the fist, its top row, or once that is a hole the row
// under it. On the street: a ground-floor window in front of the fist.
export function punchTarget(go, monster) {
  const tower = monster.on === null ? null : go.towers[monster.on];
  const standingAt = (row, col) => row >= 0 && row < tower.rows && col >= 0 && col < tower.cols && tower.hp[windowIndex(tower, row, col)] > 0;
  if (tower && monster.h > 0) {
    if (tower.state !== 'standing') return null;
    if (monster.roof) {
      const col = clamp(Math.floor((monster.x + monster.facing * SQUARE * .6 - tower.left) / SQUARE), 0, tower.cols - 1);
      for (const row of [tower.rows - 1, tower.rows - 2]) if (standingAt(row, col)) return {tower, row, col};
      return null;
    }
    const row = Math.floor((monster.h + monster.jump + MONSTER.fistY) / SQUARE);
    const cols = monster.edge < 0 ? [0, 1] : [tower.cols - 1, tower.cols - 2];
    for (const col of cols) if (standingAt(row, col)) return {tower, row, col};
    return null;
  }
  const fist = fistOf(monster);
  const street = go.towers.find(item => item.state === 'standing' && fist.x >= item.left && fist.x < towerRight(item));
  if (!street) return null;
  const row = Math.floor((monster.h + monster.jump + MONSTER.fistY) / SQUARE), col = Math.floor((fist.x - street.left) / SQUARE);
  if (row < 0 || row >= street.rows || col < 0 || col >= street.cols || street.hp[windowIndex(street, row, col)] <= 0) return null;
  return {tower: street, row, col};
}

// Big Henny's wings beat as she hops: everything within a short reach on both sides at once is struck, at street height.
function flap(go, monster, events) {
  const reach = HENNY.flapReach + MONSTER.halfWidth, strike = x => Math.abs(x - monster.x) <= reach;
  monster.flap = .3;
  events.push({type: 'flap', player: monster.index});
  go.shots = go.shots.filter(shot => {
    const body = bodyOf(monster);
    if (!near(shot.x, shot.y, 2, 2, body.x, body.y, reach, MONSTER.height / 2)) return true;
    addScore(go, monster.index, SCORE.shot);
    events.push({type: 'knock', kind: shot.kind});
    return false;
  });
  for (const walker of go.walkers.filter(item => strike(item.x))) {
    go.walkers.splice(go.walkers.indexOf(walker), 1);
    heal(go, monster, HEAL.walker);
    addScore(go, monster.index, SCORE.walker);
    go.stats.eaten++;
    go.tally.eaten++;
    monster.eaten++;
    events.push({type: 'eat', player: monster.index, what: 'walker', kind: 'person'});
  }
  for (const car of go.cars.filter(item => strike(item.x))) {
    go.cars.splice(go.cars.indexOf(car), 1);
    addScore(go, monster.index, SCORE.car);
    go.stats.cars++;
    events.push({type: 'carSmashed', player: monster.index});
  }
  for (const truck of go.trucks.filter(item => strike(item.x))) {
    truck.hits--;
    events.push({type: 'truckHit'});
    if (truck.hits <= 0) {
      go.trucks.splice(go.trucks.indexOf(truck), 1);
      addScore(go, monster.index, SCORE.truck);
      go.stats.trucks++;
      events.push({type: 'truckSmashed', player: monster.index});
    }
  }
  for (const other of go.monsters) {
    if (other === monster || !alive(other) || Math.abs(other.x - monster.x) > reach + MONSTER.halfWidth) continue;
    if (damage(go, other, HARM.smack, events, HEALTH.stun, 'smack')) {
      other.x = clamp(other.x + Math.sign(other.x - monster.x || 1) * 10, MONSTER.left, MONSTER.right);
      addScore(go, monster.index, SCORE.smack);
      events.push({type: 'smack', player: monster.index});
    }
  }
}

// A monster that is out asks for a continue with its punch key; the cabinet takes the scrap and answers.
export function canContinue(go, player) {
  const monster = go.monsters[player];
  return !go.over && monster.state === 'out' && !monster.waiting && monster.ask > 0;
}

export function askContinue(go, player) {
  if (!canContinue(go, player)) return false;
  go.monsters[player].waiting = true;
  return true;
}

export function answerContinue(go, player, ok, events = []) {
  const monster = go.monsters[player];
  if (monster.state !== 'out' || !monster.waiting) return false;
  monster.waiting = false;
  if (!ok) { monster.state = 'gone'; events.push({type: 'gone', player}); return false; }
  const other = go.monsters.find(item => item !== monster && alive(item));
  monster.state = 'walk';
  monster.health = HEALTH.max;
  monster.struckProof = MONSTER.returnProof;
  monster.x = clamp(other ? other.x + (player === 0 ? -MONSTER.joinGap : MONSTER.joinGap) : MONSTER.startX, MONSTER.left, MONSTER.right);
  monster.h = 0;
  monster.on = null;
  monster.edge = 0;
  monster.roof = false;
  monster.stun = 0;
  monster.continues++;
  go.stats.continues++;
  events.push({type: 'continue', player});
  return true;
}

// One step of a go. `inputs` is one {move: -1..1, climb: -1..1, punch, jump} for each player. Returns the step's events.
export function stepGo(go, inputs = [], dt = STEP_SECONDS) {
  const events = [];
  if (go.over) return events;
  go.seconds += dt;
  if (go.phase === 'banner') {
    go.phaseSeconds -= dt;
    // The first day's banner, with the keys on it, ends at player 1's punch once it has shown for a moment.
    if (go.day === 1 && inputs[0]?.punch && go.phaseSeconds < FIRST_BANNER_SECONDS - 1) go.phaseSeconds = 0;
    if (go.phaseSeconds <= 0) go.phase = 'play';
    for (const monster of go.monsters) if (monster.state === 'unjoined') stepMonster(go, monster, inputs[monster.index], dt, events);
    return events;
  }
  if (go.phase === 'count') {
    go.phaseSeconds -= dt;
    stepDebris(go, dt);
    for (const monster of go.monsters) stepMonster(go, monster, null, dt, events);
    if (go.phaseSeconds <= 0) startDay(go, go.day + 1, events);
    finish(go, events);
    return events;
  }
  for (const monster of go.monsters) stepMonster(go, monster, inputs[monster.index], dt, events);
  stepTowers(go, dt, events);
  stepCars(go, dt);
  stepFolk(go, dt, events);
  stepDebris(go, dt);
  stepShots(go, dt, events);
  stepTrucks(go, dt, events);
  stepHelis(go, dt, events);
  if (go.plan.bonus) {
    go.timers.bonus -= dt;
    if (go.timers.bonus <= 0 && go.phase === 'play') endDay(go, events);
  } else if (go.phase === 'play' && go.towers.every(tower => tower.state === 'down')) endDay(go, events);
  finish(go, events);
  return events;
}

function endDay(go, events) {
  go.phase = 'count';
  go.phaseSeconds = COUNT_SECONDS;
  go.trucks = [];
  go.shots = [];
  go.stats.days++;
  const bonus = go.plan.bonus ? 0 : SCORE.day * go.day;
  for (const monster of go.monsters) if (alive(monster)) addScore(go, monster.index, bonus);
  events.push({type: 'dayDone', day: go.day, bonus, tally: {...go.tally}});
}

// The go ends when every monster that joined is gone for good.
function finish(go, events) {
  if (go.over || !go.monsters.every(monster => monster.state === 'gone' || monster.state === 'unjoined')) return;
  go.over = true;
  go.phase = 'over';
  events.push({type: 'gameOver'});
}
