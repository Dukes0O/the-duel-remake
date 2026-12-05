import {controlKey} from '../../control-text.js';
import {collectionMissing} from './content/home-collection.js';
import {createJob, stepJob} from '../jobs/job-engine.js';
import {sampleIronLine, ironLineLength} from '../iron-line.js';
import {MULE_HALT, MULE_PLACES, MULE_CUES as C} from './content/home-mule.js';
import {MULE_TWO_PLACES as P, MULE_CHASE_PATH, muleChaseJob, muleBoardJob, muleDefendJob,
  MULE_ON_TIME, muleMilkJob, muleTwoLine} from './content/home-mule-jobs.js';
import {MILK_PAY, MILK_AUTO_PAY} from './content/home-mule-two.js';
import {startMuleWork, advanceMilkRun, finishMilkRun, setMilkRunning} from './home-mule-two-work.js';
import {homeRaidFriends, stepHomeRaidOut} from './home-raidout-rule.js';
import {HOME_RAID, HOME_CUES, HOME_BRACING} from './content/home-ground.js';
import {HOME_CROSSBOW, HOME_FOLK, hasHomeFolk} from './content/home-folk.js';
import {RAIDOUT} from './content/home-raidout.js';
import {homeLoadKg} from './home-rule.js';

const far = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const set = (home, fields) => ({...home, mule: {...home.mule, ...fields}});
const here = view => view.onFoot ? view.fighter?.position : view.carPosition;
export const muleTwoOpen = home => home.mule?.freed === true;
export const muleMenAllowed = home => home.deeds?.west?.word === true;

export function muleTwoMarks(home) {
  const m = home.mule;
  return m?.jobs ? [m.jobs.includes(4) && 'iron/coupling', m.jobs.includes(5) && 'iron/yellow-line',
    m.gate && 'iron/rail-gate-broken', m.owned !== null && 'iron/mule-owned', m.milk.runs > 0 && 'iron/milk-run'].filter(Boolean) : [];
}
export function muleTwoNews(home) {
  const m = home.mule;
  if (!m?.freed || !m.jobs) return [];
  if (collectionMissing(home, 'mule')) return ['Your wagons are at Mrs Vane\'s depot. The Milk Run pays nothing until you bring them home.'];
  if (m.owned !== null) return [
    `The Milk Run has made ${m.milk.runs} runs for ${m.milk.scrap} scrap, including ${m.milk.manual} runs by hand.`,
    `Hand runs bring ${MILK_PAY} scrap and your driver brings ${MILK_AUTO_PAY} every forty play minutes, with no extra teaching cost after two hand runs.`,
    m.milk.running ? `${m.milk.driver === 'jax' ? 'Jax' : HOME_FOLK.find(r => r.id === m.milk.driver)?.name ?? 'Your driver'} has counted ${Math.floor(m.milk.seconds / 60)} of forty play minutes toward the next run across sittings.` :
      'Drive to Tin Town from Pim, drive to Deck Town from the west platform, or teach Jax at the east platform or a resident where they stand.',
    m.kiosks < 3 ? `Mrs Vane's remaining kiosks are running dry after ${m.kiosks} of three supply rounds.` :
      'Mrs Vane has closed her remaining kiosks and left each one tidy.', ...(m.letter ? ['Her fourth letter says, "Well. V."'] : [])];
  if (m.lookout < 3600) return [m.lookoutTimber ? `Rook and Wren have worked ${Math.floor(m.lookout / 60)} of sixty real minutes on the bridge lookout.` :
    'Jax needs a timber lookout at the bridge. Bring ten stored timber bundles there. Rook and Wren need one real hour.'];
  if (!m.jobs.includes(3)) return ['Pim says, "' + muleTwoLine('story.iron.b2.ready') + '" Meet Jax at the bridge to get a look at the coupling.'];
  if (!m.jobs.includes(4)) return [m.charge.ready ? 'Nell says, "' + muleTwoLine('story.iron.b3.ready') + '" Meet Jax at the bridge, step out and grapple onto the roof.' :
    m.charge.ordered !== null ? 'Nell has twenty kilograms of steel. Her charge will be ready next sitting.' :
      'Take twenty kilograms of steel from Tin Town to the forge on the flatbed. Nell will make the charge for next sitting.'];
  if (!m.boiler.towed) return ['Bring the Longhaul beside the cab at the bridge, then tow her down to the Halt.'];
  if (m.boiler.load === 'stack' || m.boiler.load === 'longhaul') return ['The boiler work has stopped for steel. Bring two tonnes of plate from Tin Town to the Halt with the Longhaul.'];
  if (!m.jobs.includes(5) && m.boiler.work >= 120960) return ["Mr Crisp's people are coming. Hold the Halt yourself, or ask Imre at Deck Town to hold one side if he gave his word."];
  return [...(m.boiler.work === 172800 && m.wagons.work === 172800 ? ['Odessa says, "' + muleTwoLine('story.iron.b5.ready') + '"'] : []), `Odessa has mended ${Math.floor(m.boiler.work / 1728)} percent of the boiler. Two real days finish it, with two builders.`,
    m.wagons.load === 'boneyard' ? 'Bring two old tanks on flat wagons from the Boneyard with the flatbed. Rook and Wren need two real days at the Halt.' :
      `The wagons are ${Math.floor(m.wagons.work / 1728)} percent finished.`,
    m.boiler.work === 172800 && m.wagons.work === 172800 ? 'Pim has the token. Step into the cab at the Halt and drive her to the Deck Town loop.' : 'No scrap can hurry this work.'];
}

