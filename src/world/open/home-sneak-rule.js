import {sweepObstacle} from '../../collision.js';
import {scablandsSurfaceHeightAt as heightAt} from '../scablands-ground.js';
import {createSolidGrid} from '../scablands-solids.js';
import {createFootFight, FOOT_FIGHT_RULE, stepFootFight} from '../jobs/foot-fight-rule.js';
import {canUseFrom} from '../jobs/steps/reach.js';
import {homeBounds, growthStakes} from './content/home-bounds.js';
import {hasHomeFolk, HOME_CROSSBOW} from './content/home-folk.js';
import {HOME_CROPS, HOME_CUES, HOME_SNEAK} from './content/home-ground.js';
import {buildInLand, buildingDoor, buildBounds, gateOf, groundPoint, homeSolids, homeWalkOwner,
  lampInLand, outsideBy, pieceInLand, powerStrength, toGrid} from './home-rule.js';

const R = HOME_SNEAK;
const RAT = 'home-sneak';
const FIGHT = FOOT_FIGHT_RULE.kinds[RAT];
const BODY = {halfWidth: FOOT_FIGHT_RULE.bodyRadius, halfLength: FOOT_FIGHT_RULE.bodyRadius, height: 1.65};
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const withY = p => ({...p, y: p.y ?? heightAt(p.x, p.z)});
const cue = name => ({type: 'homeCue', cue: name});
const pointAlong = (from, to, t) => ({x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t});
const groundCache = new WeakMap();
const doorId = row => homeWalkOwner(row) + '/latch';

export function homeLampsLit(partOfDay) {
  return partOfDay === 'dusk' || partOfDay === 'dark';
}

export function greenhouseLatchSolid(row) {
  const at = buildInLand(row), door = buildingDoor(row);
  const x = door.x - .3 * Math.sin(at.heading), z = door.z - .3 * Math.cos(at.heading), y = heightAt(x, z);
  return {id: doorId(row), kind: 'wall', shape: 'box', x, y, z, heading: at.heading, halfX: .7, halfZ: .035,
    minY: y + .17, maxY: y + 2.15, height: 2.15, verticalClearance: true};
}

export function greenhouseDoorOpen(row, player, forcedDoors = [], entering = false) {
  if (!row.latch || forcedDoors.includes(doorId(row))) return true;
  if (!player) return false;
  const {a, b} = toGrid(player.x, player.z), box = buildBounds(row);
  return a > box.i0 && a < box.i1 && b > box.j0 && b < box.j1 ||
    entering && gap(buildingDoor(row), player) < 1.25;
}

export function homeSneakDoors(home, raid, player, entering) {
  return home.builds.filter(row => row.kind === 'greenhouse' && row.stage === 4 && row.latch &&
    greenhouseDoorOpen(row, player, raid?.forcedDoors, entering)).map(doorId);
}

function mannedTowers(home, view) {
  const player = view.homeTower?.progress === 1 ? view.homeTower.row : null;
  const finch = hasHomeFolk(home, 'finch') && home.builds.find(row => row.kind === 'tower' && row.stage === 4);
  return [player, finch].filter(Boolean).map(buildInLand);
}

export function homeLampPoints(home, partOfDay) {
  return homeLampsLit(partOfDay) ? (home.lamps ?? []).map(lampInLand) : [];
}

const litBy = (lamps, p) => lamps.some(lamp => gap(lamp, p) <= R.lampReach);

function segmentLit(lamps, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, length2 = dx * dx + dz * dz;
  return lamps.some(lamp => {
    const t = length2 ? Math.max(0, Math.min(1, ((lamp.x - a.x) * dx + (lamp.z - a.z) * dz) / length2)) : 0;
    // If a lamp has just come on over him, let him walk out of its pool.
    return !(gap(lamp, a) < R.lampReach && gap(lamp, b) > gap(lamp, a) && t < 1e-7) &&
      gap(lamp, pointAlong(a, b, t)) <= R.lampReach;
  });
}

