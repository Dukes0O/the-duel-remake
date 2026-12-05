import {controlKey} from '../../control-text.js';
import {DARK_START} from './day-rule.js';
import {makeRng} from '../../rng.js';
import {createJob, stepJob} from '../jobs/job-engine.js';
import {IRON_LINE, ironLineLength, nearestIronLineDistance} from '../iron-line.js';
import {LAND} from '../scablands-names.js';
import {MULE_HALT, MULE_PLATFORM, MULE_PLACES as P, MULE_SWITCHES, MULE_POINTS_JOB, muleWagonJob,
  MULE_CUES as C, MULE_WORDS as W, muleLine, muleDeskReady, muleNextBid} from './content/home-mule.js';
import {HOME_FOLK, hasHomeFolk} from './content/home-folk.js';
import {spareHomeHut} from './home-folk-rule.js';
import {buildingDoor} from './home-rule.js';
import {openMuleTwoSitting} from './home-mule-two-work.js';
import {stepMuleTwo, muleTwoTarget, muleTwoNews, muleTwoMarks} from './home-mule-two-rule.js';
import {MULE_TWO_PLACES} from './content/home-mule-jobs.js';
export {advanceMulePoints} from './home-mule-two-work.js';
export {muleDeskReady, muleNextBid} from './content/home-mule.js';

const far = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const set = (home, fields) => ({...home, mule: {...home.mule, ...fields}});
export const muleLogged = home => home.mule?.nights.length === 3;
export const muleWatched = home => home.mule?.choice === 'tin-town' && home.mule.stopped;
export const muleExtraGuards = home => muleWatched(home) ? 1 : 0;
export const muleNight = (seed, night) => (night + makeRng(seed ^ 0x6d756c65).int(0, 4)) % 5 < 3;

// The resident's own words use the same findings and bid order as the cabinet.
export function muleGreeting(home, id) {
  if (id !== 'mr-pell' || !muleDeskReady(home)) return null;
  const side = muleNextBid(home);
  return W.books + ' ' + (side ? `The next side she will bid on is the ${side} side.` : 'There is no further bid to warn you about.');
}

// One sitting is opened by homePart, never by a drawing or a greeting.
export function openMuleSitting(home, night) {
  if (!home.mule) return home;
  let m = home.mule;
  if (m.opened === null && home.filter.clean !== null) home = set(home, {opened: home.raids.sittings});
  m = home.mule;
  if (m.met && m.watcher && hasHomeFolk(home, m.watcher) && home.raids.sittings > m.watchSitting && m.nights.filter(n => n !== m.selfNight).length < 2) {
    const nights = m.nights.includes(night) ? m.nights : [...m.nights, night].slice(0, 3);
    home = set(home, {nights, watchSitting: home.raids.sittings});
  }
  m = home.mule;
  if (m.pell === 'home' && home.raids.sittings >= m.deskSitting + 2) home = set(home, {books: true});
  if (muleLogged(home) && !home.mule.choice && (home.mule.lastReport === null || home.raids.sittings >= home.mule.lastReport + 3))
    home = set(home, {lastReport: home.raids.sittings});
  return openMuleTwoSitting(home);
}

// Builders use the existing shared crew slot and real-clock calculation, including time away and Wren's absence.
export function startMulePoints(home, moment) {
  if (!muleLogged(home) || home.mule.choice || home.mule.points || home.mule.load !== 'site' || home.crew.job ||
      !Number.isFinite(moment) || moment < 0) return home;
  return {...home, crew: {job: {kind: 'mule-points', i: 0, j: 0}, began: moment, done: 0}};
}
export function muleMarks(home) {
  const m = home.mule;
  return m ? [muleLogged(home) && 'iron/logged', m.points && 'iron/points', m.choice === 'tin-town' && 'iron/told-tin-town',
    m.freed && 'iron/wagon-freed', m.pell === 'home' && 'iron/pell-desk', m.pell === 'tin-town' && 'iron/pell-tin-town', ...muleTwoMarks(home)].filter(Boolean) : [];
}
export function muleNews(home) {
  const m = home.mule;
  if (m?.opened == null) return [];
  if (!m.met) return [W.invitation];
  if (!muleLogged(home)) return [`Pim has ${m.nights.length} of three nights written down. Sit at the Halt after dark, or take a resident there to keep the log.`];
  if (!m.choice) return [W.log, W.ways, W.work, ...(m.lastReport !== null ? [W.left] : [])];
  if (!m.freed) return [m.stopped ? 'The last wagon is waiting. Stop beside its door, find Mr Pell up the line, and drive both to the Halt.' :
    'Tin Town has put a barricade on the bridge. The Mule will come after dark.'];
  const continuation = muleTwoNews(home);
  if (m.owned !== null && m.owned !== undefined) return continuation;
  if (!m.pell) return [W.pell, ...continuation];
  if (m.pell === 'tin-town') return [W.tin, ...continuation];
  return [...(m.books ? [muleGreeting(home, 'mr-pell')] : [W.desk]), ...continuation];
}

