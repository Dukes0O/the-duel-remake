import {homeLampPoints, returnSneakSacks, stepHomeSneaks} from './home-sneak-rule.js';
import {FOOT_FIGHT_RULE} from '../jobs/foot-fight-rule.js';
import {homeBounds, growthStakes, HOME_SIDES} from './content/home-bounds.js';
import {vaneRaidExtra} from './home-vane-rule.js';
import {openHomeDitches} from './content/home-filter.js';
// HOME-GROUND-4. A raid is outing state, never part of the saved home.
// Like town-rats, hold and fence, this rule takes play seconds and observed actors.
// The adapter supplies the existing Rat combat bodies; the renderer only reads these poses.
import {makeRng} from '../../rng.js';
import {hasHomeFolk, HOME_CROSSBOW} from './content/home-folk.js';
import {sweepObstacle} from '../../collision.js';
import {stepMover, TRUCK_GRADE, FOOT_GRADE} from '../scablands-movers.js';
import {scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {ratsGiveUpSeconds} from '../jobs/town-rats.js';
import {HOME_RAID as R, HOME_CUES, HOME_CONTROL_WORDS as HOME_WORDS, HOME_TOWER, HOME_LOOT, HOME_BRACING, HOME_CROPS, HOME_SNEAK, homeTowerHeight,
  HOME_RAID_WAVES as W, HOME_KEEPER_WORDS} from './content/home-ground.js';
import {createHoldout, stepHoldout, holdoutDraw} from './holdout-rule.js';
import {stepKeepers, noteSaw, blindOf, homeDefencePoints, defenceRiders} from './home-keepers-rule.js';
import {HOLDOUT, HOLDOUT_CUES, HOLDOUT_GROUPS, HOLDOUT_RIDERS} from './content/holdouts.js';
import {groundPoint, groundCentre, outsideBy, buildInLand, buildingDoor, pieceInLand, homeSolids, powerStrength, outsideGarlic, cellarStored, toGrid} from './home-rule.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cue = name => ({type: 'homeCue', cue: name});
const at = row => row.position ?? row;
const tuning = difficulty => R[difficulty] ?? R.medium;

// RADIO-HOLDOUT-HOME: `word` is the Road Rats' feud word with the radio's switch on, and null (Watching) with it off.
const raidWord = word => W.waves[word] ? word : 'Watching';

// The same named draw as before the radio, spread over the word's range: Watching is exactly the gap as built.
export function raidInterval(seed, number, word = null) {
  const [earliest, latest] = W.gaps[raidWord(word)];
  return makeRng((seed ^ 0x484f4d45 ^ Math.imul(number + 1, 2654435761)) >>> 0).range(earliest, latest);
}

// How many waves a real raid brings, read from the word when it starts. A lesson raid is always one bike.
export function raidWaveCount(word, difficulty = 'medium') {
  return Math.max(1, W.waves[raidWord(word)] + (W.more[difficulty] ?? 0));
}

export function openHomeSitting(home, seed, word = null) {
  const raids = home.raids;
  return {...home, raids: {...raids, sittings: raids.sittings + 1,
    nextDue: raids.nextDue ?? raids.played + raidInterval(seed, raids.won + raids.lost, word)}};
}

// RADIO-HOME-KEEPERS: the side the next raid comes from, by the draw startHomeRaid makes first, so Hetty's call a minute
// early says the side that comes.
export function raidSideName(home, seed) {
  const rng = makeRng(seed ^ Math.imul(home.raids.won + home.raids.lost + home.raids.sittings + 1, 0x1b873593));
  return HOME_SIDES[rng.int(0, 3)];
}

// RADIO-RAID-MATCHES-DEFENCE: how many riders the standing defence adds to a real raid at this word (Hetty's call names it).
export function raidBiggerBy(home, difficulty, word) {
  if (!word || raidWord(word) === 'Watching') return 0;
  const rows = defenceRiders(homeDefencePoints(home));
  // A raid of one wave has no later wave to grow.
  return rows.first.length + (raidWaveCount(word, difficulty) > 1 ? rows.later.length : 0);
}

export function startHomeRaid(home, seed, test, difficulty = 'medium', word = null) {
  const rng = makeRng(seed ^ Math.imul(home.raids.won + home.raids.lost + home.raids.sittings + 1, 0x1b873593));
  const b = homeBounds(home), side = rng.int(0, 3), h = side === 0 || side === 2;
  const along = rng.int((h ? b.i0 : b.j0) + 3, (h ? b.i1 : b.j1) - 4);
  const normal = [{x: 0, z: -1}, {x: 1, z: 0}, {x: 0, z: 1}, {x: -1, z: 0}][side];
  const entry = groundPoint(side === 1 ? b.i1 : side === 3 ? b.i0 : along + .5,
    side === 0 ? b.j0 : side === 2 ? b.j1 : along + .5);
  const centre = groundCentre(home), tune = tuning(difficulty);
  const kinds = test ? ['bike'] : ['bike', 'bike', 'buggy'];
  if (!test && home.rats?.raids > 0) kinds.push('bike');
  if (!test && vaneRaidExtra(home)) kinds.push('bike');
  // RADIO-RAID-MATCHES-DEFENCE: the defence standing now sizes the war party (a real raid with the word above Watching only).
  const defence = !test && word && raidWord(word) !== 'Watching' ? defenceRiders(homeDefencePoints(home)) : null;
  if (defence) kinds.push(...defence.first);
  const id = `home-raid/${home.raids.sittings}/${home.raids.won + home.raids.lost}/${test ? 'test' : 'real'}`;
  const riders = kinds.map((kind, index) => {
    const offset = test ? 0 : index === 0 ? -3.5 : index === 1 ? 3.5 : index >= 3 ? 7.5 + (index - 3) * 4 : 0;
    const position = {x: entry.x + normal.x * R.startMetres + normal.z * offset,
      z: entry.z + normal.z * R.startMetres - normal.x * offset};
    const health = kind === 'bike' ? tune.bikeHealth : tune.buggyHealth;
    return {id: id + '/' + index, kind, position, yaw: Math.atan2(centre.x - position.x, centre.z - position.z),
      health, maxHealth: health, entered: false, retreat: false, fled: false, blocked: 0, travel: 0};
  });
  const raid = {id, test, side, entry, normal, riders, sneaks: [], sacks: [], forcedDoors: [], seconds: 0, outcome: null, rattled: false};
  // With the radio's switch off there is no word, and the raid is the raid as built on every difficulty. A raid at
  // Watching on Easy or Medium carries nothing new either, so it is the raid as built, field for field.
  const waves = test || !word ? 1 : raidWaveCount(word, difficulty);
  if (waves > 1) raid.waves = waves;
  if (defence && (defence.first.length || defence.later.length)) raid.defence = defence;
  if (!test && word && raidWord(word) !== 'Watching') raid.word = raidWord(word);
  return raid;
}

// Magpie's oldest sale comes back at the fence, never on the harmless test lap.
// A separate seeded draw keeps the ordinary raid's layout and random stream exact.
export function feedTownRaider(raid, food, seed) {
  if (raid.test || !HOME_CROPS[food]?.power || !raid.riders.length) return raid;
  const index = makeRng((seed ^ 0x666f6f64 ^ raid.id.length) >>> 0).int(0, raid.riders.length - 1);
  return {...raid, riders: raid.riders.map((rider, n) => n !== index ? rider : {...rider,
    townFood: food, foodLeft: HOME_CROPS[food].lasts,
    ...(food === 'ironBeets' ? {health: rider.health * 2, maxHealth: rider.maxHealth * 2} : {})})};
}
export function townRaiderSpeed(rider) {
  return rider.foodLeft > 0 && rider.townFood === 'firePeppers' ? R.buggyMps : rider.kind === 'bike' ? R.bikeMps : R.buggyMps;
}

// One impact, supplied by the rider's approach. A held panel makes it back away before the next impact.
export function ramHomePanels(home, from, to, speedKmh, kind) {
  if (kind !== 'buggy' || !(speedKmh > R.ramKmh)) return {home, fallen: [], held: []};
  const touched = [...home.pieces, ...growthStakes(home)].filter(piece => {
    if (piece.kind !== 'panel' || piece.down) return false;
    const p = pieceInLand(piece);
    return !!sweepObstacle(from, to, {...p, halfX: p.length / 2, halfZ: .1},
      Math.atan2(to.x - from.x, to.z - from.z), {halfWidth: .85, halfLength: 1.35});
  });
  const fallen = touched.filter(piece => piece.level !== 2 || (piece.rams ?? 0) >= 2);
  const held = touched.filter(piece => !fallen.includes(piece));
  const stakes = fallen.filter(p => p.growthStake !== undefined);
  if (stakes.length) home = {...home, growth: {...home.growth, job: {...home.growth.job,
    fallen: [...home.growth.job.fallen, ...stakes.map(p => p.growthStake)]}}};
  return {home: touched.length ? {...home, pieces: home.pieces.map(piece => touched.includes(piece) ?
    {...piece, down: fallen.includes(piece), ...(piece.level === 2 ? {rams: (piece.rams ?? 0) + 1} : {})} : piece)} : home, fallen, held};
}

function targetOf(raid, rider, home, view) {
  const p = rider.position;
  if (rider.ramBack && !rider.retreat) return rider.ramBack;
  // RADIO-HOME-KEEPERS: a buggy hit in the windscreen by an egg drives straight on, blind, for three seconds.
  const blind = !rider.retreat && blindOf(raid, rider.id, raid.seconds);
  if (blind) return {x: p.x + Math.sin(blind.yaw) * 30, z: p.z + Math.cos(blind.yaw) * 30};
  if (rider.retreat) {
    // Leave through the approach gap. Running straight away from the coop can trap a bike against intact tin.
    const dx = p.x - raid.entry.x, dz = p.z - raid.entry.z;
    if (dx * raid.normal.x + dz * raid.normal.z < 0 && Math.abs(dx * raid.normal.z - dz * raid.normal.x) > .25)
      return {x: raid.entry.x - raid.normal.x * 2, z: raid.entry.z - raid.normal.z * 2};
    if (outsideBy(p.x, p.z, home) < 3.9) return {x: raid.entry.x + raid.normal.x * 4, z: raid.entry.z + raid.normal.z * 4};
    return {x: p.x + raid.normal.x * 100, z: p.z + raid.normal.z * 100};
  }
  if (rider.foodLeft > 0 && rider.townFood === 'nightCarrots' && view.onFoot && view.fighter?.position &&
      gap(p, view.fighter.position) < 30) return view.fighter.position;
  if (raid.collectionTarget) return raid.collectionTarget;
  if (raid.test) {
    // A square lap keeps the bike outside the fence, including at its corners.
    const b = homeBounds(home), corners = [[b.i0 - 4, b.j0 - 4], [b.i1 + 4, b.j0 - 4], [b.i1 + 4, b.j1 + 4], [b.i0 - 4, b.j1 + 4]];
    const [i, j] = corners[rider.corner ?? raid.side];
    return groundPoint(i, j);
  }
  if (!rider.entered) return {x: raid.entry.x - raid.normal.x * 4, z: raid.entry.z - raid.normal.z * 4};
  const coop = home.builds.find(row => row.kind === 'coop' && row.stage === 4);
  // Hens are at the coop's open front. The buggy stays inside the breach to cover the bikes.
  if (rider.kind === 'buggy') return {x: raid.entry.x - raid.normal.x * 6, z: raid.entry.z - raid.normal.z * 6};
  return coop ? buildingDoor(coop) : groundCentre(home);
}

// Find a short way around the dug cells. Only wheel obstacles enter this route; the ordinary mover still handles
// fences, buildings and slopes. Its stable neighbour order makes the same raid take the same way every time.
export function ditchRoute(home, from, to, radius = .85) {
  const solids = openHomeDitches(home).map(cell => ({...groundPoint(cell.i + .5, cell.j + .5), halfX: 1, halfZ: 1, heading: 0}));
  const clear = (a, b) => !solids.some(solid => sweepObstacle(a, b, solid,
    Math.atan2(b.x - a.x, b.z - a.z), {halfWidth: radius, halfLength: radius}));
  if (!solids.length || clear(from, to)) return [to];
  const b = homeBounds(home), margin = 6, size = (b.i1 - b.i0 + margin * 2) * (b.j1 - b.j0 + margin * 2), key = (i, j) => `${i}/${j}`;
  const g = toGrid(from.x, from.z), start = {i: Math.max(b.i0 - margin, Math.min(b.i1 + margin - 1, Math.floor(g.a))),
    j: Math.max(b.j0 - margin, Math.min(b.j1 + margin - 1, Math.floor(g.b)))};
  const point = row => groundPoint(row.i + .5, row.j + .5);
  if (!clear(from, point(start))) return [];
  const queue = [start], visited = new Map([[key(start.i, start.j), null]]);
  for (let index = 0; index < queue.length && index < size; index++) {
    const cell = queue[index], at = point(cell);
    if (clear(at, to)) {
      const path = [to];
      let back = cell;
      while (back) { path.unshift(point(back)); back = visited.get(key(back.i, back.j)); }
      // Remove collinear grid points, keeping each turn outside the ditch's full wheel clearance.
      const short = [];
      let anchor = from;
      for (let n = 0; n < path.length; n++) if (n === path.length - 1 || !clear(anchor, path[n + 1])) {
        short.push(path[n]); anchor = path[n];
      }
      return short;
    }
    for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const next = {i: cell.i + di, j: cell.j + dj}, id = key(next.i, next.j);
      if (next.i < b.i0 - margin || next.j < b.j0 - margin || next.i >= b.i1 + margin || next.j >= b.j1 + margin ||
          visited.has(id) || !clear(at, point(next))) continue;
      visited.set(id, cell); queue.push(next);
    }
  }
  return [];
}