function routeGround(home, view, lamps) {
  const panels = [...home.pieces, ...growthStakes(home)].filter(row => row.kind === 'panel');
  const tin = new Map(panels.filter(row => !row.down && row.level !== 2).map(row => [homeWalkOwner(row), pieceInLand(row)]));
  const solids = homeSolids(home, {gateOpen: view.gateOpen, heightAt});
  const hard = solids.filter(solid => solid.kind !== 'ditch' && !tin.has(solid.id));
  const walking = view.peopleGrid?.walking ?? view.walkingGrid;
  const fixed = createSolidGrid(hard, null, 3);
  const ditches = solids.filter(solid => solid.kind === 'ditch');
  const crosses = (a, b, solid) => sweepObstacle(a, b, solid, 0, BODY);
  const panelsAt = createSolidGrid([...tin].map(([id, row]) => ({...row, id, halfX: row.length / 2, halfZ: .1})), null, 3);
  return {
    slow: p => ditches.some(row => Math.abs(row.x - p.x) < 1.15 && Math.abs(row.z - p.z) < 1.15),
    edge(from, to, climbAllowed = false) {
      if (segmentLit(lamps, from, to)) return null;
      if (fixed.near(from.x, from.z, to.x, to.z, .5).some(row => crosses(from, to, row))) return null;
      const a = withY(from), b = withY(to);
      if (walking?.near(from.x, from.z, to.x, to.z, .5).some(row => {
        const owner = row.ownerId ?? row.id ?? '';
        return row.kind !== 'person' && row.kind !== 'ditch' &&
          !/^home\/(?:panel\/|gate\/|ditch\/)/.test(owner) && !String(row.id).endsWith('/latch') &&
          crosses(a, b, row);
      })) return null;
      const touched = panelsAt.near(from.x, from.z, to.x, to.z, .5).filter(row => crosses(from, to, row));
      if (!touched.length) return {to};
      if (!climbAllowed || touched.length !== 1) return null;
      const panel = touched[0];
      const cross = p => (p.x - panel.x) * Math.sin(panel.heading) + (p.z - panel.z) * Math.cos(panel.heading);
      if (cross(from) * cross(to) >= 0) return null;
      return {to, climb: panel};
    },
  };
}

function addToQueue(queue, node) {
  let i = queue.length;
  queue.push(node);
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (queue[parent].rank <= node.rank) break;
    queue[i] = queue[parent];
    i = parent;
  }
  queue[i] = node;
}

function takeFromQueue(queue) {
  const first = queue[0], last = queue.pop();
  if (!queue.length) return first;
  let i = 0;
  while (i * 2 + 1 < queue.length) {
    const left = i * 2 + 1, right = left + 1;
    const child = right < queue.length && queue[right].rank < queue[left].rank ? right : left;
    if (queue[child].rank >= last.rank) break;
    queue[i] = queue[child]; i = child;
  }
  queue[i] = last;
  return first;
}

// Sample the same two-metre grid as the fence. Tin crossings are explicit edges with a time cost.
// A blocked route still leads to the nearest reachable dark ground instead of waiting at the drop.
function sneakRoute(home, from, to, ground) {
  const direct = ground.edge(from, to);
  if (direct) return {legs: [direct], reachable: true};
  const bounds = homeBounds(home), start = toGrid(from.x, from.z), end = toGrid(to.x, to.z);
  const box = {i0: Math.min(bounds.i0, start.a, end.a) - 4, i1: Math.max(bounds.i1, start.a, end.a) + 4,
    j0: Math.min(bounds.j0, start.b, end.b) - 4, j1: Math.max(bounds.j1, start.b, end.b) + 4};
  const queue = [], nodes = new Map();
  const enter = (i, j, previous, leg, cost) => {
    const key = i + '/' + j, current = nodes.get(key);
    if (current && current.cost <= cost) return;
    const distance = gap(leg.to, to);
    const node = {i, j, key, previous, leg, cost, distance, rank: cost + distance};
    nodes.set(key, node); addToQueue(queue, node);
  };
  const i0 = Math.floor(start.a), j0 = Math.floor(start.b);
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
    const next = groundPoint(i + .5, j + .5), leg = ground.edge(from, next);
    if (leg) enter(i, j, null, leg, gap(from, next));
  }
  const neighbors = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  let nearest = null, finish = null;
  while (queue.length) {
    const node = takeFromQueue(queue);
    if (nodes.get(node.key) !== node) continue;
    const here = node.leg.to;
    if (!nearest || node.distance < nearest.distance) nearest = node;
    if (node.distance <= 6 && (finish = ground.edge(here, to))) { nearest = node; break; }
    for (const [di, dj] of neighbors) {
      const i = node.i + di, j = node.j + dj;
      if (i < box.i0 || i > box.i1 || j < box.j0 || j > box.j1) continue;
      const next = groundPoint(i + .5, j + .5), distance = gap(here, next);
      const baseCost = node.cost + distance * (ground.slow(next) ? 2 : 1);
      if ((nodes.get(i + '/' + j)?.cost ?? Infinity) <= baseCost) continue;
      const leg = ground.edge(here, next, !di || !dj);
      if (leg) enter(i, j, node, leg, baseCost + (leg.climb ? R.climb * FIGHT.pace : 0));
    }
  }
  const legs = finish ? [finish] : [];
  for (let node = nearest; node; node = node.previous) legs.push(node.leg);
  return {legs: legs.reverse(), reachable: !!finish};
}