const position = view => view.onFoot ? view.fighter?.position : view.carPosition;
export function muleTarget(home, view) {
  const m = home?.mule;
  if (!view.homeGround || !view.ironLine || m?.opened == null || view.homeTalking || view.fighter?.knockedDown) return null;
  const p = position(view), halted = Math.abs(view.speedKmh ?? 0) < 1.5;
  if (!p) return null;
  if (!m.met && far(p, MULE_HALT.position) < 7) return {kind: 'pim'};
  if (m.met && !muleLogged(home) && far(p, MULE_HALT.position) < 7) return {kind: 'log'};
  if (muleLogged(home) && !m.choice) {
    const odessa = view.people?.find(r => r.id === 'odessa');
    if (view.onFoot && far(p, odessa?.position) < 2.5) return {kind: 'tell'};
    if (halted && !view.onFoot && view.homeVehicle === 'flatbed') {
      if (m.load === 'stack' && far(p, P.rods.position) < 4) return {kind: 'rods'};
      if (m.load === 'bed' && far(p, MULE_HALT.position) < 7) return {kind: 'deliver'};
    }
    if (!m.points && far(p, MULE_HALT.position) < 7) return {kind: 'mend'};
    if (m.points && far(p, MULE_HALT.position) < 7) return {kind: 'switches'};
  }
  if (m.freed && !m.pell && halted && !view.onFoot) {
    const auntie = view.people?.find(r => r.id === 'auntie-solder');
    if (far(p, auntie?.position) < 3) return {kind: 'tin'};
    const hut = spareHomeHut(home);
    if (hut && far(p, buildingDoor(hut)) < 4) return {kind: 'desk', hut};
  }
  return muleTwoTarget(home, view);
}

export function mulePeopleRows(home, view, rows) {
  if (!view.homeGround || !view.ironLine || home?.mule?.opened == null) return rows;
  const m = home.mule, asPlace = p => ['iron-line', p.x - LAND.at('iron-line').x, p.z - LAND.at('iron-line').z];
  const post = (p, task = 'stand') => ({kind: 'post', at: asPlace(p), task});
  const platform = (across, along) => ({x: MULE_PLATFORM.x + Math.cos(MULE_PLATFORM.heading) * across + Math.sin(MULE_PLATFORM.heading) * along,
    z: MULE_PLATFORM.z - Math.sin(MULE_PLATFORM.heading) * across + Math.cos(MULE_PLATFORM.heading) * along});
  let kept = [...rows, {id: 'pim', figure: 'walker-7', routine: {
    day: {kind: 'track', loop: true, stops: [[-.5, 2], [.5, 0], [0, -2]].map(([x, z]) => ({at: asPlace(platform(x, z)), seconds: 15, task: 'stand'}))},
    dusk: post(platform(0, 3), 'sit'), dark: post(platform(0, 3), 'sit')}}];
  if (m.watcher && !muleLogged(home)) kept = kept.map(r => r.id === (m.watcher === 'growers' ? 'grower-1' : m.watcher) ? {...r,
    routine: {day: post(platform(0, -2), 'sit')}} : r);
  if (muleWatched(home)) kept.push({id: 'mule-bridge-watch', figure: 'road-rat-lookout',
    routine: {day: post({...P.dropped.position, z: P.dropped.position.z + 12})}});
  if (m.freed) kept = [...kept.filter(r => r.id !== 'jax'), {id: 'jax', figure: 'jax',
    routine: {day: post(m.owned !== null && m.owned !== undefined ? MULE_TWO_PLACES.teach.position : MULE_TWO_PLACES.bridge.position)}}];
  if (m.stopped && m.rescued < 2) kept.push({id: 'mr-pell', figure: 'walker-2', routine: {
    day: {kind: 'wander', around: asPlace(P.pell.position), radius: 2, pause: [8, 15]}}});
  else if (m.freed && m.pell !== 'home') kept.push({id: 'mr-pell', figure: 'walker-2', routine: {day:
    post(m.pell === 'tin-town' ? LAND.at('tin-town', 25, 10) : MULE_HALT.position, 'sit')}});
  return kept;
}