function aroundDitch(home, rider, target) {
  const ditches = openHomeDitches(home);
  if (!ditches.length) return {rider, target};
  const signature = JSON.stringify(ditches), goal = `${target.x}/${target.z}`;
  let route = rider.ditchKey === signature && rider.ditchGoal === goal ? rider.ditchRoute : null;
  if (!route) route = ditchRoute(home, rider.position, target, rider.kind === 'bike' ? .45 : .85);
  while (route.length > 1 && gap(rider.position, route[0]) < .15) route = route.slice(1);
  return {rider: {...rider, ditchKey: signature, ditchGoal: goal, ditchRoute: route}, target: route[0] ?? rider.position};
}

function moveRider(raid, rider, home, dt, view) {
  if (rider.health <= 0 || rider.fled) return {home, rider, events: []};
  const routed = aroundDitch(home, rider, targetOf(raid, rider, home, view));
  rider = routed.rider;
  const target = routed.target, from = rider.position, far = gap(from, target);
  const speed = rider.ramBack && !rider.retreat ? 3 : townRaiderSpeed(rider);
  const travel = Math.min(far, speed * dt);
  if (far < .1) {
    if (rider.ramBack && !rider.retreat) return {home, rider: {...rider, ramBack: null}, events: []};
    return {home, rider: raid.test ? {...rider, corner: ((rider.corner ?? raid.side) + 1) % 4} : rider, events: []};
  }
  const yaw = Math.atan2(target.x - from.x, target.z - from.z);
  const aimed = {x: from.x + Math.sin(yaw) * travel, z: from.z + Math.cos(yaw) * travel};
  const to = outsideGarlic(from, aimed, view.onFoot ? view.fighter?.position : null,
    powerStrength(view.homePowers?.stinkGarlic), speed, dt);
  const ram = !raid.test && !rider.retreat && !rider.ramBack ? ramHomePanels(home, from, to, speed * 3.6, rider.kind) : {home, fallen: [], held: []};
  home = ram.home;
  const hop = rider.foodLeft > 0 && rider.townFood === 'jumpingBeans' ? Math.max(0, Math.sin((raid.seconds + rider.travel / 20) * 3)) * 2 : 0;
  const solids = homeSolids(home, {gateOpen: view.gateOpen, heightAt: scablandsSurfaceHeightAt})
    .filter(solid => !hop || solid.height > hop);
  // Reuse the land mover, with this tick's fallen panels already removed from its grid.
  const sourceGrid = view.peopleGrid?.movers ?? view.peopleGrid;
  const grid = {near(ax, az, bx, bz, pad) {
    return [...(sourceGrid?.near(ax, az, bx, bz, pad) ?? []).filter(row => !String(row.id).startsWith('home/')),
      ...solids.map(row => ({...row, y: row.base}))];
  }};
  const radius = rider.kind === 'bike' ? .45 : .85;
  // A sweep prevents a long tick from skipping a fence; the ordinary mover handles grades and corners.
  const hit = solids.map(solid => sweepObstacle(from, to, solid, yaw, {halfWidth: radius, halfLength: radius}))
    .filter(Boolean).sort((a, b) => a.t - b.t)[0];
  const clipped = hit ? {x: from.x + (to.x - from.x) * Math.max(0, hit.t - .01),
    z: from.z + (to.z - from.z) * Math.max(0, hit.t - .01)} : to;
  const moved = stepMover(from, clipped, {radius, grade: TRUCK_GRADE, grid});
  const covered = gap(from, moved), blocked = covered < travel * .2 ? rider.blocked + dt : 0;
  const entered = rider.entered || outsideBy(moved.x, moved.z, home) === 0;
  // HOME-SNEAKS-LAMP-AND-TOWER: a rider held at a fence turns back after the give-up time, inside the fence as well as out.
  const gaveUp = blocked >= ratsGiveUpSeconds({giveUpSeconds: tuning(view.difficulty).blockedSeconds,
    easyGiveUpSeconds: tuning(view.difficulty).blockedSeconds}, view.difficulty);
  return {home, rider: {...rider, ...(rider.townFood === 'jumpingBeans' ? {hop} : {}), position: {x: moved.x, z: moved.z}, yaw, entered, blocked,
    ramBack: ram.held.length ? {x: from.x + raid.normal.x * 4, z: from.z + raid.normal.z * 4} : rider.ramBack,
    retreat: rider.retreat || gaveUp, travel: rider.travel + covered,
    fled: rider.retreat && outsideBy(moved.x, moved.z, home) >= R.fled},
  events: [...(ram.fallen.length || ram.held.length ? [cue(HOME_CUES.raidRam)] : []),
    ...ram.fallen.map(() => cue(HOME_CUES.fenceFall)), ...ram.held.map(() => cue(HOME_CUES.fenceHold))]};
}

