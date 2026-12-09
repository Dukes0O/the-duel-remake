// A scripted player for Junk Giant (docs/board/cards/ARCADE-JUNK-GIANT.md, "The scripted player"), used by the rules
// suite and by the tuning of the days. It plays as a steady, unhurried person would: it climbs to a window, punches it,
// eats what it reaches (more eagerly when its bar is low), skips windows with something harmful in them, and never
// dodges. It reads only the go (arcade/games/junk-giant/rules.js) and returns a player's input for one step.
import {FIELD, HEAL, MONSTER, SQUARE, fistOf, alive, reachHeight, towerAt, towerRight, windowCentre, windowIndex} from '../arcade/games/junk-giant/rules.js';

export function createBot({player = 0, think = 12, patience = 7} = {}) {
  let target = null, age = 0, frame = 0;
  const choose = (go, monster) => {
    const hungry = monster.health < 70 ? 1 : 0;
    let best = null;
    const consider = (candidate, value, time) => {
      const score = value / (time + .5);
      if (!best || score > best.score) best = {...candidate, score};
    };
    for (const tower of go.towers) {
      if (tower.state !== 'standing') continue;
      const change = monster.on === tower.id ? 0 : monster.h > 2 ? 3 : 1;
      for (let row = 2; row < tower.rows; row++) for (let col = 0; col < tower.cols; col++) {
        const index = windowIndex(tower, row, col);
        if (tower.hp[index] <= 0) continue;
        const folk = tower.folk[index];
        if (folk?.kind === 'harm') continue;
        const spot = windowCentre(tower, row, col);
        const dh = Math.abs(Math.max(0, row * SQUARE + 5 - MONSTER.fistY) - monster.h);
        const time = Math.abs(spot.x - monster.x) / MONSTER.speed + dh / MONSTER.climb + change;
        const value = folk ? (folk.kind === 'food' ? 3 + hungry * 4 : 1.5 + hungry * 2) : 1;
        consider({kind: 'window', tower: tower.id, row, col, x: spot.x}, value, time);
      }
    }
    for (const walker of go.walkers) {
      const time = (Math.abs(walker.x - monster.x) + (monster.h > 2 ? 40 : 0)) / MONSTER.speed + (monster.h > 2 ? 3 : 0);
      consider({kind: 'walker', id: walker.id, x: walker.x}, 1.2 + hungry * 2, time);
    }
    return best;
  };
  return function play(go) {
    const monster = go.monsters[player], input = {move: 0, climb: 0, punch: false, jump: false};
    if (!alive(monster) || go.phase !== 'play' && go.phase !== 'banner') return input;
    frame++;
    age += 1;
    const stale = !target || age > patience * 60 ||
      (target.kind === 'window' && (go.towers[target.tower].state !== 'standing' || go.towers[target.tower].hp[windowIndex(go.towers[target.tower], target.row, target.col)] <= 0)) ||
      (target.kind === 'walker' && !go.walkers.some(item => item.id === target.id));
    if (stale || frame % think === 0 && target.kind === 'walker') { target = choose(go, monster); age = 0; }
    if (!target) return input;
    if (target.kind === 'walker') {
      const walker = go.walkers.find(item => item.id === target.id);
      if (monster.h > 2) { input.climb = -1; return input; }
      const gap = walker.x - monster.x;
      monster.facing = Math.sign(gap) || monster.facing;
      if (Math.abs(gap) > MONSTER.reach) input.move = Math.sign(gap);
      else { input.punch = true; input.move = Math.sign(gap) * .3; }
      return input;
    }
    const tower = go.towers[target.tower], spot = windowCentre(tower, target.row, target.col);
    // Stand to the window's left and face right if the face allows it, else to its right.
    const low = tower.left - MONSTER.cling, high = towerRight(tower) + MONSTER.cling;
    // Which side to stand on is chosen once for each target, so it does not flip as the giant passes under the window.
    if (!target.face) {
      target.face = monster.x <= spot.x ? 1 : -1;
      if (spot.x - target.face * MONSTER.reach < low || spot.x - target.face * MONSTER.reach > high) target.face = -target.face;
    }
    const face = target.face;
    const standAt = spot.x - face * MONSTER.reach;
    const row = Math.floor((monster.h + monster.jump + MONSTER.fistY) / SQUARE);
    if (monster.on !== tower.id && monster.h > 2) { input.climb = -1; return input; }
    const gap = standAt - monster.x;
    // It walks to within two points of its mark, and after that a nudge to face the window may not undo it.
    if (Math.abs(gap) <= 2) target.arrived = true;
    if (Math.abs(gap) > (target.arrived ? 5 : 2)) { input.move = Math.sign(gap); }
    else {
      if (monster.facing !== face) input.move = face;
      else if (row !== target.row) input.climb = row < target.row ? 1 : -1;
      else if (monster.on === tower.id || target.row <= 2) {
        const fist = fistOf(monster);
        const col = Math.floor((fist.x - tower.left) / SQUARE);
        const here = col >= 0 && col < tower.cols ? tower.folk[windowIndex(tower, row, col)] : null;
        if (here?.kind !== 'harm') input.punch = true;
      }
    }
    if (input.move === 0 && input.climb === 0 && !input.punch && monster.on === null && row < target.row) input.climb = 1;
    return input;
  };
}
