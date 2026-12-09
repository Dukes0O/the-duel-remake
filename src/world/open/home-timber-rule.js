import {personCondition} from '../jobs/people-harm.js';
import {controlKey} from '../../control-text.js';
import {canRunTimber} from './home-offers.js';
export {canRunTimber};
// Food is reserved in the existing store until spent. A timber crate carries its tender until home.
// Leaving drops only unbanked trades, so loading, saving or reloading never destroys food.
import {makeRng} from '../../rng.js';
import {workVehicleDefinition} from '../../vehicles/work-vehicles.js';
import {HOME_CROPS, HOME_RAID, HOME_LOOT} from './content/home-ground.js';
import {TIMBER, timberHome, TIMBER_WORDS, TIMBER_CUES, SAWPIT_PEOPLE, apprenticeAway, apprenticeBundles,
  timberBundlesFor, APPRENTICE_SECONDS} from './content/home-timber.js';
import {homeLoadKg, buildingDoor, transferHomeLoad} from './home-rule.js';
import {homeRaidFriends, stepHomeRaidOut} from './home-raidout-rule.js';
import {hasHomeFolk} from './content/home-folk.js';
import {RAIDOUT} from './content/home-raidout.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cue = name => ({type: 'homeCue', cue: name});
const mix = (a, b, t) => ({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t});
export const TIMBER_ROAD_LENGTH = distance(TIMBER.home, TIMBER.bend) + distance(TIMBER.bend, TIMBER.edge);
export function timberRoadPoint(t, origin = TIMBER.home) {
  const first = distance(origin, TIMBER.bend), length = first + distance(TIMBER.bend, TIMBER.edge), along = Math.max(0, Math.min(1, t)) * length;
  return along < first ? mix(origin, TIMBER.bend, along / first)
    : mix(TIMBER.bend, TIMBER.edge, (along - first) / (length - first));
}
export function timberRoadProgress(at, stretch = 0, origin = TIMBER.home) {
  const points = [origin, TIMBER.bend, TIMBER.edge], lengthTotal = distance(origin, TIMBER.bend) + distance(TIMBER.bend, TIMBER.edge);
  let before = 0, nearest = Infinity, t = 0;
  for (let n = 1; n < points.length; n++) {
    const a = points[n - 1], b = points[n], length = distance(a, b);
    const share = Math.max(0, Math.min(1, ((at.x - a.x) * (b.x - a.x) + (at.z - a.z) * (b.z - a.z)) / (length * length)));
    const far = distance(at, mix(a, b, share));
    if (far < nearest) { nearest = far; t = (before + share * length) / lengthTotal; }
    before += length;
  }
  return stretch ? 1 - t : t;
}
export const timberEventPoint = run => timberRoadPoint(run.stretch ? 1 - run.event.at : run.event.at, run.homeAt);

export const timberLoadKg = run => run.cargo.reduce((sum, row) => sum + (row.kind === 'timber' ? row.bundles * TIMBER.bundleKg : TIMBER.crateKg), 0);
const tenderOf = crate => crate.tender ?? crate;
const foodCount = (home, row) => row.store === 'eggs' ? home.eggs : home[row.store][row.food];
const packedCount = (run, row) => run.cargo.map(tenderOf).filter(other => other.store === row.store && other.food === row.food)
  .reduce((sum, other) => sum + other.count, 0);

export function timberFoodChoices(home, run) {
  const rows = [{store: 'eggs', food: 'eggs', count: TIMBER.eggs, name: 'eggs'},
    ...Object.keys(home.vegetables).map(food => ({store: 'vegetables', food, count: TIMBER.vegetables, name: HOME_CROPS[food].name})),
    ...Object.keys(home.foods).map(food => ({store: 'foods', food, count: TIMBER.foods, name: HOME_CROPS[food].name}))];
  return rows.filter(row => foodCount(home, row) - packedCount(run, row) >= row.count);
}

export function packTimberFood(home, run, index = run.packIndex ?? 0) {
  const rows = timberFoodChoices(home, run);
  if (!rows.length || run.cargo.length >= TIMBER.maxCrates ||
      timberLoadKg(run) + homeLoadKg(home) + TIMBER.crateKg > workVehicleDefinition('flatbed').maxLoadKg) return run;
  const row = rows[index % rows.length];
  return {...run, packIndex: index + 1, cargo: [...run.cargo, {kind: 'food', ...row}]};
}