// Spinach uses an intentional shove; the bean pair uses one real landing, not a held jump key.
export function useHomeFightPowers(raid, fighter, powers, pairs, {shove = false, landed = false, now = 0} = {}) {
  if (!raid || raid.outcome || !fighter || fighter.knockedDown) return {raid, used: false};
  const strength = powerStrength(powers.superSpinach), thump = landed && powerStrength(pairs.thump);
  const p = fighter.position, eyeY = p.y ?? 0;
  const close = [...raid.riders, ...(raid.sneaks ?? [])].filter(row => row.health > 0 && !row.fled &&
    Math.abs(eyeY - scablandsSurfaceHeightAt(row.position.x, row.position.z)) < 2.2 &&
    (shove && strength > 0 && gap(p, row.position) <= 2.8 * strength ||
      thump > 0 && row.kind === 'bike' && gap(p, row.position) <= 6 * thump));
  const touched = thump ? close : close.sort((a, b) => gap(p, a.position) - gap(p, b.position)).slice(0, 1);
  if (!touched.length) return {raid, used: false};
  const topple = row => {
    if (!touched.includes(row)) return row;
    const thrown = (row.kind === 'bike' || row.kind === 'home-sneak') && !thump;
    const yaw = Math.atan2(row.position.x - p.x, row.position.z - p.z);
    const position = thrown ? {x: row.position.x + Math.sin(yaw) * 4 * strength,
      z: row.position.z + Math.cos(yaw) * 4 * strength} : row.position;
    return {...row, position, health: 0, toppled: {at: now, thrown, from: row.position}};
  };
  return {raid: {...raid, hand: true, riders: raid.riders.map(topple), ...(raid.sneaks && {sneaks: raid.sneaks.map(topple)})}, used: true};
}

