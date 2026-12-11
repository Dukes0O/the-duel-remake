// A scripted player for Junk Giant (docs/board/cards/ARCADE-JUNK-GIANT.md, "The scripted player"), used by the rules
// suite and by the tuning of the days. It plays as a steady, unhurried person would. ARCADE-JUNK-GIANT-CLIMB: a monster
// climbs only a building's edges and crosses on its roof, so the player works a building three ways: from a hold beside
// an edge (the edge column's windows, then the next column in), from the roof (the top two rows, any column) and from
// the street (the row the fist reaches standing). It goes for guards first, eats what it reaches (more eagerly when its
// bar is low), skips windows with something harmful in them, and never dodges. It reads only the go
// (arcade/games/junk-giant/rules.js) and returns a player's input for one step.
import {MONSTER, SQUARE, alive, holdsOf, punchTarget, reachHeight, roofEnds, roofHeight, windowIndex} from '../arcade/games/junk-giant/rules.js';

// The height on a wall at which the fist is at a row's middle, and the row the fist reaches from the street.
const heightFor = row => Math.max(1, row * SQUARE + 5 - MONSTER.fistY);
const streetRow = Math.floor(MONSTER.fistY / SQUARE);
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function createBot({player = 0, think = 12, patience = 7} = {}) {
  let target = null, age = 0, frame = 0;
  const standingAt = (tower, row, col) => tower.hp[windowIndex(tower, row, col)] > 0;
  // What the fist reaches at a row from a hold: the edge column's window, or the next column in once it is a hole.
  const fromHold = (tower, edge, row) => {
    for (const col of edge < 0 ? [0, 1] : [tower.cols - 1, tower.cols - 2]) {
      if (col >= 0 && col < tower.cols && standingAt(tower, row, col)) return col;
    }
    return null;
  };
  // Where to stand on a roof to punch down into a column: turned outward, so the end columns can be reached too.
  const roofSpot = (tower, col) => {
    const facing = col < tower.cols / 2 ? -1 : 1, [low, high] = roofEnds(tower);
    return {facing, x: clamp(tower.left + col * SQUARE + 5 - facing * SQUARE * .6, low, high)};
  };
  const valueOf = (folk, hungry) => !folk ? 1 : folk.kind === 'food' ? 3 + hungry * 4 : folk.type === 'guard' ? 5 : 1.5 + hungry * 2;
  const choose = (go, monster) => {
    const hungry = monster.health < 70 ? 1 : 0, up = monster.on !== null && monster.h > 2;
    let best = null;
    const consider = (candidate, value, time) => {
      const score = value / (time + .5);
      if (!best || score > best.score) best = {...candidate, score};
    };
    // Getting down from where it is, then along the street to x.
    const down = up ? (monster.roof ? 1.5 : 0) + monster.h / MONSTER.climb + 1 : 0;
    const walkTo = x => down + Math.abs(x - monster.x) / MONSTER.speed;
    for (const tower of go.towers) {
      if (tower.state !== 'standing') continue;
      for (const hold of holdsOf(tower)) {
        const here = monster.on === tower.id && monster.edge === hold.edge && !monster.roof;
        for (let row = streetRow + 1; row < tower.rows; row++) {
          if (heightFor(row) > reachHeight(tower)) continue;
          const col = fromHold(tower, hold.edge, row);
          if (col === null) continue;
          const folk = tower.folk[windowIndex(tower, row, col)];
          if (folk?.kind === 'harm') continue;
          const time = here ? Math.abs(heightFor(row) - monster.h) / MONSTER.climb : walkTo(hold.x) + heightFor(row) / MONSTER.climb + .5;
          consider({kind: 'hold', tower: tower.id, edge: hold.edge, x: hold.x, facing: hold.facing, row, col}, valueOf(folk, hungry), time);
        }
      }
      const onRoof = monster.on === tower.id && monster.roof;
      const onWall = monster.on === tower.id && !monster.roof && monster.h > 0;
      for (let col = 0; col < tower.cols; col++) {
        const row = [tower.rows - 1, tower.rows - 2].find(item => standingAt(tower, item, col));
        if (row === undefined) continue;
        const folk = tower.folk[windowIndex(tower, row, col)];
        if (folk?.kind === 'harm') continue;
        const spot = roofSpot(tower, col);
        const climb = onRoof ? 0 : onWall ? (reachHeight(tower) - monster.h) / MONSTER.climb + .3 :
          walkTo(holdsOf(tower)[monster.x < tower.left + tower.cols * SQUARE / 2 ? 0 : 1].x) + roofHeight(tower) / MONSTER.climb + .8;
        const across = Math.abs(spot.x - (onRoof ? monster.x : tower.left + tower.cols * SQUARE / 2)) / MONSTER.speed;
        consider({kind: 'roof', tower: tower.id, row, col, x: spot.x, facing: spot.facing}, valueOf(folk, hungry), climb + across);
      }
      for (let col = 0; col < tower.cols; col++) {
        if (!standingAt(tower, streetRow, col)) continue;
        const folk = tower.folk[windowIndex(tower, streetRow, col)];
        if (folk?.kind === 'harm') continue;
        const centre = tower.left + col * SQUARE + 5;
        const facing = centre - MONSTER.reach >= MONSTER.left ? 1 : -1;
        const x = centre - facing * MONSTER.reach;
        consider({kind: 'street', tower: tower.id, row: streetRow, col, x, facing}, valueOf(folk, hungry), walkTo(x));
      }
    }
    for (const walker of go.walkers) {
      consider({kind: 'walker', id: walker.id, x: walker.x}, 1.2 + hungry * 2, walkTo(walker.x));
    }
    return best;
  };
  // On the street, walk to x and turn to face the given way (a small step turns without moving far).
  const goTo = (monster, x, facing, input) => {
    // Walking turns him, so: walk to within 2.5 points, turn (a small step), and settle anywhere within 5 facing right.
    const gap = Math.abs(x - monster.x);
    if (monster.facing === facing && gap <= 5) return true;
    input.move = gap > 2.5 ? Math.sign(x - monster.x) : facing * .3;
    return false;
  };
  const strike = (go, monster, input) => {
    const aim = punchTarget(go, monster);
    if (aim && aim.tower.id === target.tower && aim.row === target.row && aim.col === target.col &&
      aim.tower.folk[windowIndex(aim.tower, aim.row, aim.col)]?.kind !== 'harm') input.punch = true;
    else target = null;
  };
  return function play(go) {
    const monster = go.monsters[player], input = {move: 0, climb: 0, punch: false, jump: false};
    if (!alive(monster) || go.phase !== 'play' && go.phase !== 'banner') return input;
    frame++;
    age += 1;
    const tower = target && target.kind !== 'walker' ? go.towers[target.tower] : null;
    const gone = tower && (tower.state !== 'standing' || !standingAt(tower, target.row, target.col));
    const stale = !target || age > patience * 60 || gone ||
      (target.kind === 'walker' && !go.walkers.some(item => item.id === target.id));
    if (stale || frame % think === 0 && target.kind === 'walker') { target = choose(go, monster); age = 0; }
    if (!target) return input;
    const onStreet = monster.on === null && monster.h <= 0;
    if (target.kind === 'walker') {
      const walker = go.walkers.find(item => item.id === target.id);
      if (!onStreet) { input.climb = -1; return input; }
      const gap = walker.x - monster.x;
      if (Math.abs(gap) > MONSTER.reach) input.move = Math.sign(gap);
      else if (monster.facing !== Math.sign(gap) && gap !== 0) input.move = Math.sign(gap) * .3;
      else input.punch = true;
      return input;
    }
    const at = go.towers[target.tower];
    if (target.kind === 'street') {
      if (!onStreet) { input.climb = -1; return input; }
      if (goTo(monster, target.x, target.facing, input)) strike(go, monster, input);
      return input;
    }
    if (target.kind === 'roof') {
      if (monster.on === at.id && monster.roof) {
        const gap = target.x - monster.x;
        if (monster.facing === target.facing && Math.abs(gap) <= 5) strike(go, monster, input);
        else input.move = Math.abs(gap) > 2.5 ? Math.sign(gap) : target.facing * .3;
        return input;
      }
      if (monster.on === at.id && monster.h > 0) { input.climb = 1; return input; }
      if (!onStreet) { input.climb = -1; return input; }
      const hold = holdsOf(at)[monster.x < at.left + at.cols * SQUARE / 2 ? 0 : 1];
      if (goTo(monster, hold.x, hold.facing, input)) input.climb = 1;
      return input;
    }
    // A window from a hold: down off whatever it is on, along the street to the hold, turned to the building, and up.
    const held = monster.on === at.id && monster.edge === target.edge && !monster.roof && monster.h > 0;
    if (!held) {
      if (!onStreet) { input.climb = -1; return input; }
      if (goTo(monster, target.x, target.facing, input)) input.climb = 1;
      return input;
    }
    const row = Math.floor((monster.h + monster.jump + MONSTER.fistY) / SQUARE);
    if (row !== target.row) { input.climb = row < target.row ? 1 : -1; return input; }
    strike(go, monster, input);
    return input;
  };
}