// Dark eggs remain a subset of the store total. Loading never invents their colour.
function spendFood(home, row) {
  const count = Math.min(row.count, foodCount(home, row));
  if (row.store === 'eggs') return {...home, eggs: home.eggs - count, darkEggs: Math.min(home.darkEggs, home.eggs - count)};
  return {...home, [row.store]: {...home[row.store], [row.food]: home[row.store][row.food] - count}};
}

export function tradeTimber(home, run) {
  const index = run.cargo.findIndex(row => row.kind === 'food' && foodCount(home, row) >= packedCount(run, row));
  if (index < 0) return {run, words: TIMBER_WORDS.empty};
  const food = run.cargo[index], bundles = timberBundlesFor(food);
  return {run: {...run, cargo: run.cargo.map((row, n) => n === index ? {kind: 'timber', bundles, tender: food} : row)},
    words: TIMBER_WORDS.traded.replace('{food}', food.name).replace('{bundles}', bundles === 1 ? 'one bundle of timber' : 'two bundles of timber')};
}

export function loseTimberCargo(home, run, count) {
  const lost = run.cargo.slice(0, Math.max(0, Math.ceil(count)));
  for (const row of lost) home = spendFood(home, tenderOf(row));
  return {home, run: {...run, cargo: run.cargo.slice(lost.length)}};
}

export function finishTimberRun(home, run, outcome) {
  if (run.outcome) return {home, run};
  const before = home.timber;
  if (outcome === 'lost') ({home, run} = loseTimberCargo(home, run, run.cargo.length / 3));
  // A defeated truck limps home with the remaining timber; a retreat or menu exit keeps its food.
  if (outcome !== 'turned') for (const row of run.cargo) if (row.kind === 'timber') {
    const tender = tenderOf(row);
    if (foodCount(home, tender) >= tender.count) {
      home = spendFood(home, tender);
      home = {...home, timber: home.timber + row.bundles};
    }
  }
  const key = outcome === 'home' ? 'done' : outcome;
  home = {...home, timberRuns: {...home.timberRuns, [key]: home.timberRuns[key] + 1},
    timberTrips: (home.timberTrips ?? 0) + (home.timber > before ? 1 : 0)};
  return {home, run: {...run, cargo: [], outcome, damage: 0}};
}

export const canSendApprentice = (home, run) => home.timberTrips >= 2 && !home.apprentice &&
  Number.isFinite(home.lastSeen) && !!run?.cargo.length && run.cargo.length <= TIMBER.maxCrates &&
  run.cargo.every(row => row.kind === 'food' && foodCount(home, row) >= packedCount(run, row)) && homeLoadKg(home) === 0;

export function sendApprentice(home, run, seed) {
  if (!canSendApprentice(home, run)) return home;
  const crates = run.cargo.map(row => ({...row})), began = home.lastSeen;
  // The departure moment and land seed survive reloads. One trip in five loses a third on this road.
  const rng = makeRng(seed ^ Math.imul(Math.floor(began), 0x9e3779b9));
  const lost = rng.float() < .2 ? Math.ceil(crates.length / 3) : 0;
  for (const crate of crates) home = spendFood(home, crate);
  return {...home, apprentice: {who: 'wren', crates, began,
    outcome: {lost, bundles: apprenticeBundles(crates, lost), returned: false}}};
}

export function finishApprentice(home, now) {
  if (!apprenticeAway(home) || !Number.isFinite(now) || now < home.apprentice.began + APPRENTICE_SECONDS) return home;
  return {...home, apprentice: {...home.apprentice, outcome: {...home.apprentice.outcome, returned: true}}};
}

export function unloadApprentice(home) {
  if (!home.apprentice?.outcome.returned) return home;
  return {...home, timber: home.timber + home.apprentice.outcome.bundles, apprentice: null};
}

export function timberRoadEvent(seed, runNumber, stretch) {
  const rng = makeRng(seed ^ Math.imul(runNumber + 1, 0x9e3779b9) ^ Math.imul(stretch + 1, 0x85ebca6b));
  const pick = rng.float(); let total = 0;
  const kind = TIMBER.events.find((_, n) => (total += TIMBER.weights[n]) > pick) ?? 'clear';
  const force = rng.float();
  return {kind, count: force < .1 ? 2 : force < .2 ? 3 : 4, at: .40 + rng.float() * .20, warned: false, resolved: false};
}