export function finishHomeRaid(home, raid, outcome, seed) {
  if (raid.outcome) return {home, raid, events: []};
  home = returnSneakSacks(home, raid.sacks);
  const safe = cellarStored(home), lost = outcome === 'lost' && !raid.test;
  const eggs = lost ? Math.floor((home.eggs - safe.eggs) * R.eggShare) : 0;
  const scrap = lost ? Math.floor(((home.scrap ?? 0) - safe.scrap) * R.eggShare) : 0;
  const raids = {...home.raids};
  if (raid.test) raids.testDone = outcome !== 'left';
  else {
    if (outcome === 'won') raids.won++;
    if (outcome === 'lost') raids.lost++;
    raids.nextDue = raids.played + raidInterval(seed, raids.won + raids.lost, raid.word);
  }
  const news = raid.test && outcome !== 'left' ? HOME_WORDS.raidTest : outcome === 'left' ? HOME_WORDS.raidLeft :
    outcome === 'won' ? HOME_WORDS.raidWon : HOME_WORDS.raidLostStore.replace('{eggs}', eggs).replace('{scrap}', scrap);
  let loot = home.loot;
  if (outcome === 'won' && !raid.test) {
    const piece = (kind, position, yaw) => ({kind, position: {x: position.x, z: position.z, yaw}, worth: HOME_LOOT[kind].worth});
    const wrecks = raid.riders.filter(row => !row.holdout && row.health <= 0).map(row => piece(row.kind, row.position, row.yaw));
    const rng = makeRng(seed ^ Math.imul(raids.won, 0x4c4f4f54));
    const crates = Array.from({length: rng.int(1, 2)}, (_, index) => piece('crate',
      {x: raid.entry.x + raid.normal.x * 3 + raid.normal.z * (index * 2 - 1),
        z: raid.entry.z + raid.normal.z * 3 - raid.normal.x * (index * 2 - 1)}, rng.range(-Math.PI, Math.PI)));
    loot = [...(home.loot ?? []), ...wrecks, ...crates, ...wavesLoot(raid, seed, piece)];
  }
  const darkLost = home.version >= 12 ? Math.max(0, home.darkEggs - (home.eggs - eggs)) : 0;
  return {home: {...home, eggs: home.eggs - eggs, ...(home.version >= 12 ? {darkEggs: home.darkEggs - darkLost} : {}),
    ...(home.version >= 13 ? {rats: {...home.rats, eggs: home.rats.eggs + eggs, darkEggs: home.rats.darkEggs + darkLost}} : {}),
    scrap: (home.scrap ?? 0) - scrap, raids, loot}, raid: {...raid, outcome, sacks: []}, news,
    events: outcome === 'left' ? [] : [cue(outcome === 'lost' ? HOME_CUES.raidLost : HOME_CUES.raidWon)]};
}

// The call site increments played using dt only. Leaving, including a job's own leave request, wins over loss.
export function stepHomeRaid(home, raid, view, dt, seed) {
  const done = stepHomeRaidOnce(home, raid, view, dt, seed);
  return keepersAct(raid, view) && done.raid ? {...done, raid: noteSaw(done.raid, home, done.home, done.events)} : done;
}

// RADIO-HOME-KEEPERS: the keepers keep their posts in a real raid on the player's ground, with the radio's switch on.
const keepersAct = (raid, view) => !!raid && !!view.homeRadio && !raid.test && !raid.collectionTarget;
// The player's hand is any rider's body hurt by his weapons or car: the arena's body reports a health below the rule's row.
const handOf = (before, after) => after.some((row, n) => row.health < before[n].health);

