// HOLD THE WALL, the first game in Tin Town's arcade (docs/board/cards/ARCADE-CABINET-1.md, "Design"; the contract
// between cabinet and game is docs/ARCADE.md). Pure rules: no DOM and no Three.js, so a headless suite can play a
// whole go. The game's page (main.js) steps a go at a fixed rate, draws it (screen.js) and plays the sounds its
// events name.
//
// A go is one plain object, changed in place by stepGo. Its randomness comes from the kit's seeded generator, so the
// same seed and the same inputs always play the same go.
//
// THE ONE CENTRAL RULE: every shot is a piece of scrap. The cart's hopper holds HOPPER pieces. A raider who is shot
// drops the scrap he was made of, and the cart catches it back by being under it.
import {makeRng} from '../../kit/seeded.js';

export const GAME_ID = 'hold-the-wall';
export const GAME_TITLE = 'HOLD THE WALL';
// The screen, in screen points: 224 across and 288 down, like an old upright cabinet's tube turned on its side.
export const FIELD = Object.freeze({width: 224, height: 288, top: 30});
export const WALL = Object.freeze({sections: 7, planks: 4, top: 252, depth: 12, sectionWidth: 32});
export const CART = Object.freeze({y: 244, halfWidth: 8, speed: 100, carts: 3, mostCarts: 5, hopper: 12,
  fireGap: .25, bolts: 3, downSeconds: 1.6, shieldSeconds: 1.2});
export const BOLT = Object.freeze({speed: 240, halfWidth: 1, halfHeight: 4});
export const RAIDERS = Object.freeze({
  bike: Object.freeze({hits: 1, points: 10, scrap: 2, halfWidth: 5, halfHeight: 6}),
  buggy: Object.freeze({hits: 2, points: 25, scrap: 3, halfWidth: 7, halfHeight: 6}),
  rig: Object.freeze({hits: 12, points: 250, scrap: 8, halfWidth: 18, halfHeight: 9}),
});
export const SCRAP = Object.freeze({fall: 60, drift: 18, catchPoints: 2, yardSeconds: 1, yardHeight: 70, halfWidth: 3});
export const FIREPOT = Object.freeze({points: 5, halfWidth: 3, halfHeight: 3, rigGap: 1.4, nearest: 5, aimError: 14});
export const PLANK_BONUS = 10;
export const PATCH_PLANKS = 2;
export const EXTRA_CART_EVERY = 3000;
export const BANNER_SECONDS = 2.2;
export const MOST_SCORE = 999999;
export const STEP_SECONDS = 1 / 60;

// What wave n asks of the player. Every number moves the same way as the waves go on, to a limit.
export function wavePlan(wave) {
  const n = Math.max(1, Math.floor(wave));
  return Object.freeze({
    wave: n,
    count: Math.min(30, 4 + 2 * n),
    bikeSpeed: Math.min(72, 20 + 2.5 * n),
    buggySpeed: Math.min(58, 16 + 2 * n),
    gap: Math.max(.5, 1.7 - .1 * n),
    buggyShare: Math.min(.6, .1 * (n - 1)),
    potGap: Math.max(1.4, 4.4 - .3 * n),
    potSpeed: Math.min(140, 70 + 5 * n),
    rig: n % 4 === 0,
  });
}

const sectionAt = x => Math.max(0, Math.min(WALL.sections - 1, Math.floor(x / WALL.sectionWidth)));
const sectionCentre = index => (index + .5) * WALL.sectionWidth;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const overlap = (a, aw, ah, b, bw, bh) => Math.abs(a.x - b.x) <= aw + bw && Math.abs(a.y - b.y) <= ah + bh;

export function newGo(seed = 1) {
  return {
    seed: seed >>> 0, rng: makeRng(seed), seconds: 0,
    score: 0, carts: CART.carts, nextExtra: EXTRA_CART_EVERY, over: false,
    wave: 1, plan: wavePlan(1), phase: 'banner', phaseSeconds: BANNER_SECONDS,
    spawned: 0, spawnSeconds: 0,
    wall: Array.from({length: WALL.sections}, () => WALL.planks),
    cart: {x: FIELD.width / 2, hopper: CART.hopper, fireSeconds: 0, downSeconds: 0, shieldSeconds: 0},
    raiders: [], bolts: [], pots: [], scrap: [], rig: null, yardSeconds: SCRAP.yardSeconds,
    stats: {shots: 0, caught: 0, downed: 0, wavesCleared: 0},
    nextId: 1,
  };
}