// A nested job runs the existing step kinds. The enclosing roam keeps the world, clock, people and driving alive.
export function stepHomeMule(home, state = {}, view, dt, {tap = false, loadTap = false, moment, seed, night} = {}) {
  const events = [], requests = [], lines = [], answers = [];
  let waitSeconds = 0;
  let next = {...state}, prompt = '', used = false;
  const emit = key => events.push({type: 'homeCue', cue: C[key]});
  const say = (speaker, words) => lines.push({speaker, words});
  if (!view.homeGround || !view.ironLine || home.mule?.opened == null) return {home, state: {}, events, requests, lines, prompt, used};
  if (home.mule.freed && (state.job && !['points', 'wagon'].includes(state.kind) || muleTwoTarget(home, view)))
    return stepMuleTwo(home, state, view, dt, {tap, loadTap, moment, seed});
  const target = state.job ? null : muleTarget(home, view), m = home.mule, dark = view.partOfDay === 'dark';
  const atHalt = far(position(view), MULE_HALT.position) < 7;
  const helper = home.folk.find(r => r.id !== 'mr-pell' && r.id !== m.watcher && hasHomeFolk(home, r.id) &&
    !view.homeRaidParty?.includes(r.id) && !(r.id === 'wren' && home.apprentice) &&
    !(home.crew.job && ['rook', 'wren'].includes(r.id)));
  const canWait = atHalt && m.met && !muleLogged(home) && m.selfNight === null && !dark;
  const action = (view.jobEvents ?? []).find(e => e.type === 'talkChoice' && e.scene?.startsWith('home-ground/mule/') && ['wait-dark', 'send-watcher'].includes(e.id));
  if (action?.id === 'wait-dark' && canWait) {
    waitSeconds = Math.max(0, DARK_START - (view.homeDaySeconds ?? 0));
    emit('whistle'); used = true;
  }
  if (action?.id === 'send-watcher' && atHalt && helper && !m.watcher && !muleLogged(home)) {
    home = set(home, {watcher: helper.id, watchSitting: home.raids.sittings}); used = true;
    say('pim', 'I will keep a place on the bench. Two people counting is better than one person guessing.');
  }
  next.dark = dark ? (state.dark ?? 0) + dt : 0;
  next.sat = dark && far(position(view), MULE_HALT.position) < 8 ? (state.sat ?? 0) + dt : 0;
  const running = muleNight(seed, night), pass = dark && running && next.dark >= 20;
  if (pass && !state.passed) { emit('pass'); next.passed = true; }
  if (m.choice === 'tin-town' && !m.stopped && pass) {
    home = set(home, {stopped: true}); next.departure = 0; emit('barricade'); emit('wagon'); say('pim', W.broken);
  }
  if (target) {
    switch (target.kind) {
      case 'pim':
        prompt = `Press ${controlKey('play', 'interact')} to ask Pim about the train.`;
        if (tap) { home = set(home, {met: true}); say('pim', muleLine('story.iron.1.start')); say('pim', W.ways); emit('whistle'); used = true; }
        break;
      case 'log': {
        prompt = canWait ? `Press ${controlKey('play', 'interact')} to sit with Pim and wait for dark.` : pass && next.sat >= 20 && m.selfNight === null ? `Press ${controlKey('play', 'interact')} to log the Mule passing.` :
          helper && !m.watcher ? `Press ${controlKey('play', 'interact')} to send ${helper.id === 'growers' ? 'one of the growers' : HOME_FOLK.find(p => p.id === helper.id).name} to sit with Pim and count. You can log one night yourself after dark.` :
          'Stay at the Halt after dark to see the Mule. Your person counts on each later sitting.';
        if (tap && pass && next.sat >= 20 && m.selfNight === null && !m.nights.includes(night)) {
          home = set(home, {selfNight: night, nights: [...m.nights, night]}); used = true;
          say('pim', muleLogged(home) ? W.log : m.watcher ? 'That is your night written down. Your person is keeping the other nights for you.' : 'That is one night written down. Send someone to sit here for the others.');
        } else if (tap && canWait) {
          say('pim', 'Pull up a seat. I will give you a nudge when she comes.'); used = true;
        } else if (tap && helper && !m.watcher) {
          home = set(home, {watcher: helper.id, watchSitting: home.raids.sittings}); used = true;
          say('pim', 'I will keep a place on the bench. Two people counting is better than one person guessing.');
        }
        break;
      }
      case 'tell':
        prompt = `Press ${controlKey('play', 'interact')} to tell Odessa about the Mule. Her people will barricade the bridge.`;
        if (tap) { home = set(home, {choice: 'tin-town'}); say('odessa', W.told); used = true; }
        break;
      case 'rods': case 'deliver':
        prompt = target.kind === 'rods' ? `Tap ${controlKey('play', 'interact')} to load 300 kilograms of steel rods for Pim.` : `Tap ${controlKey('play', 'interact')} to unload the steel rods at the Halt.`;
        if (loadTap) { home = set(home, {load: target.kind === 'rods' ? 'bed' : 'site'}); emit('points'); used = true; }
        break;
      case 'mend':
        prompt = home.crew.job?.kind === 'mule-points' ? `Rook and Wren have worked ${Math.floor(home.crew.done / 60)} of sixty real minutes on the points.` :
          home.crew.job ? 'Your builders are busy. They will mend the points when their current work is finished.' :
          m.load === 'site' ? `Press ${controlKey('play', 'interact')} to give Rook and Wren the points. They need one real hour.` : W.work;
        if (tap) { const started = startMulePoints(home, moment); used = started !== home; home = started; }
        break;
      case 'switches':
        prompt = dark && running ? `Press ${controlKey('play', 'interact')} to follow Tuesday and throw the three switches.` : 'The points are ready. Come back on a Mule night after dark.';
        if (tap && dark && running && !next.job) {
          next.job = createJob(MULE_POINTS_JOB, seed); next.kind = 'points';
          say('pim', muleLine('story.iron.1.start')); say('pim', muleLine('story.iron.1.tuesday')); emit('whistle'); used = true;
        }
        break;
      case 'desk':
        prompt = `Press ${controlKey('play', 'interact')} to give Mr Pell this spare hut and a desk on your ground.`;
        if (tap) {
          home = {...set(home, {pell: 'home', deskSitting: home.raids.sittings}), folk: [...home.folk,
            {id: 'mr-pell', hut: {i: target.hut.i, j: target.hut.j}, arrived: true}]};
          say('mr-pell', W.desk); used = true;
        }
        break;
      case 'tin':
        prompt = `Press ${controlKey('play', 'interact')} to send Mr Pell to Auntie Solder with his books.`;
        if (tap) { home = set(home, {pell: 'tin-town'}); say('auntie-solder', W.tin); requests.push({type: 'marker', place: P.dam.position}); used = true; }
        break;
    }
  }
  if (home.mule.stopped && !home.mule.freed && !next.job) {
    next.job = createJob(muleWagonJob(home.mule.choice), seed); next.job.stepState = {rescued: home.mule.rescued}; next.kind = 'wagon';
    say('mr-crisp', muleLine('story.iron.2.start')); say('pim', muleLine('story.iron.2.pim'));
  }
  if (next.job) {
    const before = next.job.stepState;
    const wagon = next.kind === 'wagon';
    const jobView = {...view, player: {position: view.onFoot ? null : view.carPosition, speed: Math.abs(view.speedKmh ?? 0) / 3.6}};
    // Rescue is from a stopped vehicle, never a person on foot with an absent player position.
    if (!wagon || !view.onFoot) next.job = stepJob(next.job, jobView, dt);
    requests.push(...next.job.requests); events.push(...next.job.events);
    if (wagon && (next.job.stepState.rescued ?? 0) > (before.rescued ?? 0)) {
      const count = next.job.stepState.rescued;
      home = set(home, {rescued: count});
      if (count === 1) { say('jax', muleLine('story.iron.2.jax.' + (view.muleJaxKnown ? 'known' : 'new'))); say('jax', muleLine('story.iron.2.jax.pell')); }
      else say('mr-pell', muleLine('story.iron.2.pell'));
      emit('wagon');
    }
    prompt = wagon ? 'Stop beside the marked door, collect Mr Pell, then drive both to the Rail Halt.' :
      view.onFoot ? 'Follow Tuesday to the marked switch. Walk up and lean on its handle. Return to your car after the third switch.' :
      (next.job.stepState.index ?? 0) >= 3 ? 'The switches are thrown. Drive back to Pim.' : `Hold ${controlKey('car', 'interact')} to step out of the car and follow Tuesday.`;
    if (next.job.done) {
      if (wagon) { home = set(home, {freed: true}); say('mr-pell', muleLine('story.iron.2.won')); say('auntie-solder', muleLine('story.iron.2.hollis')); say('mr-pell', W.pell); }
      else { home = set(home, {choice: 'points', stopped: true}); next.departure = 0; emit('points'); emit('wagon'); say('pim', muleLine('story.iron.1.won')); }
      next.job = null; next.kind = null;
    }
  }
  next.dog = tuesdayPose(state.dog, next.kind === 'points' ? MULE_SWITCHES[next.job?.stepState.index ?? 0]?.position : null, dt);
  next.train = pass && !home.mule.stopped ? {path: IRON_LINE, metres: 100 + (next.dark - 20) * 15 % Math.max(1, ironLineLength(IRON_LINE) - 100)} : null;
  if (next.departure !== undefined && next.departure < 120) {
    next.departure += dt;
    const from = home.mule.choice === 'tin-town' ? nearestIronLineDistance(IRON_LINE, P.dropped.position).metres : 90;
    next.train = {path: IRON_LINE, metres: from + next.departure * 15, detached: true};
  }
  next.wagon = home.mule.stopped && !home.mule.freed ? (home.mule.choice === 'points' ? P.siding.position : P.dropped.position) : null;
  if (home.mule.freed) {
    const more = stepMuleTwo(home, next, view, dt, {tap: tap && !used, loadTap: loadTap && !used, moment, seed});
    home = more.home; next = more.state; events.push(...more.events); requests.push(...more.requests); lines.push(...more.lines);
    prompt = more.prompt || prompt; used ||= more.used;
  }
  if (lines.some(line => line.speaker === 'pim') && atHalt && home.mule.met && !muleLogged(home)) {
    if (!dark && home.mule.selfNight === null) answers.push({id: 'wait-dark', words: 'Wait for dark.'});
    if (helper && !home.mule.watcher) answers.push({id: 'send-watcher', words: 'Send ' + (helper.id === 'growers' ? 'one of the growers' : HOME_FOLK.find(p => p.id === helper.id).name) + ' to keep the log.'});
  }
  return {home, state: next, events, requests, lines, prompt, used, answers, waitSeconds};
}

// Tuesday waits for the player at each handle. Walking belongs to the rules, and never to the picture.
export function tuesdayPose(old, target, dt) {
  const from = old ?? {...MULE_HALT.position, x: MULE_HALT.position.x - 2, yaw: 0};
  const goal = target ?? MULE_HALT.position, distance = far(from, goal), stride = Math.min(distance, .8 * dt);
  return {...from, x: from.x + (distance ? (goal.x - from.x) / distance * stride : 0),
    z: from.z + (distance ? (goal.z - from.z) / distance * stride : 0),
    yaw: distance > .01 ? Math.atan2(-(goal.z - from.z), goal.x - from.x) : from.yaw, walking: distance > .1};
}