// Physical offers also reserve F from the ordinary people conversations.
export function muleTwoTarget(home, view) {
  const m = home.mule, p = here(view);
  if (!view.homeGround || !view.ironLine || !muleTwoOpen(home) || !m.jobs || !p || view.homeTalking) return null;
  const near = place => far(p, place.position) < 7, stopped = Math.abs(view.speedKmh ?? 0) < 1.5;
  const flatbed = !view.onFoot && view.homeVehicle === 'flatbed' && stopped;
  const longhaul = !view.onFoot && view.homeCarId === 'longhaul' && stopped;
  if (m.owned !== null) {
    if (collectionMissing(home, 'mule')) return null;
    const person = view.onFoot && home.folk.find(r => r.arrived && far(p, view.people?.find(a => a.id === r.id)?.position) < 3);
    if (person && m.milk.manual >= 2) return {kind: 'teach', driver: person.id};
    if (near(P.teach) && m.milk.manual >= 2) return {kind: 'teach', driver: 'jax'};
    if (near(P.deck)) return {kind: 'milk', destination: 'deck-town'};
    if (near(MULE_HALT)) return {kind: 'milk', destination: 'tin-town'};
    return null;
  }
  if (m.lookout < 3600 && near(P.bridge)) return {kind: 'lookout'};
  if (m.lookout === 3600 && !m.jobs.includes(3) && near(P.bridge)) return {kind: 'chase'};
  if (m.jobs.includes(3) && !m.jobs.includes(4)) {
    if (flatbed && m.charge.load === 'stack' && near(P.plate)) return {kind: 'steel'};
    if (flatbed && m.charge.load === 'bed' && near(P.forge)) return {kind: 'forge'};
    if (m.charge.ready && near(P.bridge)) return {kind: 'board'};
  }
  if (m.jobs.includes(4)) {
    if (!m.boiler.towed && longhaul && near(P.bridge)) return {kind: 'hitch'};
    if (!m.boiler.towed && longhaul && m.boiler.load === 'longhaul' && near(MULE_HALT)) return {kind: 'tow'};
    if (m.boiler.towed && longhaul && m.boiler.load === 'stack' && near(P.plate)) return {kind: 'plate'};
    if (m.boiler.towed && longhaul && m.boiler.load === 'longhaul' && near(MULE_HALT)) return {kind: 'unplate'};
    if (flatbed && m.wagons.load === 'boneyard' && near(P.boneyard)) return {kind: 'tanks'};
    if (flatbed && m.wagons.load === 'bed' && near(MULE_HALT)) return {kind: 'untanks'};
    if (!m.jobs.includes(5) && m.boiler.work >= 120960) {
      if (muleMenAllowed(home) && !m.men && (near(P.imre) || far(p, view.people?.find(r => r.id === 'captain-imre')?.position) < 3)) return {kind: 'men'};
      if (near(MULE_HALT)) return {kind: 'defend'};
    }
    if (near(MULE_HALT)) {
      if (m.boiler.work === 172800 && m.wagons.work === 172800 && m.jobs.includes(5)) return {kind: 'drive'};
      if (m.boiler.load === 'site' && m.boiler.work < 172800) return {kind: 'boiler'};
      if (m.wagons.load === 'site' && m.wagons.work < 172800) return {kind: 'wagons'};
    }
  }
  return null;
}

