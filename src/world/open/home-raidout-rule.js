import {controlKey} from '../../control-text.js';
import {canPlanHomeRaid} from './home-offers.js';
export {canPlanHomeRaid};
// A raid led by the player. Saved consequences are applied only once, at his gate.
// Positions, damage, patrols and the road chase are simulation state. Drawing only reads them.
import {makeRng} from '../../rng.js';
import {sweepObstacle} from '../../collision.js';
import {stepMover, FOOT_GRADE, TRUCK_GRADE} from '../scablands-movers.js';
import {scablandsActorHeightAt, scablandsSurfaceHeightAt} from '../scablands-ground.js';
import {sees} from '../scablands-ways.js';
import {sitePosition} from './site-rule.js';
import {RATS_NEST_LAYOUT} from './looks/rats-nest-look.js';
import {hasHomeFolk} from './content/home-folk.js';
import {HOME_CUES, HOME_RAID, HOME_CROPS} from './content/home-ground.js';
import {RAIDOUT, RAIDOUT_FRIENDS, RAIDOUT_PLAN} from './content/home-raidout.js';
import {gateOf, pieceInLand, groundCentre, outsideGarlic, powerStrength, tinWords} from './home-rule.js';
import {selectPartyHelpers} from './burned-rescue-rule.js';
import {apprenticeAway} from './content/home-timber.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cue = name => ({type: 'homeCue', cue: name});
export const homeRaidFriends = home => RAIDOUT_FRIENDS.filter(row => !(row.id === 'wren' && apprenticeAway(home)) &&
  (['rook', 'wren'].includes(row.id) ? home.builds.some(build => build.stage === 4) : hasHomeFolk(home, row.id)));

export function homeRaidPlan(home, plan = {friends: [], vehicle: 'car'}) {
  const available = homeRaidFriends(home), selected = plan.friends;
  const amounts = [];
  const choices = available.filter(row => selected.includes(row.id) || selected.length < 3).map(row => ({
    id: row.id, stay: true, words: selected.includes(row.id) ? `Let ${row.name} stay at home.` : `${row.name}, come with us.`,
    detail: row.words,
  }));
  if (!home.apprentice) choices.push({id: 'vehicle', stay: true, words: plan.vehicle === 'flatbed' ? 'Take my racing car instead.' : "Borrow Tin Town's flatbed."});
  const room = home.tin.filter(slot => slot === null).length;
  for (const [id, food] of Object.entries(HOME_CROPS)) if (food.power) {
    const pack = Math.min(home.foods[id], room), unpack = home.tin.filter(slot => slot === id).length;
    if (pack) amounts.push({id: 'food/' + id, max: pack, words: `Pack ${food.name} in the lunch tin`});
    if (unpack) amounts.push({id: 'unpack/' + id, max: unpack, words: `Return ${food.name} to the store`});
  }
  choices.push({id: 'go', words: 'We are ready. Ride out from my gate.'}, {id: 'back', words: 'Stay home for now.'});
  return {id: RAIDOUT_PLAN, lines: [{speaker: 'auntie-solder', words: home.rats.eggs > 0
    ? `They took ${home.rats.eggs} ${home.rats.eggs === 1 ? 'egg' : 'eggs'}. We could go and take them back.`
    : "The Rats' Nest is still there, if you mean to go. Pick the friends you want beside you."}],
    walking: false, amounts, choices,
    amountSummary: (plan.vehicle === 'flatbed' ? 'The flatbed carries three crates. One tap loads each crate.'
      : 'My car carries one crate. I must carry it to the car.') + ' ' + tinWords(home)};
}

export function raidNestPlaces(landSeed) {
  const centre = sitePosition('rats-nest', landSeed);
  const spot = name => ({x: centre.x + RATS_NEST_LAYOUT.spots[name].x, z: centre.z + RATS_NEST_LAYOUT.spots[name].z});
  return {centre, gate: spot('road-foot'), road: spot('road-top'), back: spot('drain-out'), insideBack: spot('drain-in')};
}
export const insideRaidNest = (raid, p) => Math.abs(p.x - raid.nest.centre.x) < 25 && Math.abs(p.z - raid.nest.centre.z) < 46;