function greenhouseTarget(home, sneak) {
  return home.builds.find(row => row.kind === 'greenhouse' && row.stage === 4 && home.pots.some(pot =>
    pot.i === row.i && pot.j === row.j && pot.crop) && (!sneak?.glass || sneak.glass.i === row.i && sneak.glass.j === row.j));
}

function dropSneaks(home, raid) {
  if (!greenhouseTarget(home)) return [];
  const b = homeBounds(home), a = toGrid(raid.entry.x, raid.entry.z), n = raid.normal;
  const side = groundPoint(n.x < 0 ? b.i1 : n.x > 0 ? b.i0 : a.a, n.z < 0 ? b.j1 : n.z > 0 ? b.j0 : a.b);
  const count = home.raids.won + home.raids.lost >= 5 ? 2 : 1;
  return Array.from({length: count}, (_, index) => {
    const offset = (index - (count - 1) / 2) * 3;
    const from = {x: side.x - n.x * R.dropMetres + n.z * offset, z: side.z - n.z * R.dropMetres - n.x * offset};
    return {id: raid.id + '/sneak/' + index, kind: RAT, from, position: from, yaw: Math.atan2(n.x, n.z),
      health: FIGHT.health, foods: [], phase: 'approach', seen: false, travelled: 0, waited: 0, trail: []};
  });
}

function scare(sneak, events) {
  events.push(cue(HOME_CUES.sneakRun));
  return {...sneak, phase: 'return', route: null, latch: null, seen: true, waited: 0};
}

function layPath(sneak, route, key) {
  return {...sneak, legs: route.legs, reachable: route.reachable, route: key};
}

function returnPath(sneak, field) {
  const legs = [];
  let last = sneak.position;
  for (const waypoint of sneak.trail.slice().reverse()) {
    const edge = field.edge(last, waypoint.from, !!waypoint.climb);
    if (!edge) return null;
    legs.push(edge);
    last = edge.to;
  }
  const lastLeg = field.edge(last, sneak.from);
  return lastLeg && {legs: [...legs, lastLeg], reachable: true};
}

function escapeStep(position, player, field) {
  const yaw = Math.atan2(position.x - player.x, position.z - player.z);
  for (const turn of [0, 1, -1, 2, -2]) {
    const angle = yaw + turn * Math.PI / 5;
    const to = {x: position.x + Math.sin(angle) * 1.3, z: position.z + Math.cos(angle) * 1.3};
    if (field.edge(position, to) && gap(to, player) > gap(position, player) + .15) return to;
  }
  return null;
}