// The same raid friends, hit numbers, health and shots as Home Ground's outings.
export function muleHaltBattle(home, seed, wave, count, difficulty) {
  const tune = HOME_RAID[difficulty] ?? HOME_RAID.medium, at = MULE_HALT.position;
  const friends = homeRaidFriends(home).filter(r => !['rook', 'wren'].includes(r.id)).slice(0, 3);
  if (home.mule.men) for (let n = 0; n < 2; n++) friends.push({id: 'imre-man-' + n, figure: 'road-rat-lookout'});
  return {id: `mule-halt/${seed}/${wave}`, seed, seconds: 0, nest: {centre: at, gate: at}, vehicle: 'car',
    from: at, seen: true, entered: true, chase: false, outcome: null, loud: false, damage: 0, crates: [], heldCrate: null, trail: [],
    riders: Array.from({length: count}, (_, n) => ({id: `mule-halt/${seed}/${wave}/${n}`, kind: 'bike',
      position: {...at, x: at.x + (n - (count - 1) / 2) * 5, z: at.z - 42}, post: at,
      health: tune.bikeHealth, maxHealth: tune.bikeHealth, yaw: 0, travel: 0, phase: 0, nextShot: 2.5, shots: 0})),
    friends: friends.map((r, n) => ({...r, position: {...at, x: at.x + 8 + n * 2}, health: RAIDOUT.friendHealth,
      ...(r.id.startsWith('imre-man-') ? {station: {...at, x: at.x + 15, z: at.z - 10 + n * 3}} : {}),
      nextShot: RAIDOUT.friendSeconds, walked: 0, yaw: 0})), boilerHealth: 120,
    defences: home.pieces.filter(r => r.kind === 'panel' && !r.down).slice(0, 4).map((r, n) => ({
      id: 'mule-cover/' + n, x: at.x - 10 + n * 6, z: at.z - 12, halfX: 2, halfZ: .12, heading: 0,
      base: at.y, height: 2.4, level: r.level ?? 1}))};
}