function stepHomeRaidOnce(home, raid, view, dt, seed) {
  if (!raid || raid.outcome) return {home, raid, events: []};
  const where = view.onFoot ? view.fighter?.position : view.carPosition;
  if (!raid.collectionTarget && (view.leaving || !where || outsideBy(where.x, where.z, home) > R.near)) return finishHomeRaid(home, raid, 'left', seed);
  if (raid.holdout) return stepRaidWaves(home, raid, view, dt, seed);
  const seconds = Math.min(raid.test ? R.testSeconds : R.seconds, raid.seconds + Math.max(0, dt));
  const tune = tuning(view.difficulty);
  const riders = raid.riders.map(row => {
    const seen = (view.actors ?? []).find(actor => actor.id === row.id);
    const health = seen ? Math.min(row.health, seen.health) : row.health;
    const chased = raid.test && gap(where, row.position) <= R.chaseMetres;
    return {...row, health, ...(row.foodLeft !== undefined ? {foodLeft: Math.max(0, row.foodLeft - dt)} : {}), retreat: row.retreat || chased || (raid.test && health < row.health) ||
      health <= row.maxHealth * tune.retreatHealth};
  });
  let next = {...raid, seconds, riders, fighterHealth: null}, events = [];
  const towerFire = fireHomeTower(home, next, view, seconds, raid.seconds);
  next = towerFire.raid; events.push(...towerFire.events);
  if (keepersAct(raid, view)) {
    next.hand = !!raid.hand || handOf(raid.riders, riders);
    const kept = stepKeepers(home, next, view, seconds - raid.seconds, seconds, raid.seconds);
    home = kept.home; next = kept.raid; events.push(...kept.events);
  }
  if (raid.test && !raid.rattled && seconds >= 5) {
    next.rattled = true; events.push(cue(HOME_CUES.raidRam));
  }
  // The last step never moves past the four-minute judgement.
  let left = seconds - raid.seconds;
  while (left > 1e-9) {
    const slice = Math.min(left, .05);
    next.riders = next.riders.map(rider => {
      const moved = moveRider(next, rider, home, slice, view);
      home = moved.home; events.push(...moved.events); return moved.rider;
    });
    left -= slice;
  }
  const allGone = next.riders.every(row => row.health <= 0 || row.fled);
  const timedOut = seconds >= (raid.test ? R.testSeconds : R.seconds);
  if (raid.collectionTarget) return {home, raid: {...next, outcome: allGone || timedOut ? 'won' : null}, events};
  if (!raid.test) {
    const changed = stepHomeSneaks(home, next, view, seconds - raid.seconds, events);
    home = changed.home; next = changed.raid;
    const down = view.onFoot && (view.fighter?.knockedDown || view.fighter?.health === 0 || next.fighterHealth === 0);
    if (raid.knockout !== undefined || down) {
      const knockout = (raid.knockout ?? 0) + (next.fighterHealth === 0 && !view.fighter?.knockedDown ? 0 : Math.max(0, dt));
      next = {...next, knockout};
      if (knockout + 1e-9 < FOOT_FIGHT_RULE.down.seconds) return {home, raid: next, events};
      const shed = home.builds.find(row => row.kind === 'shed' && row.stage === 4);
      next = {...next, sneaks: [], forcedDoors: [], wakeAt: shed ? buildingDoor(shed) : groundCentre(home)};
      // In a raid in waves, a knock-out before the last wave has come is a lost raid (the card's Design).
      const done = finishHomeRaid(home, next, allGone && !(raid.waves > 1) ? 'won' : 'lost', seed);
      return {...done, events: [...events, ...done.events, cue(HOME_CUES.raidWake)]};
    }
  }
  if (!allGone && !timedOut) return {home, raid: next, events};
  const inside = next.riders.some(row => row.health > 0 && !row.fled && outsideBy(row.position.x, row.position.z, home) === 0);
  const outcome = !raid.test && !allGone && inside ? 'lost' : 'won';
  if (outcome === 'won' && raid.waves > 1) return startRaidWaves(home, next, view, seed, events);
  const done = finishHomeRaid(home, next, outcome, seed);
  return {...done, events: [...events, ...done.events]};
}

// The first seen day is remembered by the part; this is called only on a later transition into dusk.
export function homeRaidDue(home, calledEarly = false) {
  if (calledEarly) return 'real';
  if (!home.raids.testDone && home.builds.some(row => row.kind === 'coop' && row.stage === 4)) return 'test';
  return home.raids.sittings >= R.firstSitting && home.raids.nextDue !== null && home.raids.played >= home.raids.nextDue ? 'real' : null;
}

export function towerAtLadder(home, position) {
  return home.builds.find(row => row.kind === 'tower' && row.stage === 4 && gap(position, buildingDoor(row)) <= HOME_TOWER.reach) ?? null;
}
export function stepHomeTower(tower, row, pressed, dt) {
  if (!tower && pressed && row) return {row, progress: 0, direction: 1};
  if (!tower) return null;
  let direction = tower.direction;
  if (pressed && tower.progress === 1) direction = -1;
  const progress = Math.max(0, Math.min(1, tower.progress + direction * Math.max(0, dt) / HOME_TOWER.climbSeconds));
  return direction < 0 && progress === 0 ? null : {...tower, progress, direction: progress === 1 ? 0 : direction};
}
// HOME-SNEAKS-LAMP-AND-TOWER: the climb ends at the ladder head, on the ladder side of the deck's middle.
export function homeTowerPose(tower) {
  const door = buildingDoor(tower.row), middle = buildInLand(tower.row), t = tower.progress;
  const k = HOME_TOWER.ladderHead / Math.hypot(door.x - middle.x, door.z - middle.z);
  const top = {x: middle.x + (door.x - middle.x) * k, z: middle.z + (door.z - middle.z) * k};
  return {x: door.x + (top.x - door.x) * t, z: door.z + (top.z - door.z) * t,
    y: scablandsSurfaceHeightAt(middle.x, middle.z) + homeTowerHeight(tower.row) * t};
}

// Shared by ordinary raids and the collection clerks. It changes no stored goods or raid counters.
export function fireHomeTower(home, raid, view, seconds, previousSeconds) {
  let next = {...raid, riders: [...raid.riders]}, events = [];
  const tower = hasHomeFolk(home, 'finch') && home.builds.find(row => row.kind === 'tower' && row.stage === 4);
  const post = tower && buildInLand(tower), player = view.onFoot && view.fighter?.position;
  const occupied = tower && (view.homeTower && view.homeTower.row.i === tower.i && view.homeTower.row.j === tower.j ||
    player && Math.abs(player.x - post.x) <= post.width / 2 && Math.abs(player.z - post.z) <= post.depth / 2 &&
      player.y >= scablandsSurfaceHeightAt(post.x, post.z) + homeTowerHeight(tower) - .3);
  const lamps = !raid.collectionTarget ? homeLampPoints(home, view.partOfDay) : [];
  const night = !raid.collectionTarget && view.partOfDay === 'dark';
  // RADIO-HOME-KEEPERS: a winded Finch sits down and does not shoot.
  if (tower && !raid.test && !occupied && !raid.keepers?.winded?.finch) {
    const shots = Math.floor(seconds / HOME_CROSSBOW.seconds) - Math.floor(previousSeconds / HOME_CROSSBOW.seconds);
    for (let n = 0; n < shots; n++) {
      const target = next.riders.filter(row => row.health > 0 && !row.fled && !row.retreat &&
        (!night || lamps.some(lamp => gap(lamp, row.position) <= HOME_SNEAK.lampReach)) && gap(post, row.position) <=
        (tower.level === 2 ? HOME_BRACING.crossbowReach : HOME_CROSSBOW.reach))
        .sort((a, b) => gap(post, a.position) - gap(post, b.position) || a.id.localeCompare(b.id))[0];
      if (!target) break;
      next.riders = next.riders.map(row => row === target ? {...row, health: Math.max(0, row.health - HOME_CROSSBOW.damage)} : row);
      events.push(cue(HOME_CUES.crossbow));
    }
  }
  return {raid: next, events};
}