export function startTimberRun(home, seed) {
  if (!canRunTimber(home)) return null;
  const number = Object.values(home.timberRuns).reduce((a, b) => a + b, 0);
  const friends = homeRaidFriends(home).filter(row => ['rook', 'wren', 'finch', 'dace'].includes(row.id));
  if (hasHomeFolk(home, 'lug')) friends.unshift({id: 'lug', name: 'Lug', figure: 'road-rat-lookout'});
  return {id: `home-timber/${number}`, homeAt: timberHome(home), seed, number, stage: 'packing', stretch: 0, seconds: 0,
    cargo: [], packIndex: 0, event: timberRoadEvent(seed, number, 0), battle: null,
    friends: friends.slice(0, 3),
    outcome: null, damage: 0, prompt: TIMBER_WORDS.load, fade: null, transfer: null};
}

// The existing raid-out chase supplies seeded fire, companions, movement and projectile hit bodies.
// No random win or loss is chosen: the driver can fire, retreat or outrun the pursuers.
export function timberBattle(run, difficulty = 'medium') {
  const at = timberEventPoint(run), tune = HOME_RAID[difficulty] ?? HOME_RAID.medium;
  const rng = makeRng(run.seed ^ Math.imul(run.number + 1, 0x1b873593) ^ (run.stretch + 11));
  const id = run.id + '/' + run.stretch, nowhere = {x: -100000, z: -100000};
  return {id, seed: run.seed ^ run.number ^ (run.stretch * 177), vehicle: 'flatbed', seconds: 0,
    nest: {centre: nowhere, gate: nowhere}, from: nowhere, entered: false, chase: true, seen: true,
    loud: false, outcome: null, damage: 0, trail: [], crates: [], heldCrate: null,
    riders: Array.from({length: run.event.count}, (_, n) => {
      const kind = n === 3 ? 'buggy' : 'bike', health = kind === 'bike' ? tune.bikeHealth : tune.buggyHealth;
      return {id: id + '/rider/' + n, kind, chaser: true, position: {x: at.x + (n - 1.5) * 5, z: at.z},
        post: at, yaw: Math.PI, health, maxHealth: health, travel: 0, nextShot: rng.range(1, 3), shots: 0};
    }),
    friends: run.friends.map(row => ({...row, position: {...at}, yaw: 0, health: RAIDOUT.friendHealth,
      nextShot: RAIDOUT.friendSeconds, walked: 0, riding: true})), prompt: TIMBER_WORDS.few};
}

function travel(run, to) {
  return {...run, stage: 'travel', battle: null, roadRaid: null, travelCount: (run.travelCount ?? 0) + 1,
    damage: 0, fade: {to, age: 0, moved: false},
    prompt: to === 'sawpit' ? 'The Timber Road runs on into the forest.' : 'The long road brings you back to the Scablands.'};
}
export function timberFade(run) {
  if (!run?.fade) return 0;
  const age = run.fade.age, span = TIMBER.fadeSeconds;
  return Math.max(0, Math.min(1, age < span ? age / span : 2 - age / span));
}

export function sawpitPeople(harm, night) {
  return harm ? SAWPIT_PEOPLE.filter(person => !personCondition(harm, person, night).dead) : SAWPIT_PEOPLE;
}