function moveSneak(sneak, dt, field, events, player = null) {
  const leg = sneak.legs?.[0];
  if (!leg) return sneak;
  const from = sneak.position, to = leg.to, distance = gap(from, to);
  const yaw = distance > .01 ? Math.atan2(to.x - from.x, to.z - from.z) : sneak.yaw;
  const returning = sneak.phase === 'return';
  const passed = () => ({...sneak, legs: sneak.legs.slice(1), climb: null,
    trail: returning ? sneak.trail : [...sneak.trail, {from: sneak.legStart ?? from, climb: leg.climb}], legStart: null});
  if (leg.climb) {
    const climb = sneak.climb ?? {from, to, elapsed: 0};
    if (!sneak.climb) events.push(cue(HOME_CUES.sneakClimb));
    const elapsed = Math.min(R.climb, climb.elapsed + dt), t = elapsed / R.climb;
    const position = pointAlong(climb.from, to, Math.max(0, Math.min(1, (t - .25) * 2)));
    if (t >= 1) return {...passed(), position, yaw};
    return {...sneak, position, yaw, climb: {...climb, elapsed}};
  }
  const pace = (sneak.seen || returning ? FIGHT.run : FIGHT.pace) / (field.slow(from) ? 2 : 1);
  const travel = Math.min(distance, pace * dt), arrived = travel >= distance - 1e-9;
  const position = arrived ? to : pointAlong(from, to, travel / distance);
  if (returning && player && gap(position, player) < 1.05 && gap(position, player) <= gap(from, player)) {
    const away = escapeStep(from, player, field);
    return away ? {...sneak, position: pointAlong(from, away, Math.min(1, FIGHT.run * dt / 1.3)), route: null} : sneak;
  }
  return {...(arrived ? passed() : {...sneak, legStart: sneak.legStart ?? from}), position, yaw,
    travelled: sneak.travelled + travel};
}

function harvestSneak(home, sneak, glass, events) {
  const ripe = home.pots.filter(pot => pot.i === glass.i && pot.j === glass.j && pot.crop &&
    pot.grown >= HOME_CROPS[pot.crop].seconds).slice(0, R.pots);
  if (ripe.length) {
    events.push(cue(HOME_CUES.sneakTake));
    home = {...home, pots: home.pots.map(pot => ripe.includes(pot) ? {...pot, grown: HOME_CROPS[pot.crop].seconds / 2} : pot)};
  }
  return {home, sneak: {...sneak, foods: ripe.map(pot => pot.crop),
    pots: ripe.map(({i, j, slot, crop}) => ({i, j, slot, crop})), route: null, latch: null, phase: 'return'}};
}

export function nearestSneakSack(sacks, fighter, walking) {
  if (!fighter?.position || fighter.knockedDown) return null;
  return [...(sacks ?? [])].filter(row => canUseFrom(fighter.position, withY(row.position), R.sackReach, walking))
    .sort((a, b) => gap(a.position, fighter.position) - gap(b.position, fighter.position))[0] ?? null;
}

export function recoverSneakSack(home, sacks, sack) {
  const foods = {...home.foods};
  for (const id of sack.foods) foods[id]++;
  return {home: {...home, foods}, sacks: sacks.filter(row => row !== sack)};
}

// Only dropped sacks are returned. A living Rat's sack, including one carried away, stays lost.
// Pot references live with the outing, never in the home record or its upgrade.
export function returnSneakSacks(home, sacks = []) {
  const picked = sacks.flatMap(sack => sack.pots ?? []);
  if (!home || !picked.length) return home;
  return {...home, pots: home.pots.map(pot => picked.some(row => row.i === pot.i && row.j === pot.j &&
    row.slot === pot.slot && row.crop === pot.crop) ? {...pot, grown: HOME_CROPS[pot.crop].seconds} : pot)};
}