// ---- RADIO-HOLDOUT-HOME: a raid in waves ------------------------------------------------------------------------------
// After wave 1, the raid as built, the raid's `holdout` brings the rest by RADIO-HOLDOUT-RULE: the coop and the store
// are its heart, the fence's four sides its approaches, and Home Ground's own mover, defences and bodies serve it.
// The raid is still outing state; nothing here is saved.

const SIDE_NORMALS = Object.freeze([{x: 0, z: -1}, {x: 1, z: 0}, {x: 0, z: 1}, {x: -1, z: 0}]);
const holdoutLevel = difficulty => HOLDOUT_GROUPS['road-rats'].waves[difficulty] ? difficulty : 'medium';

// The heart: the finished coop and the finished shed with one bar; the ground's middle when neither stands.
export function homeHeartParts(home) {
  const parts = home.builds.filter(row => (row.kind === 'coop' || row.kind === 'shed') && row.stage === 4).map(row => {
    const at = buildInLand(row);
    return {x: at.x, z: at.z, radius: Math.max(at.width, at.depth) / 2, kind: row.kind};
  });
  return parts.length ? parts : [{...groundCentre(home), radius: 0, kind: 'ground'}];
}

// Each side of the fence is an approach with its own entry, drawn by name; wave 1's side keeps wave 1's entry.
export function homeApproaches(home, raid, seed) {
  const b = homeBounds(home);
  return SIDE_NORMALS.map((normal, side) => {
    const h = side === 0 || side === 2;
    const along = holdoutDraw(seed, `${raid.id}/side-${side}`).int((h ? b.i0 : b.j0) + 3, (h ? b.i1 : b.j1) - 4);
    const entry = side === raid.side ? raid.entry : groundPoint(side === 1 ? b.i1 : side === 3 ? b.i0 : along + .5,
      side === 0 ? b.j0 : side === 2 ? b.j1 : along + .5);
    const out = metres => ({x: entry.x + normal.x * metres, z: entry.z + normal.z * metres});
    return {id: HOME_SIDES[side], side, yaw: Math.atan2(normal.x, normal.z), entry: {x: entry.x, z: entry.z}, normal,
      from: out(W.startMetres), via: [out(W.outsideMetres), out(-W.insideMetres)]};
  });
}

// Wave k after the first brings the Road Rats' row k for the difficulty (rows from 0), so War party ends on the last push.
export function homeRaidRows(waves, difficulty, added = []) {
  const table = HOLDOUT_GROUPS['road-rats'].waves[holdoutLevel(difficulty)];
  return Array.from({length: Math.max(0, waves - 1)}, (_, n) => [...table[Math.min(n + 2, table.length - 1)], ...added]);
}

export function homeHoldoutPlace(home, raid, seed, difficulty) {
  const level = holdoutLevel(difficulty), hearts = homeHeartParts(home);
  return {heart: hearts[0], hearts, approaches: homeApproaches(home, raid, seed), lamps: [],
    crate: groundCentre(home), giveUpSeconds: tuning(level).blockedSeconds, retreat: W.retreat[level],
    bar: W.bar[level][raid.waves] ?? Object.values(W.bar[level]).at(-1)};
}

function startRaidWaves(home, raid, view, seed, events) {
  const level = holdoutLevel(view.difficulty);
  let holdout = createHoldout({seed, group: 'road-rats', difficulty: level, id: raid.id + '/w',
    place: homeHoldoutPlace(home, raid, seed, level), waves: homeRaidRows(raid.waves, level, raid.defence?.later),
    firstHorn: HOLDOUT.breathSeconds});
  // RADIO-HOME-KEEPERS: with Lug moved in to Home Ground, the Rats' last wave is led by their leader and not by Lug.
  if (view.homeRadio && hasHomeFolk(home, 'lug')) holdout = {...holdout, riders: holdout.riders.map(rider =>
    rider.kind === 'lug' ? {...rider, name: HOME_KEEPER_WORDS.leader} : rider)};
  // Wave 1's riders still standing turn for home through their gap, and the breath begins.
  const riders = raid.riders.map(row => row.health > 0 && !row.fled ? {...row, retreat: true} : row);
  events.push({type: 'holdoutWaveBroken', wave: -1}, {type: 'homeCue', cue: HOLDOUT_CUES.broken});
  return {home, raid: {...raid, riders, holdout, routes: {}}, events};
}

// Round the ditch, as wave 1 goes round it. Wheels only; the route is kept while its goal and the ditches hold.
function ditchStep(mover, rider, target, radius) {
  mover.ditches ??= openHomeDitches(mover.home);
  if (!mover.ditches.length) return null;
  mover.signature ??= JSON.stringify(mover.ditches);
  const goal = `${Math.round(target.x / 2)}/${Math.round(target.z / 2)}`, kept = mover.routes[rider.id];
  let route = kept && kept.signature === mover.signature && kept.goal === goal ? kept.route :
    ditchRoute(mover.home, rider.position, target, radius);
  while (route.length > 1 && gap(rider.position, route[0]) < .15) route = route.slice(1);
  mover.routes[rider.id] = {signature: mover.signature, goal, route};
  return route[0] ?? null;
}

// The home's solids for the hold-out's mover, kept while the home and the gate are unchanged (a ram or a grab makes a
// new home). Reading the ground's height for every panel on every tick was most of a raid's time.
const solidsMemo = new WeakMap();
function holdoutSolids(home, gateOpen) {
  const kept = solidsMemo.get(home);
  if (kept?.gateOpen === gateOpen) return kept.solids;
  const solids = homeSolids(home, {gateOpen, heightAt: scablandsSurfaceHeightAt});
  solidsMemo.set(home, {gateOpen, solids});
  return solids;
}