export function homeRaidNestSolids(raid) {
  if (!raid) return [];
  return RATS_NEST_LAYOUT.solids.map(row => {
    const x = raid.nest.centre.x + row.x, z = raid.nest.centre.z + row.z;
    return {...row, x, z, base: scablandsSurfaceHeightAt(x, z)};
  });
}

export function startHomeRaidOut(home, plan, seed, landSeed, difficulty = 'medium', attempt = 0) {
  const friends = selectPartyHelpers(homeRaidFriends(home), plan.friends);
  if (!canPlanHomeRaid(home) || !friends || !['car', 'flatbed'].includes(plan.vehicle) || plan.vehicle === 'flatbed' && home.apprentice) return null;
  const nest = raidNestPlaces(landSeed), gate = gateOf(home), from = gate ? pieceInLand(gate) : groundCentre(home);
  const rng = makeRng(seed ^ Math.imul(home.raidsOut.done + attempt + 1, 0x1b873593));
  const tune = HOME_RAID[difficulty] ?? HOME_RAID.medium;
  const id = `home-raidout/${home.raidsOut.done}/${attempt}`;
  const riders = RAIDOUT.guards.map((kind, n) => {
    // Three bikes and a buggy hold the entrance. Two others patrol the yard.
    const post = n < 4 ? {x: nest.gate.x + 4 + (n % 2) * 4, z: nest.gate.z - 5 + Math.floor(n / 2) * 7}
      : {x: nest.centre.x - 5 + (n - 4) * 5, z: nest.centre.z - (n === 4 ? 10 : 0)};
    const health = kind === 'bike' ? tune.bikeHealth : tune.buggyHealth;
    return {id: id + '/guard/' + n, kind, position: {...post}, post, yaw: -Math.PI / 2,
      health, maxHealth: health, travel: 0, phase: rng.range(0, Math.PI * 2), nextShot: rng.range(1, 3), shots: 0};
  });
  const crates = Array.from({length: 3}, (_, n) => ({id: id + '/crate/' + n, kind: 'crate',
    position: {x: nest.centre.x + 7, z: nest.centre.z + 12 + n * 2.8}, yaw: 0, health: 0, travel: 0,
    scrap: RAIDOUT.crateScrap, eggs: 0, darkEggs: 0, carried: false, loaded: false}));
  if (home.rats.eggs) crates.unshift({...crates[0], id: id + '/eggs', position: {x: nest.centre.x + 7, z: nest.centre.z + 9},
    scrap: 0, eggs: home.rats.eggs, darkEggs: home.rats.darkEggs});
  return {id, seed, nest, vehicle: plan.vehicle, from: {x: from.x, z: from.z}, seconds: 0, seen: false, loud: false,
    entered: false, chase: false, outcome: null, riders, crates, heldCrate: null, trail: [], damage: 0,
    friends: friends.map((row, n) => ({...row, position: {x: from.x + n * 1.5, z: from.z}, yaw: 0,
      health: RAIDOUT.friendHealth, nextShot: RAIDOUT.friendSeconds, walked: 0})), prompt: "Ride to the Rats' Nest. You can wait for dark and go in on foot."};
}