export const planksStanding = go => go.wall.reduce((sum, planks) => sum + planks, 0);

function addScore(go, points, events) {
  go.score = Math.min(MOST_SCORE, go.score + points);
  while (go.score >= go.nextExtra) {
    go.nextExtra += EXTRA_CART_EVERY;
    if (go.carts < CART.mostCarts) {
      go.carts++;
      events.push({type: 'extraCart'});
    }
  }
}

function spawnRaider(go) {
  const {rng, plan} = go;
  const kind = rng.chance(plan.buggyShare) ? 'buggy' : 'bike';
  const x = rng.range(16, FIELD.width - 16);
  const target = rng.int(0, WALL.sections - 1);
  go.raiders.push({id: go.nextId++, kind, hits: RAIDERS[kind].hits, x, y: FIELD.top, startX: x,
    targetX: sectionCentre(target), speed: kind === 'bike' ? plan.bikeSpeed : plan.buggySpeed,
    weave: rng.range(6, 18), turn: rng.range(1.6, 3), phase: rng.range(0, Math.PI * 2), age: 0,
    potSeconds: kind === 'buggy' ? plan.potGap * rng.range(.5, 1) : Infinity});
}

function throwPot(go, from, speed) {
  const fall = Math.max(1, CART.y - from.y);
  // Near the cart but never dead on: to one side or the other, by a few points or more.
  const side = go.rng.chance(.5) ? 1 : -1;
  const aim = go.cart.x + side * go.rng.range(FIREPOT.nearest, FIREPOT.aimError);
  const vx = clamp((aim - from.x) * speed / fall, -30, 30);
  go.pots.push({id: go.nextId++, x: from.x, y: from.y + 6, vx, vy: speed});
}

function dropScrap(go, from, count) {
  for (let i = 0; i < count; i++)
    go.scrap.push({id: go.nextId++, x: from.x + go.rng.range(-6, 6), y: from.y, vx: go.rng.range(-SCRAP.drift, SCRAP.drift)});
}

function down(go, raider, events) {
  const kind = RAIDERS[raider.kind];
  addScore(go, kind.points, events);
  dropScrap(go, raider, kind.scrap);
  go.stats.downed++;
  events.push({type: 'raiderDown', kind: raider.kind, points: kind.points});
}

function loseCart(go, events, cause) {
  go.carts--;
  go.cart.downSeconds = CART.downSeconds;
  go.pots = [];
  go.bolts = [];
  events.push({type: 'cartLost', cause});
  if (go.carts <= 0) {
    go.carts = 0;
    go.over = true;
    events.push({type: 'gameOver', score: go.score, wave: go.wave});
  }
}

function hitWall(go, x, events) {
  const index = sectionAt(x);
  if (go.wall[index] <= 0) return false;
  go.wall[index]--;
  events.push({type: 'wallHit', section: index, planks: go.wall[index]});
  return true;
}

// The cart, its gun, and what it catches.
function stepCart(go, input, dt, events) {
  const cart = go.cart;
  const move = clamp(Number(input?.move) || 0, -1, 1);
  cart.x = clamp(cart.x + move * CART.speed * dt, CART.halfWidth, FIELD.width - CART.halfWidth);
  cart.fireSeconds = Math.max(0, cart.fireSeconds - dt);
  cart.shieldSeconds = Math.max(0, cart.shieldSeconds - dt);
  if (input?.fire && cart.fireSeconds <= 0 && go.bolts.length < CART.bolts) {
    cart.fireSeconds = CART.fireGap;
    if (cart.hopper > 0) {
      cart.hopper--;
      go.stats.shots++;
      go.bolts.push({id: go.nextId++, x: cart.x, y: CART.y - 6});
      events.push({type: 'shot', hopper: cart.hopper});
    } else events.push({type: 'empty'});
  }
}