function updateSneak(sneak, home, view, dt, context) {
  const {lamps, towers, field, routeKey, raid, events} = context;
  const player = view.onFoot && !view.fighter?.knockedDown ? view.fighter?.position : null;
  const observer = player || view.carPosition;
  const {position} = sneak;
  if (sneak.phase === 'return' && outsideBy(position.x, position.z, home) >= R.lostMetres)
    return {home, sneak: {...sneak, phase: 'gone', fled: true, foods: []}};
  if (sneak.fled || sneak.health <= 0) return {home, sneak};

  const seen = litBy(lamps, position) || view.partOfDay === 'dusk' && towers.some(post => gap(post, position) <= HOME_CROSSBOW.reach) ||
    player && gap(player, position) <= 1500 * powerStrength(view.homePowers?.nightCarrots) ||
    observer && gap(observer, position) <= (view.partOfDay === 'dark' && !lamps.length ? 10 : R.playerSight);
  if (seen && !sneak.seen) {
    events.push({type: 'homeSneakSeen'}, cue(HOME_CUES.raidCall));
    sneak = {...sneak, seen: true};
  }

  const glass = greenhouseTarget(home, sneak);
  const near = player ? gap(player, position) : Infinity;
  const garlic = powerStrength(view.homePowers?.stinkGarlic);
  if (sneak.phase !== 'return' && (!glass || garlic > 0 && near < 6 * garlic)) sneak = scare(sneak, events);
  if (sneak.climb) return {home, sneak: moveSneak(sneak, dt, field, events)};
  if (sneak.phase === 'return') {
    if (sneak.route !== routeKey) {
      const route = returnPath(sneak, field) ?? sneakRoute(home, position, sneak.from, field);
      sneak = layPath(sneak, route, routeKey);
    }
    return {home, sneak: moveSneak(sneak, dt, field, events, player)};
  }

  const door = buildingDoor(glass);
  sneak = {...sneak, glass: {i: glass.i, j: glass.j}};
  if (sneak.phase === 'pots') {
    const at = buildInLand(glass);
    if (gap(position, at) <= .08) return harvestSneak(home, sneak, glass, events);
    return {home, sneak: moveSneak(sneak, dt, field, events)};
  }
  const atDoor = gap(position, door) <= .08;
  if (atDoor) {
    const at = buildInLand(glass);
    if (segmentLit(context.avoid, position, at)) return {home, sneak: waitForWay(sneak, lamps, dt, events)};
    if (glass.latch && !raid.forcedDoors.includes(doorId(glass))) {
      if (!sneak.latch) {
        events.push(cue(HOME_CUES.sneakLatch));
        events.push({type: 'homeSneakSeen'}, cue(HOME_CUES.raidCall));
        sneak = {...sneak, latch: {elapsed: 0}, seen: true};
      }
      if (near <= R.scareReach) return {home, sneak: scare(sneak, events)};
      const elapsed = sneak.latch.elapsed + dt;
      if (elapsed + 1e-9 < R.latch) {
        if (Math.floor(elapsed / 2) > Math.floor(sneak.latch.elapsed / 2)) events.push(cue(HOME_CUES.sneakLatch));
        return {home, sneak: {...sneak, latch: {elapsed}}};
      }
      raid.forcedDoors.push(doorId(glass));
    }
    return {home, sneak: {...sneak, phase: 'pots', legs: [{to: at}], latch: null, legStart: null, waited: 0}};
  }

  if (sneak.route !== routeKey) {
    const route = sneakRoute(home, position, door, field);
    sneak = layPath(sneak, route, routeKey);
    sneak.waited = 0;
  }
  if (sneak.legs.length) return {home, sneak: moveSneak(sneak, dt, field, events)};
  return {home, sneak: waitForWay(sneak, lamps, dt, events)};
}

function waitForWay(sneak, lamps, dt, events) {
  if (!sneak.waited && lamps.some(lamp => gap(lamp, sneak.position) <= R.lampReach + 3))
    events.push(cue(HOME_CUES.sneakLight));
  const waited = sneak.waited + dt;
  return waited + 1e-9 >= R.giveUp ? scare({...sneak, turnedBack: true}, events) : {...sneak, waited};
}

function observedSneaks(next, view, events) {
  return next.sneaks.map(sneak => {
    if (sneak.health <= 0 && sneak.fellAt !== undefined || sneak.fled) return sneak;
    const actor = view.actors?.find(row => row.id === sneak.id);
    const health = actor ? Math.min(sneak.health, actor.health) : sneak.health;
    if (health > 0) return {...sneak, health};
    // The actor may already be airborne from spinach or another registered hit.
    return fellSneak(next, sneak, sneak.toppled ? sneak.position : actor?.position ?? sneak.position, events);
  });
}

// A felled sneak drops his sack where he falls and lies there until the raid ends.
function fellSneak(next, sneak, position, events) {
  if (sneak.foods.length) next.sacks.push({id: sneak.id + '/sack', position, foods: sneak.foods, pots: sneak.pots});
  events.push(cue(HOME_CUES.sneakDown));
  return {...sneak, health: 0, position, foods: [], fellAt: next.seconds, climb: null, latch: null};
}