function visible(from, to, range, grid) {
  if (gap(from, to) > range || !sees(from, to, {heightAt: scablandsSurfaceHeightAt, eye: 1.4, target: 1, step: 2, range, actorFloors: true})) return false;
  const solids = (grid?.movers ?? grid)?.near?.(from.x, from.z, to.x, to.z, 1) ?? [];
  const startY = (from.y ?? scablandsSurfaceHeightAt(from.x, from.z)) + 1.4, endY = (to.y ?? scablandsSurfaceHeightAt(to.x, to.z)) + 1;
  return !solids.some(solid => {
    const hit = sweepObstacle(from, to, solid, Math.atan2(to.x - from.x, to.z - from.z), {halfWidth: .01, halfLength: .01});
    if (!hit || hit.t < .01 || hit.t > .99) return false;
    const base = solid.base ?? solid.y ?? scablandsSurfaceHeightAt(solid.x, solid.z), y = startY + (endY - startY) * hit.t;
    return y >= base && y <= base + (solid.height ?? 2);
  });
}
function move(row, target, speed, dt, view, foot = false) {
  const far = gap(row.position, target), travel = Math.min(far, speed * dt);
  if (far < .1) return row;
  const yaw = Math.atan2(target.x - row.position.x, target.z - row.position.z);
  let aim = {x: row.position.x + Math.sin(yaw) * travel, z: row.position.z + Math.cos(yaw) * travel};
  if (!foot) aim = outsideGarlic(row.position, aim, view.onFoot ? view.fighter?.position : null,
    powerStrength(view.homePowers?.stinkGarlic), speed, dt);
  const p = stepMover(row.position, aim, {radius: foot ? .35 : row.kind === 'bike' ? .45 : .85,
    grade: foot ? FOOT_GRADE : TRUCK_GRADE, grid: view.peopleGrid?.movers ?? view.peopleGrid, height: row.position.y});
  const covered = gap(row.position, p);
  return {...row, position: {x: p.x, y: p.y, z: p.z}, yaw, travel: (row.travel ?? 0) + covered, walked: (row.walked ?? 0) + covered};
}

export function finishHomeRaidOut(home, raid, won, returnedCrates = null) {
  if (raid.outcome) return {home, raid, events: []};
  const cargo = returnedCrates ?? raid.crates.filter(row => row.loaded || row.carried);
  won = won && cargo.length > 0;
  const total = key => cargo.reduce((sum, row) => sum + row[key], 0);
  const eggs = Math.min(home.rats.eggs, total('eggs')), dark = Math.min(home.rats.darkEggs, total('darkEggs'), eggs);
  const hard = won && raid.loud && raid.riders.filter(row => !row.chaser && row.health <= 0).length > RAIDOUT.guards.length / 2;
  if (won) home = {...home, eggs: home.eggs + eggs, darkEggs: home.darkEggs + dark, scrap: home.scrap + total('scrap'),
    raidsOut: {done: home.raidsOut.done + 1, quiet: home.raidsOut.quiet + Number(!raid.seen),
      lastLoud: raid.loud ? home.raidsOut.done + 1 : home.raidsOut.lastLoud},
    rats: {raids: hard ? 2 : home.rats.raids, eggs: home.rats.eggs - eggs, darkEggs: home.rats.darkEggs - dark}};
  return {home, raid: {...raid, outcome: won ? 'won' : 'lost', damage: 0}, events: [cue(HOME_CUES.raidoutHome)],
    news: won ? `You brought home ${total('scrap')} scrap and ${eggs} ${eggs === 1 ? 'egg' : 'eggs'}.` +
      (hard ? ' The Rats will bring one more rider on their next two raids.' : '')
      : 'You and your friends came home without the crates. Nothing was taken from your store.'};
}