function stepBolts(go, dt, events) {
  for (const bolt of go.bolts) bolt.y -= BOLT.speed * dt;
  go.bolts = go.bolts.filter(bolt => {
    if (bolt.y < FIELD.top - 4) return false;
    const pot = go.pots.find(pot => overlap(bolt, BOLT.halfWidth, BOLT.halfHeight, pot, FIREPOT.halfWidth, FIREPOT.halfHeight));
    if (pot) {
      go.pots = go.pots.filter(other => other !== pot);
      addScore(go, FIREPOT.points, events);
      events.push({type: 'potDown', points: FIREPOT.points});
      return false;
    }
    const targets = go.rig ? [...go.raiders, go.rig] : go.raiders;
    const raider = targets.find(r => overlap(bolt, BOLT.halfWidth, BOLT.halfHeight, r,
      RAIDERS[r.kind].halfWidth, RAIDERS[r.kind].halfHeight));
    if (!raider) return true;
    raider.hits--;
    if (raider.hits > 0) {
      events.push({type: 'raiderHit', kind: raider.kind, hits: raider.hits});
      return false;
    }
    down(go, raider, events);
    if (raider === go.rig) go.rig = null;
    else go.raiders = go.raiders.filter(other => other !== raider);
    return false;
  });
}

function stepRaiders(go, dt, events) {
  const plan = go.plan;
  if (go.spawned < plan.count) {
    go.spawnSeconds -= dt;
    if (go.spawnSeconds <= 0) {
      spawnRaider(go);
      go.spawned++;
      go.spawnSeconds = plan.gap;
    }
  }
  const run = WALL.top - FIELD.top;
  for (const raider of go.raiders) {
    raider.age += dt;
    raider.y += raider.speed * dt;
    const along = clamp((raider.y - FIELD.top) / run, 0, 1);
    const base = raider.startX + (raider.targetX - raider.startX) * along;
    // The weave narrows as a raider closes on the wall, so he hits the section he rode at.
    raider.x = clamp(base + raider.weave * (1 - along) * Math.sin(raider.phase + raider.turn * raider.age), 4, FIELD.width - 4);
    raider.potSeconds -= dt;
    if (raider.potSeconds <= 0 && raider.y < CART.y - 50) {
      throwPot(go, raider, plan.potSpeed);
      events.push({type: 'pot'});
      raider.potSeconds = plan.potGap * go.rng.range(.8, 1.2);
    }
  }
  const arrived = go.raiders.filter(raider => raider.y + RAIDERS[raider.kind].halfHeight >= WALL.top);
  go.raiders = go.raiders.filter(raider => !arrived.includes(raider));
  for (let i = 0; i < arrived.length && !go.over; i++) {
    const raider = arrived[i];
    if (!hitWall(go, raider.x, events)) {
      events.push({type: 'through', section: sectionAt(raider.x)});
      loseCart(go, events, 'through');
      // The field holds still while the cart is down; the riders who arrived with this one wait at the wall and
      // ram it, or ride through, when it moves again.
      if (go.cart.downSeconds > 0) {
        go.raiders.push(...arrived.slice(i + 1));
        break;
      }
    }
  }
}

function stepRig(go, dt, events) {
  const rig = go.rig;
  if (!rig) return;
  rig.x += rig.vx * dt;
  if (rig.x < RAIDERS.rig.halfWidth || rig.x > FIELD.width - RAIDERS.rig.halfWidth) {
    rig.vx = -rig.vx;
    rig.x = clamp(rig.x, RAIDERS.rig.halfWidth, FIELD.width - RAIDERS.rig.halfWidth);
  }
  rig.potSeconds -= dt;
  if (rig.potSeconds <= 0) {
    throwPot(go, rig, go.plan.potSpeed);
    events.push({type: 'pot'});
    rig.potSeconds = FIREPOT.rigGap;
  }
  // The rig drives off when its wave's riders are all spent, and pays nothing.
  if (go.spawned >= go.plan.count && !go.raiders.length) {
    rig.leaving = true;
    rig.vx = Math.sign(rig.vx || 1) * 60;
  }
  if (rig.leaving && (rig.x <= RAIDERS.rig.halfWidth || rig.x >= FIELD.width - RAIDERS.rig.halfWidth)) {
    go.rig = null;
    events.push({type: 'rigGone'});
  }
}

function stepPots(go, dt, events) {
  const cart = go.cart;
  const kept = [];
  for (const pot of go.pots) {
    pot.x = clamp(pot.x + pot.vx * dt, 2, FIELD.width - 2);
    pot.y += pot.vy * dt;
    if (cart.shieldSeconds <= 0 && overlap(pot, FIREPOT.halfWidth, FIREPOT.halfHeight, {x: cart.x, y: CART.y},
      CART.halfWidth, 4)) {
      loseCart(go, events, 'firepot');
      return;
    }
    if (pot.y >= WALL.top) {
      hitWall(go, pot.x, events);
      continue;
    }
    kept.push(pot);
  }
  go.pots = kept;
}