// The hold-out's `move` at Home Ground: the same fences, gate, ditch, garlic and rams as wave 1.
function homeHoldoutMove(mover, view) {
  const garlic = powerStrength(view.homePowers?.stinkGarlic), fighter = view.onFoot ? view.fighter?.position : null;
  const sourceGrid = view.peopleGrid?.movers ?? view.peopleGrid;
  const solidsOf = () => mover.solids ??= holdoutSolids(mover.home, !!view.gateOpen);
  const grid = {near(ax, az, bx, bz, pad) {
    return [...(sourceGrid?.near(ax, az, bx, bz, pad) ?? []).filter(row => !String(row.id).startsWith('home/')),
      ...solidsOf().map(row => ({...row, y: row.base}))];
  }};
  return (rider, from, to, target) => {
    const row = HOLDOUT_RIDERS[rider.kind], foot = row.body === 'foot';
    if (foot && mover.climbs[rider.id]) return climbStep(mover, rider.id);
    const radius = foot ? .35 : rider.kind === 'bike' ? .45 : .85, step = gap(from, to);
    if (!(step > 0)) return null;
    // RADIO-HOME-KEEPERS: an egg in the windscreen sends a buggy straight on for three seconds.
    const blind = !foot && !rider.retreat && !rider.home && !rider.crate && mover.blind?.[rider.id];
    const blinded = blind && mover.now < blind.until;
    let aim = blinded ? {x: from.x + Math.sin(blind.yaw) * step, z: from.z + Math.cos(blind.yaw) * step} : to;
    const routed = !foot && !blinded && target ? ditchStep(mover, rider, target, radius) : null;
    if (routed) {
      const yaw = Math.atan2(routed.x - from.x, routed.z - from.z), reach = Math.min(step, gap(from, routed));
      aim = {x: from.x + Math.sin(yaw) * reach, z: from.z + Math.cos(yaw) * reach};
    }
    aim = outsideGarlic(from, aim, fighter, garlic, step / HOLDOUT.tick, HOLDOUT.tick);
    const leaving = rider.retreat || rider.home || rider.crate;
    let back = null;
    if (!foot && !leaving && !rider.heldBack && (row.does === 'ram' || row.does === 'shove')) {
      const ram = ramHomePanels(mover.home, from, aim, row.mps * 3.6, 'buggy');
      if (ram.fallen.length || ram.held.length) {
        mover.home = ram.home; mover.solids = null;
        mover.events.push(cue(HOME_CUES.raidRam), ...ram.fallen.map(() => cue(HOME_CUES.fenceFall)),
          ...ram.held.map(() => cue(HOME_CUES.fenceHold)));
        // A held panel backs him off, as it backs off a buggy of wave 1.
        if (ram.held.length) {
          const yaw = Math.atan2(aim.x - from.x, aim.z - from.z);
          back = {x: from.x - Math.sin(yaw) * 4, z: from.z - Math.cos(yaw) * 4};
        }
      }
    }
    const solids = solidsOf(), yaw = Math.atan2(aim.x - from.x, aim.z - from.z);
    const hit = solids.map(solid => {
      const contact = sweepObstacle(from, aim, solid, yaw, {halfWidth: radius, halfLength: radius});
      return contact && {...contact, solid};
    }).filter(Boolean).sort((a, b) => a.t - b.t)[0];
    // A Rat on foot climbs a tin panel as a sneak does; a braced panel holds him.
    if (foot && hit && tinPanel(mover.home, hit.solid)) return startClimb(mover, rider.id, from, hit.solid);
    const clipped = hit ? {x: from.x + (aim.x - from.x) * Math.max(0, hit.t - .01),
      z: from.z + (aim.z - from.z) * Math.max(0, hit.t - .01)} : aim;
    const moved = stepMover(from, clipped, {radius, grade: foot ? FOOT_GRADE : TRUCK_GRADE, grid});
    return {x: moved.x, z: moved.z, ...(back ? {back} : {})};
  };
}

const tinPanel = (home, solid) => String(solid.id).startsWith('home/panel/') &&
  [...home.pieces, ...growthStakes(home)].some(piece => piece.kind === 'panel' && !piece.down && piece.level !== 2 &&
    `home/panel/${piece.axis}/${piece.i}/${piece.j}` === solid.id);

// Over the panel and 0.6 m past its line on the far side, in the sneak's time and with the sneak's sound.
function startClimb(mover, id, from, panel) {
  const normal = {x: Math.sin(panel.heading), z: Math.cos(panel.heading)};
  const cross = (from.x - panel.x) * normal.x + (from.z - panel.z) * normal.z, past = cross + Math.sign(cross || 1) * .6;
  mover.climbs[id] = {from: {x: from.x, z: from.z}, to: {x: from.x - normal.x * past, z: from.z - normal.z * past}, elapsed: 0};
  mover.events.push(cue(HOME_CUES.sneakClimb));
  return {x: from.x, z: from.z};
}

function climbStep(mover, id) {
  const climb = mover.climbs[id], elapsed = Math.min(HOME_SNEAK.climb, climb.elapsed + HOLDOUT.tick);
  const t = Math.max(0, Math.min(1, (elapsed / HOME_SNEAK.climb - .25) * 2));
  const at = {x: climb.from.x + (climb.to.x - climb.from.x) * t, z: climb.from.z + (climb.to.z - climb.from.z) * t};
  if (elapsed + 1e-9 >= HOME_SNEAK.climb) delete mover.climbs[id];
  else mover.climbs[id] = {...climb, elapsed};
  return at;
}

// The hold-out's riders who have set off, as rows of the raid: the arena's adapter gives them bodies and the raid's
// look draws them. A bike is a bike, every other car a buggy, and a Rat on foot a wrecker.
function mirrorRows(holdout, before, climbs = {}) {
  const old = new Map(before.filter(row => row.holdout).map(row => [row.id, row]));
  return holdout.riders.filter(rider => rider.order !== 'waiting').map(rider => {
    const was = old.get(rider.id), foot = HOLDOUT_RIDERS[rider.kind].body === 'foot';
    return {id: rider.id, kind: foot ? 'wrecker' : rider.kind === 'bike' ? 'bike' : 'buggy', holdout: rider.kind,
      wave: rider.wave + 2, name: rider.name, foot, position: {x: rider.position.x, z: rider.position.z}, yaw: rider.yaw,
      health: rider.health, maxHealth: rider.maxHealth, fled: rider.gone === 'fled', retreat: !!(rider.retreat || rider.home),
      crate: !!rider.crate, entered: true, blocked: 0, ...(climbs[rider.id] ? {climb: {elapsed: climbs[rider.id].elapsed}} : {}),
      travel: (was?.travel ?? 0) + (was ? gap(was.position, rider.position) : 0)};
  });
}