// HOME-SNEAKS-LAMP-AND-TOWER: a player who runs into a sneak brings him down, unless he is up on the tin.
function caughtSneaks(next, view, events) {
  const runner = view.onFoot && view.fighter;
  if (!runner?.position || runner.knockedDown || runner.health <= 0 || !((runner.speed ?? 0) >= R.catchSpeed)) return next.sneaks;
  return next.sneaks.map(sneak => sneak.health > 0 && !sneak.fled && !sneak.climb &&
    gap(runner.position, sneak.position) <= R.catchReach ? fellSneak(next, sneak, sneak.position, events) : sneak);
}

export function stepHomeSneaks(home, raid, view, dt, events) {
  const next = {...raid, sacks: [...raid.sacks], forcedDoors: [...raid.forcedDoors]};
  if (!raid.sneaksDropped && raid.seconds + 1e-9 >= R.dropSeconds) {
    next.sneaksDropped = true;
    next.sneaks = dropSneaks(home, raid);
    if (next.sneaks.length) events.push(cue(HOME_CUES.sneakDrop));
  }
  next.sneaks = observedSneaks(next, view, events);
  next.sneaks = caughtSneaks(next, view, events);

  const sack = view.sneakUse && nearestSneakSack(next.sacks, view.fighter, view.peopleGrid?.walking ?? view.walkingGrid);
  if (sack) {
    const recovered = recoverSneakSack(home, next.sacks, sack);
    home = recovered.home; next.sacks = recovered.sacks;
    events.push({type: 'homeSneakSack'}, cue(HOME_CUES.sneakSack));
  }
  if (!next.sneaks.some(row => row.health > 0 && !row.fled) || dt <= 0) return {home, raid: next};
  // HOME-SNEAKS-LAMP-AND-TOWER: a sneak keeps off lit ground whether or not anyone is in the tower.
  const lamps = homeLampPoints(home, view.partOfDay), towers = mannedTowers(home, view);
  const avoid = lamps;
  const routeKey = JSON.stringify([home.bounds, home.growth, home.builds, home.pieces, home.boxes.map(row => [row.i, row.j]),
    home.ditch, home.well?.pump, view.gateOpen, avoid]);
  const walking = view.peopleGrid?.walking ?? view.walkingGrid;
  let cached = groundCache.get(home.pieces);
  if (cached?.key !== routeKey || cached.walking !== walking) {
    cached = {key: routeKey, walking, field: routeGround(home, view, avoid)};
    groundCache.set(home.pieces, cached);
  }
  const context = {lamps, avoid, towers, field: cached.field, routeKey, raid: next, events};
  const elapsed = Math.min(dt, Math.max(0, raid.seconds - R.dropSeconds));
  let left = elapsed;
  while (left > 1e-9) {
    const slice = Math.min(.1, left);
    next.sneaks = next.sneaks.map(sneak => {
      const changed = updateSneak(sneak, home, view, slice, context);
      home = changed.home;
      return changed.sneak;
    });
    left -= slice;
  }

  const fighter = view.onFoot && view.fighter;
  if (fighter?.position) {
    const trapped = next.sneaks.filter(row => row.health > 0 && !row.fled && !row.climb &&
      (row.phase === 'return' || !row.legs?.length) && gap(fighter.position, row.position) <= 2 &&
      !escapeStep(row.position, fighter.position, cached.field));
    if (trapped.length || next.sneakFight) {
      const fight = next.sneakFight ?? createFootFight(next.sneaks);
      const result = stepFootFight(fight, {onFoot: true, fighter, difficulty: view.difficulty,
        walkingGrid: view.peopleGrid?.walking ?? view.walkingGrid, stunnedId: view.stunnedId,
        footDamageScale: 1 - .5 * powerStrength(view.homePowers?.ironBeets),
        ashMen: trapped.map(row => ({id: row.id, health: row.health, position: withY(row.position)}))}, {}, elapsed);
      next.sneakFight = {...result.state, men: Object.fromEntries(Object.entries(result.state.men).map(([id, man]) =>
        [id, trapped.some(row => row.id === id) ? man : {...man, strike: null}]))};
      if (result.health < fighter.health) next.fighterHealth = result.health;
      for (const event of result.events) if (event.cue) events.push(cue(event.type === 'footPlayerHit' ? HOME_CUES.sneakStrike : event.cue));
    }
  }
  return {home, raid: next};
}