export function stepHomeRaidOut(home, raid, view, dt, {tap = false, loadTap = false, fightTune = null} = {}) {
  if (!raid || raid.outcome) return {home, raid, events: []};
  const where = view.onFoot ? view.fighter?.position : view.carPosition;
  if (!where || view.leaving || view.fighter?.knockedDown || view.onFoot && view.fighter?.health <= 0 ||
      !view.onFoot && view.car?.armour <= 0) return finishHomeRaidOut(home, raid, false);
  const events = [], seconds = raid.seconds + Math.max(0, dt), tune = fightTune ?? RAIDOUT[view.difficulty] ?? RAIDOUT.medium;
  let next = {...raid, seconds, damage: 0, crates: raid.crates.map(row => ({...row})),
    friends: raid.friends.map(row => ({...row})), riders: raid.riders.map(row => {
      const actor = view.actors?.find(actor => actor.id === row.id);
      return {...row, health: actor ? Math.min(row.health, actor.health) : row.health};
    })};
  const night = view.partOfDay === 'dark', inside = insideRaidNest(next, where);
  next.entered ||= inside;
  const loud = !view.onFoot && (inside || gap(where, next.nest.gate) < 15);
  const visibleParty = [where, ...next.friends.filter(row => row.health > 0 && !row.riding).map(row => row.position)];
  const spotted = next.riders.some(row => !row.chaser && row.health > 0 && visibleParty.some(p =>
    visible(row.position, p, night && view.onFoot ? RAIDOUT.sightDark : RAIDOUT.sightDay, view.peopleGrid)));
  if (!next.seen && !next.chase && (loud || spotted || next.riders.some(row => row.health < row.maxHealth))) {
    next.seen = true; next.loud = true; events.push(cue(HOME_CUES.raidoutSeen));
  }
  // Friends ride in the chosen vehicle. On foot they follow through the same paths and fight beside him.
  next.trail = view.onFoot ? [...raid.trail] : [];
  if (view.onFoot && (!next.trail.length || gap(next.trail.at(-1), where) >= 1)) next.trail.push({...where});
  const trimmed = Math.max(0, next.trail.length - 512);
  if (trimmed) next.trail.splice(0, trimmed);
  next.friends = next.friends.map(row => {
    if (row.health <= 0) return row;
    // HOME-GROUND-13B: a promised guard holds his side before sight and shots are evaluated.
    if (row.station) return {...row, position: {...row.station}, riding: false};
    if (!view.onFoot) return {...row, position: {...where, y: scablandsSurfaceHeightAt(where.x, where.z)}, riding: true, waypoint: 0};
    let waypoint = Math.max(0, (row.waypoint ?? 0) - trimmed);
    while (waypoint < next.trail.length - 1 && gap(row.position, next.trail[waypoint]) < 1) waypoint++;
    const target = next.trail[waypoint] ?? where;
    if (row.position.y === undefined) row.position = {...row.position, y: scablandsActorHeightAt(row.position.x, row.position.z, where.y)};
    return {...move(row, target, gap(row.position, where) > 10 ? 8 : 4, dt, view, true), riding: false, waypoint};
  });
  for (let index = 0; index < next.riders.length; index++) {
    let row = next.riders[index];
    if (row.health <= 0) continue;
    const fighting = row.chaser || next.seen;
    let target = fighting ? where : {x: row.post.x + Math.sin(seconds * .15 + row.phase) * 6,
      z: row.post.z + Math.cos(seconds * .15 + row.phase) * 6};
    // Nest guards stay in their yard. The two chase bikes take over outside the fence.
    if (!row.chaser && next.chase) target = row.post;
    const stand = fighting && gap(row.position, where) < 9;
    row = move(row, target, stand ? 0 : row.chaser ? HOME_RAID.bikeMps : fighting ? 5 : 1.5, dt, view);
    if (fighting && seconds >= row.nextShot) {
      row.nextShot = seconds + RAIDOUT.shotSeconds;
      const targets = [{id: 'player', position: where}, ...next.friends.filter(friend => friend.health > 0 && !friend.riding)];
      const target = targets.filter(target => visible(row.position, target.position, RAIDOUT.shotReach, view.peopleGrid))
        .sort((a, b) => gap(row.position, a.position) - gap(row.position, b.position) || a.id.localeCompare(b.id))[0];
      if (target) {
        const rng = makeRng(next.seed ^ Math.imul(index + 1, 0x9e3779b9) ^ Math.imul(++row.shots, 0x85ebca6b));
        events.push(cue(HOME_CUES.crossbow));
        if (rng.float() < tune.hit) {
          const damage = target.id === 'player' && !view.onFoot ? tune.damage : tune.footDamage ?? tune.damage;
          if (target.id === 'player') next.damage += damage;
          else next.friends = next.friends.map(friend => friend.id === target.id ? {...friend, health: Math.max(0, friend.health - damage)} : friend);
        }
      }
    }
    next.riders[index] = row;
  }
  for (const friend of next.friends) if (friend.health > 0 && (next.seen || next.chase) && seconds >= friend.nextShot) {
    friend.nextShot = seconds + RAIDOUT.friendSeconds;
    const target = next.riders.filter(row => row.health > 0 && visible(friend.position, row.position, RAIDOUT.shotReach, view.peopleGrid))
      .sort((a, b) => gap(friend.position, a.position) - gap(friend.position, b.position) || a.id.localeCompare(b.id))[0];
    if (target) { target.health = Math.max(0, target.health - RAIDOUT.friendDamage); events.push(cue(HOME_CUES.crossbow)); }
  }
  if (next.friends.length && next.friends.every(row => row.health <= 0)) return finishHomeRaidOut(home, next, false);
  const loaded = next.crates.filter(row => row.loaded).length;
  const capacity = next.vehicle === 'flatbed' ? Object.values(home.loads).includes('bed') ? 0
    : RAIDOUT.flatbedCrates - home.loot.filter(row => row.position === 'bed').length : RAIDOUT.carCrates;
  const room = loaded + Number(!!next.heldCrate) < capacity;
  // Getting into the vehicle cannot turn a held crate into a fourth, invisible cargo slot.
  if (!view.onFoot && next.heldCrate && loaded < capacity) {
    const crate = next.crates.find(row => row.id === next.heldCrate);
    crate.carried = false; crate.loaded = true; next.heldCrate = null;
    events.push(cue(HOME_CUES.raidoutCrate));
  }
  const nearby = next.crates.find(row => !row.loaded && !row.carried && gap(row.position, where) <= (view.onFoot ? 2.8 : 4));
  next.prompt = next.chase ? 'Two bikes are chasing you. Bring the crates through your gate.' :
    next.seen ? 'Your friends are beside you. Take a crate and get back to your gate.' :
      'Go in after dark on foot to stay unseen. Finch knows the back way.';
  if (view.onFoot && next.heldCrate) {
    next.prompt = `Carry the crate to your car, then press ${controlKey('play', 'interact')} to load it.`;
    if (tap && view.carPosition && gap(where, view.carPosition) <= 4 && loaded < capacity) {
      const crate = next.crates.find(row => row.id === next.heldCrate);
      crate.carried = false; crate.loaded = true; next.heldCrate = null; events.push(cue(HOME_CUES.raidoutCrate));
    }
  } else if (nearby && room) {
    next.prompt = view.onFoot ? `Press ${controlKey('play', 'interact')} to carry this crate to your car.` : `Tap ${controlKey('play', 'interact')} to load this crate onto the flatbed.`;
    if (view.onFoot && tap) { nearby.carried = true; next.heldCrate = nearby.id; events.push(cue(HOME_CUES.raidoutCrate)); }
    else if (!view.onFoot && next.vehicle === 'flatbed' && loadTap && Math.abs(view.speedKmh ?? 0) < 2) {
      nearby.loaded = true; events.push(cue(HOME_CUES.raidoutCrate));
    }
  }
  const carriedOutside = !inside && next.crates.some(row => row.carried);
  const loadedOutside = view.carPosition && !insideRaidNest(next, view.carPosition) && next.crates.some(row => row.loaded);
  if (next.entered && (carriedOutside || loadedOutside) && !next.chase) {
    next.chase = true;
    const yaw = view.onFoot ? view.fighter.yaw ?? 0 : view.homeCarHeading ?? 0;
    next.riders.push(...[0, 1].map(n => ({id: next.id + '/chaser/' + n, kind: 'bike', chaser: true,
      position: {x: where.x - Math.sin(yaw) * 20 + Math.cos(yaw) * (n ? 2 : -2),
        z: where.z - Math.cos(yaw) * 20 - Math.sin(yaw) * (n ? 2 : -2)},
      post: {...where}, health: (HOME_RAID[view.difficulty] ?? HOME_RAID.medium).bikeHealth,
      maxHealth: (HOME_RAID[view.difficulty] ?? HOME_RAID.medium).bikeHealth, yaw, travel: 0, nextShot: seconds + 2, shots: 0})));
    events.push(cue(HOME_CUES.raidoutChase));
  }
  if (next.chase && gap(where, next.from) < 8) {
    const atHome = next.crates.filter(row => row.carried || row.loaded && view.carPosition && gap(view.carPosition, next.from) < 8);
    if (atHome.length) {
      const done = finishHomeRaidOut(home, next, true, atHome);
      return {...done, events: [...events, ...done.events]};
    }
  }
  return {home, raid: next, events};
}