export function stepTimberRun(home, run, view, dt, {tap = false, loadTap = false} = {}) {
  if (!run || run.outcome) return {home, run, events: []};
  const events = [], lines = [], car = view.carPosition, where = view.onFoot ? view.fighter?.position : car;
  let next = {...run, seconds: run.seconds + Math.max(0, dt), damage: 0, event: {...run.event}};
  const say = words => { lines.push(words); events.push(cue(TIMBER_CUES.crew)); };
  const end = outcome => {
    const done = finishTimberRun(home, next, outcome);
    return {...done, events: [...events, cue(TIMBER_CUES.home)], lines: [...lines, TIMBER_WORDS[outcome]],
      returnHome: outcome === 'lost'};
  };
  if (view.leaving) return end('turned');
  if (!where || !car) return {home, run: next, events, lines};
  if (view.fighter?.knockedDown || view.onFoot && view.fighter?.health <= 0 || !view.onFoot && view.car?.armour <= 0) return end('lost');
  const stopped = !view.onFoot && Math.abs(view.speedKmh ?? 0) < 2;
  if (next.stage === 'travel') {
    const fade = {...next.fade, age: next.fade.age + dt}; next.fade = fade;
    if (fade.age >= TIMBER.fadeSeconds && !fade.moved) {
      fade.moved = true;
      const toSawpit = fade.to === 'sawpit';
      next.atSawpit = toSawpit;
      next.transfer = {id: next.id + '/' + next.travelCount + '/' + fade.to, at: toSawpit ? TIMBER.arrival : TIMBER.edge,
        yaw: toSawpit ? Math.PI : Math.atan2(timberHome(home).x - TIMBER.edge.x, timberHome(home).z - TIMBER.edge.z)};
      if (toSawpit) { events.push(cue(TIMBER_CUES.ambience)); say(TIMBER_WORDS.sawpit); }
    }
    if (fade.age >= TIMBER.fadeSeconds * 2) {
      next.stage = fade.to === 'sawpit' ? 'sawpit' : 'homeward'; next.fade = null;
    }
    return {home, run: next, events, lines};
  }
  if (next.stage === 'packing') {
    const shed = home.builds.find(row => row.kind === 'shed' && row.stage === 4);
    next.prompt = shed ? TIMBER_WORDS.load : TIMBER_WORDS.needShed;
    if (shed && distance(car, buildingDoor(shed)) < 6 && !view.onFoot) {
      const options = timberFoodChoices(home, next), food = options[next.packIndex % options.length];
      const room = next.cargo.length < TIMBER.maxCrates &&
        timberLoadKg(next) + homeLoadKg(home) + TIMBER.crateKg <= workVehicleDefinition('flatbed').maxLoadKg;
      next.prompt = food && room ? `Tap ${controlKey('play', 'interact')} to pack ${food.count} ${food.name}. The truck has ${next.cargo.length} food ${next.cargo.length === 1 ? 'crate' : 'crates'}.`
        : 'The food is packed. Follow the timber posts to the edge of the Scablands.';
      if (loadTap && stopped) next = packTimberFood(home, next);
    }
    if (distance(car, timberHome(home)) > 100 && next.cargo.length && !view.onFoot) {
      next.stage = 'outbound'; events.push(cue(TIMBER_CUES.setout));
    }
    return {home, run: next, events, lines};
  }
  if (next.stage === 'sawpit') {
    next.prompt = next.cargo.some(row => row.kind === 'food') ? `Park beside the saw bench, then press ${controlKey('play', 'interact')} beside Agnes to trade a food crate.` : TIMBER_WORDS.return;
    if (view.onFoot && tap && !view.homeTalking) {
      const person = sawpitPeople(view.timberHarm, view.timberNight).find(row =>
        distance(where, {x: TIMBER.sawpit.x + row.x, z: TIMBER.sawpit.z + row.z}) < 3);
      if (person?.id === 'agnes' && distance(car, TIMBER.agnes) < 12) {
        const trade = tradeTimber(home, next);
        if (trade.run !== next) events.push(cue(TIMBER_CUES.trade));
        next = trade.run; say(trade.words);
      } else if (person) say(person.words);
    }
    if (!view.onFoot && distance(car, TIMBER.exit) < 8) {
      next.stretch = 1; next.event = timberRoadEvent(next.seed, next.number, 1);
      next = travel(next, 'road');
    }
    return {home, run: next, events, lines};
  }
  const at = timberEventPoint(next), far = distance(car, at), progress = timberRoadProgress(car, next.stretch, run.homeAt);
  // Packing has already ended beyond 100 metres. A return to the gate is a retreat,
  // whether the road warning has happened yet or the event has already cleared.
  if (!next.stretch && !view.onFoot && distance(car, timberHome(home)) < 35) return end('turned');
  next.prompt = next.stretch ? 'Follow the timber posts home. Bring the truck through your gate.' : 'Follow the timber posts to the edge of the Scablands.';
  if (!next.event.warned && far < TIMBER.warningMetres) {
    next.event.warned = true;
    say(next.event.kind === 'ambush' ? next.event.count >= 4 ? TIMBER_WORDS.many : TIMBER_WORDS.few : TIMBER_WORDS[next.event.kind]);
    if (next.event.kind === 'clear') next.event.resolved = true;
    if (['ambush', 'toll'].includes(next.event.kind)) next.roadRaid = timberBattle(next, view.difficulty);
  }
  if (next.event.warned && !next.event.resolved && !view.onFoot) {
    if (next.stretch && distance(car, TIMBER.edge) < 20) {
      // Retreat on the return road keeps the same event, so it cannot reroll the ambush.
      next = travel(next, 'sawpit'); next.retreating = true;
      say(TIMBER_WORDS.turned);
      return {home, run: next, events, lines};
    }
  }
  if (next.event.warned && !next.event.resolved) {
    if (next.event.kind === 'ford') {
      next.prompt = TIMBER_WORDS.ford;
      if (far < 16 && !view.onFoot) {
        if (Math.abs(view.speedKmh ?? 0) > TIMBER.fordKmh) {
          ({home, run: next} = loseTimberCargo(home, next, 1)); say(TIMBER_WORDS.fordLost);
        } else say(TIMBER_WORDS.fordSafe);
        next.event.resolved = true; events.push(cue(TIMBER_CUES.ford));
      }
    } else if (next.event.kind === 'trader') {
      next.prompt = next.towing ? 'Tow the trader slowly to the next timber post.' : TIMBER_WORDS.trader;
      if (loadTap && stopped && far < 18 && !next.towing) {
        next.towing = true; next.towFrom = {...car}; say(TIMBER_WORDS.tow);
      }
      if (next.towing && distance(car, next.towFrom) >= 80 && Math.abs(view.speedKmh ?? 0) <= 25 && !view.onFoot) {
        home = {...home, scrap: home.scrap + TIMBER.towPay}; next.event.resolved = true; next.towing = false; say(TIMBER_WORDS.towed);
      } else if (!next.towing && progress > next.event.at + .09) next.event.resolved = true;
    } else if (next.event.kind === 'toll' && !next.battle) {
      next.prompt = TIMBER_WORDS.toll;
      const index = next.cargo.findIndex(row => row.kind === 'food');
      if (loadTap && stopped && far < 30 && index >= 0) {
        home = spendFood(home, next.cargo[index]);
        next.cargo = next.cargo.filter((_, n) => n !== index); next.event.resolved = true;
        next.roadRaid = null; events.push(cue(TIMBER_CUES.toll)); say(TIMBER_WORDS.paid);
      } else if (far < 9) next.battle = next.roadRaid ?? timberBattle(next, view.difficulty);
    } else if (next.event.kind === 'ambush' && !next.battle && far < TIMBER.fightMetres) next.battle = next.roadRaid ?? timberBattle(next, view.difficulty);
  }
  if (next.roadRaid && !next.battle && view.actors?.some(actor => next.roadRaid.riders.some(row => row.id === actor.id && actor.health < row.health)))
    next.battle = next.roadRaid;
  if (next.battle) {
    next.roadRaid = null;
    const stepped = stepHomeRaidOut(home, next.battle, view, dt, {fightTune: TIMBER[view.difficulty] ?? TIMBER.medium});
    next.battle = stepped.raid; next.damage = stepped.raid.damage; events.push(...stepped.events);
    if (stepped.raid.outcome === 'lost') return end('lost');
    const won = next.battle.riders.every(row => row.health <= 0);
    if (won || progress > next.event.at + .12 && next.battle.riders.every(row => row.health <= 0 || distance(car, row.position) > 100)) {
      if (won) {
        say(TIMBER_WORDS.won);
        home = {...home, loot: [...home.loot, ...next.battle.riders.map(row => ({kind: row.kind,
          position: {...row.position, yaw: row.yaw}, worth: HOME_LOOT[row.kind].worth}))]};
      }
      next.event.resolved = true; next.battle = null;
    } else next.prompt = next.event.count >= 4 ? TIMBER_WORDS.many : TIMBER_WORDS.few;
  }
  if (next.event.resolved && loadTap && stopped && !next.battle) {
    const moved = transferHomeLoad(home, {vehicle: 'flatbed', position: car, speedKmh: view.speedKmh});
    if (moved !== home && homeLoadKg(moved) + timberLoadKg(next) <= workVehicleDefinition('flatbed').maxLoadKg) home = moved;
  }
  if (next.event.resolved && !view.onFoot) {
    if (!next.stretch && distance(car, TIMBER.edge) < 22) next = travel(next, 'sawpit');
    else if (next.stretch && distance(car, timberHome(home)) < 35) return end('home');
  }
  return {home, run: next, events, lines};
}