function stepRaidWaves(home, raid, view, dt, seed) {
  const step = Math.max(0, Number.isFinite(dt) ? dt : 0), seconds = raid.seconds + step, events = [];
  const seen = row => {
    const actor = (view.actors ?? []).find(body => body.id === row.id);
    return actor ? Math.min(row.health, actor.health) : row.health;
  };
  let next = {...raid, seconds, fighterHealth: null, riders: raid.riders.map(row => ({...row, health: seen(row),
    ...(!row.holdout ? {retreat: true} : {}),
    ...(row.foodLeft !== undefined ? {foodLeft: Math.max(0, row.foodLeft - step)} : {})}))};
  const keeping = keepersAct(raid, view);
  if (keeping) next.hand = !!raid.hand || handOf(raid.riders, next.riders);
  const towerFire = fireHomeTower(home, next, view, seconds, raid.seconds);
  next = towerFire.raid; events.push(...towerFire.events);
  if (keeping) {
    const kept = stepKeepers(home, next, view, step, seconds, raid.seconds);
    home = kept.home; next = kept.raid; events.push(...kept.events);
  }
  // Damage to a later wave's body, by the player or by Finch, goes to the rule as a hit.
  const before = new Map(raid.riders.filter(row => row.holdout).map(row => [row.id, row.health]));
  const hits = next.riders.filter(row => row.holdout && before.get(row.id) > row.health)
    .map(row => ({id: row.id, damage: before.get(row.id) - row.health}));
  let left = step;
  while (left > 1e-9) {
    const slice = Math.min(left, .05);
    next.riders = next.riders.map(rider => {
      if (rider.holdout) return rider;
      const moved = moveRider(next, rider, home, slice, view);
      home = moved.home; events.push(...moved.events); return moved.rider;
    });
    left -= slice;
  }
  const mover = {home, solids: null, routes: {...(raid.routes ?? {})}, climbs: {...(raid.climbs ?? {})}, events: [],
    blind: next.keepers?.blind, now: seconds};
  const stepped = stepHoldout(raid.holdout, {car: view.carPosition ?? null, carWrecked: !!view.carWrecked,
    onFoot: !!view.onFoot, player: view.fighter?.position ?? null, hits, mending: !!view.mending,
    favours: [], foods: [], move: homeHoldoutMove(mover, view)}, step);
  home = mover.home; events.push(...mover.events);
  for (const event of stepped.events) {
    // Home Ground's own won and lost cues end the raid, as for any raid.
    if (event.type === 'holdoutCue' && (event.cue === HOLDOUT_CUES.won || event.cue === HOLDOUT_CUES.lost)) continue;
    events.push(event.type === 'holdoutCue' ? {type: 'homeCue', cue: event.cue} : event);
  }
  // A climber knocked off the fence climbs no further.
  const climbs = Object.fromEntries(Object.entries(mover.climbs).filter(([id]) =>
    stepped.holdout.riders.some(rider => rider.id === id && rider.gone === null && rider.health > 0)));
  next = {...next, holdout: stepped.holdout, routes: mover.routes, climbs,
    riders: [...next.riders.filter(row => !row.holdout), ...mirrorRows(stepped.holdout, next.riders, climbs)]};
  const changed = stepHomeSneaks(home, next, view, step, events);
  home = changed.home; next = changed.raid;
  const down = view.onFoot && (view.fighter?.knockedDown || view.fighter?.health === 0 || next.fighterHealth === 0);
  if (raid.knockout !== undefined || down) {
    const knockout = (raid.knockout ?? 0) + (next.fighterHealth === 0 && !view.fighter?.knockedDown ? 0 : step);
    next = {...next, knockout};
    if (knockout + 1e-9 < FOOT_FIGHT_RULE.down.seconds) return {home, raid: next, events};
    const shed = home.builds.find(row => row.kind === 'shed' && row.stage === 4);
    next = {...next, sneaks: [], forcedDoors: [], wakeAt: shed ? buildingDoor(shed) : groundCentre(home)};
    // Settled as the sneaks rule settles one: won only if the last wave has come and every rider is out, and the heart
    // still stands (a last rider who rode off with a crate can break it while he is down).
    const h = next.holdout, lastCame = h.wave === h.waves.length - 1;
    const allOut = lastCame && h.outcome !== 'lost' && h.riders.every(rider => rider.gone !== null) &&
      next.riders.every(row => row.holdout || row.health <= 0 || row.fled);
    const done = finishHomeRaid(home, next, allOut ? 'won' : 'lost', seed);
    return {...done, events: [...events, ...done.events, cue(HOME_CUES.raidWake)]};
  }
  if (!stepped.holdout.outcome) return {home, raid: next, events};
  const done = finishHomeRaid(home, next, stepped.holdout.outcome, seed);
  return {...done, events: [...events, ...done.events]};
}

// A won raid in waves leaves, for every wave after the first, one more wreck and one more crate outside its entry.
function wavesLoot(raid, seed, piece) {
  const h = raid.holdout;
  if (!h) return [];
  return h.waves.flatMap((_, k) => {
    const rng = holdoutDraw(seed, `${raid.id}/loot-${k}`);
    const out = W.lootMetres + 2 * k, across = rng.range(-2, 2);
    const crateAt = {x: raid.entry.x + raid.normal.x * out + raid.normal.z * across,
      z: raid.entry.z + raid.normal.z * out - raid.normal.x * across};
    const wrecks = h.riders.filter(rider => rider.wave === k && rider.gone === 'wrecked' && HOLDOUT_RIDERS[rider.kind].body === 'car');
    const fell = wrecks.find(rider => rider.kind !== 'bike') ?? wrecks[0];
    const wreckAt = fell?.position ?? {x: crateAt.x + raid.normal.z * 2, z: crateAt.z - raid.normal.x * 2};
    return [piece(fell && fell.kind !== 'bike' ? 'buggy' : 'bike', wreckAt, fell?.yaw ?? rng.range(-Math.PI, Math.PI)),
      piece('crate', crateAt, rng.range(-Math.PI, Math.PI))];
  });
}

// For the screen: one pennant a wave, fallen once its wave is broken, and the heart's bar from wave 2.
export function raidWavesStatus(raid) {
  if (!(raid?.waves > 1)) return null;
  const h = raid.holdout;
  const broken = Array.from({length: raid.waves}, (_, n) => n === 0 ? !!h :
    !!h && h.wave >= n - 1 && h.riders.filter(rider => rider.wave === n - 1).every(rider => rider.gone !== null));
  return {waves: raid.waves, broken, heart: h?.heart ?? null, bar: h?.bar ?? null, breath: !!h?.breath,
    wave: h ? h.wave + 2 : 1, nextHornIn: h?.breath ? Math.max(0, h.nextHorn - h.seconds) : null,
    outcome: raid.outcome ?? h?.outcome ?? null};
}