export function stepMuleTwo(home, state = {}, view, dt, {tap = false, loadTap = false, moment, seed = 0} = {}) {
  const events = [], requests = [], lines = [];
  let next = {...state}, used = false, prompt = '';
  const say = (speaker, id) => lines.push({speaker, words: muleTwoLine(id)});
  const words = (speaker, text) => lines.push({speaker, words: text});
  const cue = key => events.push({type: 'homeCue', cue: C[key]});
  const begin = (kind, job, number, speaker) => {
    next.job = createJob(job, seed); next.kind = kind; next.destination = number; used = true;
    say(speaker, `story.iron.${number}.start`);
  };
  if (!muleTwoOpen(home) || !home.mule.jobs || !view.homeGround || !view.ironLine) return {home, state: next, events, requests, lines, used, prompt};
  home = advanceMilkRun(home, dt);
  const m = home.mule, extra = m.choice === 'tin-town' ? 1 : 0;
  next.towPosition = !view.onFoot && view.homeCarId === 'longhaul' && m.boiler.load === 'longhaul' ? view.carPosition : null;
  const target = next.job ? null : muleTwoTarget(home, view);
  if (target) {
    const kind = target.kind;
    const offers = {lookout: `Press ${controlKey('play', 'interact')} to give ten timber bundles and one hour of Rook and Wren to the bridge lookout.`,
      chase: `Press ${controlKey('play', 'interact')} to take Jax beside the Mule before the bridge.`, steel: `Tap ${controlKey('play', 'interact')} to load twenty kilograms of steel for Nell.`,
      forge: `Tap ${controlKey('play', 'interact')} to give Nell the steel. Her charge will be ready next sitting.`, board: `Press ${controlKey('play', 'interact')} to catch the slow Mule and board her roof.`,
      hitch: `Press ${controlKey('play', 'interact')} to hitch the Longhaul to the cab.`, tow: `Press ${controlKey('play', 'interact')} to leave the cab at the Halt.`,
      plate: `Press ${controlKey('play', 'interact')} to load two tonnes of boiler plate onto the Longhaul.`, unplate: `Press ${controlKey('play', 'interact')} to unload the plate at the Halt.`,
      tanks: `Tap ${controlKey('play', 'interact')} to collect two old tanks on flat wagons from the Boneyard.`, untanks: `Tap ${controlKey('play', 'interact')} to leave the wagons at the Halt.`,
      men: `Press ${controlKey('play', 'interact')} to ask Imre to send men to hold one side of the Halt.`, defend: `Press ${controlKey('play', 'interact')} to hold the Yellow Line through three lots of raiders.`,
      drive: `Press ${controlKey('play', 'interact')} to take the token and drive the Mule. ${controlKey('car', 'throttle', 'KeyW')} gives throttle. ${controlKey('car', 'brake', 'KeyS')} brakes. ${controlKey('car', 'boost')} blows the whistle.`,
      teach: m.milk.running && m.milk.driver === target.driver ? `Press ${controlKey('play', 'interact')} to ask your driver to leave the Milk Run to you again.` :
        `Press ${controlKey('play', 'interact')} to teach ${target.driver === 'jax' ? 'Jax' : HOME_FOLK.find(r => r.id === target.driver)?.name ?? 'your person'} the Milk Run and set it running.`,
      milk: `Press ${controlKey('play', 'interact')} to drive water to ${target.destination === 'deck-town' ? 'Deck Town' : 'Tin Town'} for ${MILK_PAY} scrap.`,
      boiler: `Press ${controlKey('play', 'interact')} to give Rook and Wren the boiler. Odessa needs two real days.`, wagons: `Press ${controlKey('play', 'interact')} to give Rook and Wren the wagons for two real days.`};
    prompt = offers[kind];
    const cargo = ['steel', 'forge', 'tanks', 'untanks'].includes(kind);
    if (cargo ? loadTap : tap) {
      used = true;
      if (kind === 'lookout') {
        if (!m.lookoutTimber) say('jax', 'story.iron.b2.lookout');
        if (!m.lookoutTimber && home.timber >= 10) home = {...set(home, {lookoutTimber: true}), timber: home.timber - 10};
        home = startMuleWork(home, 'lookout', moment);
        if (!home.mule.lookoutTimber) prompt = 'The lookout work has stopped for timber. Bring ten bundles.';
      } else if (kind === 'chase') begin('chase', muleChaseJob(extra), 3, 'jax');
      else if (kind === 'board') { begin('board', muleBoardJob(extra), 4, 'jax'); say('pim', 'story.iron.4.bank'); }
      else if (kind === 'steel' && homeLoadKg(home) + 20 <= 9000) home = set(home, {charge: {...m.charge, load: 'bed'}});
      else if (kind === 'forge') { home = set(home, {charge: {...m.charge, load: 'forge', ordered: home.raids.sittings}}); words('nell', 'Twenty kilograms of steel. I will have it ready when you come back. It is only a small one.'); }
      else if (kind === 'hitch') home = set(home, {boiler: {...m.boiler, load: 'longhaul'}});
      else if (kind === 'tow') { home = set(home, {boiler: {...m.boiler, load: 'stack', towed: true}}); say('pim', 'story.iron.b4.tow'); say('odessa', 'story.iron.b4.boiler'); }
      else if (kind === 'plate') home = set(home, {boiler: {...m.boiler, load: 'longhaul'}});
      else if (kind === 'unplate') home = set(home, {boiler: {...m.boiler, load: 'site'}});
      else if (kind === 'tanks' && homeLoadKg(home) + 6000 <= 9000) { home = set(home, {wagons: {...m.wagons, load: 'bed'}}); say('auntie-solder', 'story.iron.b5.wagons'); }
      else if (kind === 'untanks') home = set(home, {wagons: {...m.wagons, load: 'site'}});
      else if (['boiler', 'wagons'].includes(kind)) home = startMuleWork(home, kind, moment);
      else if (kind === 'men' && muleMenAllowed(home)) { home = set(home, {men: true}); words('captain-imre', 'Deck Town will hold that side. You gave us water. Nothing to report.'); }
      else if (kind === 'defend') { begin('defend', muleDefendJob(extra), 5, 'pim'); say('odessa', 'story.iron.5.odessa'); say('pim', 'story.iron.5.rule'); }
      else if (kind === 'drive') { begin('drive', MULE_ON_TIME, 6, 'jax'); for (const id of ['aboard', 'token', 'controls']) say('pim', 'story.iron.6.' + id); }
      else if (kind === 'milk') {
        if (home.mule.milk.running) home = setMilkRunning(home, home.mule.milk.driver);
        next.job = createJob(muleMilkJob(target.destination), seed); next.kind = 'milk'; next.destination = target.destination;
        say('pim', 'story.iron.milk.start');
      } else if (kind === 'teach') home = setMilkRunning(home, target.driver);
      if (['steel', 'forge', 'plate', 'unplate', 'tanks', 'untanks', 'hitch', 'tow'].includes(kind)) events.push({type: 'homeCue', cue: HOME_CUES.loadOn});
      if (extra && ['chase', 'drive'].includes(kind)) requests.push({type: 'spawnWave', ambush: true,
        key: 'mule-watch/' + kind, n: extra, at: kind === 'drive' ? MULE_PLACES.dam : P.bridge, direction: {x: 1, z: 0}});
    }
  }
  if (next.job) {
    let jobView = {...view, player: {position: view.onFoot ? null : view.carPosition, speed: Math.abs(view.speedKmh ?? 0) / 3.6}};
    const before = next.job.stepState, stepIndex = next.job.stepIndex;
    const step = next.job.steps[stepIndex];
    if (next.kind === 'chase') {
      const metres = Math.min(ironLineLength(MULE_CHASE_PATH), (next.chaseMetres ?? 0) + 15 * dt);
      next.chaseMetres = metres;
      const position = sampleIronLine(MULE_CHASE_PATH, metres), beside = far(view.carPosition, position) <= 12 && !view.onFoot;
      next.beside = beside ? (next.beside ?? 0) + dt : 0;
      jobView = {...jobView, actors: [{id: 'iron-mule', position, health: 9999}], contact: next.beside >= 3 ? 'iron-mule' : null};
      next.train = {path: MULE_CHASE_PATH, metres};
      requests.push({type: 'marker', place: position});
      if (beside && !next.crisp) { say('mr-crisp', 'story.iron.3.crisp'); next.crisp = true; }
    }
    if (next.kind === 'defend') {
      const wave = before.wave ?? 0, waves = view.difficulty === 'easy' ? step.easyWaves : step.waves;
      next.battle ??= muleHaltBattle(home, seed, wave, waves[wave].count, view.difficulty);
      if (next.restart) {
        prompt = `Press ${controlKey('play', 'interact')} to start that lot again. Nobody has lost anything.`;
        if (tap && !view.homeTalking) { next.battle = muleHaltBattle(home, seed, wave, waves[wave].count, view.difficulty); next.restart = false; requests.push({type: 'muleRecover'}); }
        else return {home, state: next, events, requests, lines, prompt, used};
      }
      const fightDt = view.homeTalking ? 0 : dt;
      const fought = stepHomeRaidOut(home, next.battle, view, fightDt);
      next.battle = fought.raid; events.push(...fought.events);
      requests.push({type: 'solids', id: 'mule-halt-cover', solids: next.battle.defences});
      const tower = hasHomeFolk(home, 'finch') && home.builds.find(b => b.kind === 'tower' && b.stage === 4);
      if (tower && Math.floor(next.battle.seconds / HOME_CROSSBOW.seconds) > Math.floor((next.battle.seconds - fightDt) / HOME_CROSSBOW.seconds)) {
        const reach = tower.level === 2 ? HOME_BRACING.crossbowReach : HOME_CROSSBOW.reach;
        const rider = next.battle.riders.find(r => r.health > 0 && far(r.position, MULE_HALT.position) <= reach);
        if (rider) { next.battle = {...next.battle, riders: next.battle.riders.map(r => r === rider ? {...r, health: Math.max(0, r.health - HOME_CROSSBOW.damage)} : r)}; events.push({type: 'homeCue', cue: HOME_CUES.crossbow}); }
      }
      const nearBoiler = next.battle.riders.filter(r => r.health > 0 && far(r.position, MULE_HALT.position) < 7).length;
      next.battle = {...next.battle, boilerHealth: Math.max(0, next.battle.boilerHealth - nearBoiler * fightDt * 6)};
      if (next.battle.outcome === 'lost' || next.battle.boilerHealth <= 0) {
        next.restart = true; say('odessa', 'story.iron.5.restart');
        return {home, state: next, events, requests, lines, prompt: `Press ${controlKey('play', 'interact')} to start that lot again.`, used};
      }
      jobView = {...jobView, waveCleared: next.battle.riders.every(r => r.health <= 0), placeHealth: next.battle.boilerHealth};
    }
    next.job = stepJob(next.job, jobView, view.homeTalking ? 0 : dt);
    // These jobs are nested. Their done event must never end open roaming.
    events.push(...next.job.events.filter(e => !['done', 'waveStarted', 'waveCleared', 'waveRestarted', 'roofBoard'].includes(e.type)));
    for (const e of next.job.events) if (e.type === 'roofBoard') events.push({...e, type: 'muleRoofBoard'});
    requests.push(...next.job.requests.filter(r => !['follow', 'spawnWave', 'refill'].includes(r.type)));
    const train = next.job.requests.find(r => r.type === 'train');
    if (train) next.train = {path: train.path, metres: train.metres, owned: next.kind !== 'board'};
    if (view.controls?.whistle && !state.whistling) cue('trainWhistle');
    next.whistling = !!view.controls?.whistle;
    if (next.job.events.some(e => e.type === 'gateBroken')) { home = set(home, {gate: true}); cue('gate'); }
    if (next.kind === 'defend' && (next.job.stepState.wave ?? 0) !== (before.wave ?? 0)) {
      next.battle = null;
      const wave = next.job.stepState.wave ?? 0;
      if (wave < 3) say(wave === 2 ? 'mr-crisp' : 'pim', 'story.iron.5.' + ['rule', 'tuesday', 'crisp'][wave]);
    }
    if (next.kind === 'drive' && stepIndex === 1 && next.job.stepIndex === 2) {
      for (const [speaker, ids] of [['jax', ['tanks', 'salt']], ['odessa', ['wet', 'lick']], ['auntie-solder', ['hollis', 'hollis2']]])
        for (const id of ids) say(speaker, 'story.iron.6.' + id);
    }
    prompt = next.kind === 'chase' ? 'Stay right beside the Mule so Jax can study her coupling.' : next.kind === 'board' ?
      next.job.stepState.stage === 'clear' ? 'Jump clear of the cab.' : `Step out with ${controlKey('car', 'interact')}. Grapple to the roof, walk the marked plates, then hold ${controlKey('play', 'interact')} at the coupling.` :
      next.kind === 'defend' ? "Keep Mr Crisp's people off the boiler. Your friends will help." : `${controlKey('car', 'throttle', 'KeyW')} gives throttle. ${controlKey('car', 'brake', 'KeyS')} brakes. ${controlKey('car', 'boost')} blows the whistle. Start braking at the white board.`;
    if (next.job.done) {
      if (next.kind === 'milk') {
        home = finishMilkRun(home); say(next.destination === 'deck-town' ? 'captain-imre' : 'auntie-solder', next.destination === 'deck-town' ? 'story.iron.6.imre' : 'story.iron.milk.won');
        words('pim', 'You stopped her. I have written that down. Bring her back when you want another working.'); cue('platform');
      } else {
        const number = next.destination;
        home = set(home, {jobs: [...home.mule.jobs, number], ...(number === 4 ? {charge: {...home.mule.charge, load: 'used'}} : {}),
          ...(number === 6 ? {owned: home.raids.sittings} : {})});
        say(number === 3 || number === 4 ? 'jax' : 'pim', `story.iron.${number}.won`);
        if (number === 3) say('nell', 'story.iron.b3.nell');
        if (number === 5) say('odessa', 'story.iron.5.steam');
        if (number === 4) cue('charge');
        if (number === 6) { say('jax', 'story.iron.6.jax.' + (view.muleJaxKnown ? 'known' : 'new')); cue('platform'); }
      }
      requests.push({type: 'clearWave', key: 'mule-watch/' + next.kind});
      if (next.kind === 'defend') requests.push({type: 'solids', id: 'mule-halt-cover', solids: []});
      next.job = null; next.battle = null; next.kind = null; next.train = null; next.chaseMetres = 0; next.beside = 0;
      requests.push({type: 'muleRailEnd'});
    }
  }
  return {home, state: next, events, requests, lines, prompt, used};
}