function stepScrap(go, dt, events) {
  const cart = go.cart;
  const kept = [];
  for (const piece of go.scrap) {
    piece.x = clamp(piece.x + piece.vx * dt, 3, FIELD.width - 3);
    piece.y += SCRAP.fall * dt;
    if (Math.abs(piece.x - cart.x) <= CART.halfWidth + SCRAP.halfWidth && piece.y >= CART.y - 7 && piece.y <= CART.y + 4) {
      cart.hopper = Math.min(CART.hopper, cart.hopper + 1);
      go.stats.caught++;
      addScore(go, SCRAP.catchPoints, events);
      events.push({type: 'catch', hopper: cart.hopper});
      continue;
    }
    if (piece.y <= WALL.top + WALL.depth) kept.push(piece);
  }
  go.scrap = kept;
  // The yard throws a piece up near the cart when the gun is empty and nothing is falling, so a go never stalls.
  if (cart.hopper === 0 && !go.scrap.length) {
    go.yardSeconds -= dt;
    if (go.yardSeconds <= 0) {
      go.scrap.push({id: go.nextId++, x: clamp(cart.x + go.rng.range(-40, 40), 16, FIELD.width - 16),
        y: CART.y - SCRAP.yardHeight, vx: 0});
      go.yardSeconds = SCRAP.yardSeconds;
      events.push({type: 'yard'});
    }
  } else go.yardSeconds = SCRAP.yardSeconds;
}

function startWave(go, wave, events) {
  go.wave = wave;
  go.plan = wavePlan(wave);
  go.phase = 'fight';
  go.spawned = 0;
  go.spawnSeconds = 0;
  events.push({type: 'wave', wave});
  if (go.plan.rig) {
    const fromLeft = go.rng.chance(.5);
    go.rig = {id: go.nextId++, kind: 'rig', hits: RAIDERS.rig.hits, x: fromLeft ? RAIDERS.rig.halfWidth : FIELD.width - RAIDERS.rig.halfWidth,
      y: FIELD.top + 16, vx: (fromLeft ? 1 : -1) * (22 + wave), potSeconds: FIREPOT.rigGap, leaving: false};
    events.push({type: 'rig'});
  }
}

function clearWave(go, events) {
  const bonus = PLANK_BONUS * planksStanding(go);
  addScore(go, bonus, events);
  go.stats.wavesCleared++;
  // Then Odessa puts planks back, one at a time on the weakest section (the first of the weakest, from the left).
  for (let i = 0; i < PATCH_PLANKS; i++) {
    const weakest = Math.min(...go.wall);
    if (weakest < WALL.planks) go.wall[go.wall.indexOf(weakest)]++;
  }
  events.push({type: 'waveClear', wave: go.wave, bonus});
  go.pots = [];
  go.bolts = [];
  go.phase = 'banner';
  go.phaseSeconds = BANNER_SECONDS;
  go.nextWave = go.wave + 1;
}

// One step of a go. `input` is {move: -1 to 1, fire: true or false}. Returns the events of this step, in order.
export function stepGo(go, input = {}, dt = STEP_SECONDS) {
  const events = [];
  if (go.over || !(dt > 0)) return events;
  go.seconds += dt;
  const cart = go.cart;
  // A lost cart: the field holds still while the next one comes up, with a full hopper and a moment of cover.
  if (cart.downSeconds > 0) {
    cart.downSeconds = Math.max(0, cart.downSeconds - dt);
    if (cart.downSeconds === 0) {
      cart.x = FIELD.width / 2;
      cart.hopper = CART.hopper;
      cart.shieldSeconds = CART.shieldSeconds;
      events.push({type: 'cartUp'});
    }
    return events;
  }
  stepCart(go, go.phase === 'banner' ? {move: input?.move, fire: false} : input, dt, events);
  if (go.phase === 'banner') {
    stepScrap(go, dt, events);
    go.phaseSeconds -= dt;
    if (go.phaseSeconds <= 0) startWave(go, go.nextWave ?? 1, events);
    return events;
  }
  stepBolts(go, dt, events);
  stepRaiders(go, dt, events);
  if (go.over || cart.downSeconds > 0) return events;
  stepRig(go, dt, events);
  stepPots(go, dt, events);
  if (go.over || cart.downSeconds > 0) return events;
  stepScrap(go, dt, events);
  if (go.spawned >= go.plan.count && !go.raiders.length && !go.rig) clearWave(go, events);
  return events;
}
