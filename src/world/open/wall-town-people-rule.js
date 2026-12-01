import {WALL_TOWN_PEOPLE, WALL_TOWN_LINES, TOWN_PEOPLE_LIMIT, DISTRICT_SECONDS, LAST_SONG_SECONDS} from './content/wall-town-people.js';
import {DUSK_START, DARK_START} from './day-rule.js';
import {routinePose, followRoutine} from './routine-rule.js';
import {scablandsActorHeightAt} from '../scablands-ground.js';

export const WALL_TOWN_CUES = Object.freeze({greeting: 'open.talk.hail', tag: 'open.scrap.paid',
  returned: 'open.pen.chain', escort: 'open.encounter.leave', wait: 'open.routine.home',
  band: 'open.market.voices', bonnet: 'home.fence.hammer', works: 'home.fence.hammer'});
const near = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const isDay = part => part === 'day' || part === 'dawn';
const local = (town, x, z, rise = 0) => {
  const at = {x: town.origin.x + x, z: town.origin.z + z};
  return {...at, y: rise ? town.floor + rise : scablandsActorHeightAt(at.x, at.z, town.floor)};
};
export const townBandPlaying = (part, darkSeconds = 0) => part === 'dusk' || part === 'dark' && darkSeconds < LAST_SONG_SECONDS;

// Pure schedules, including sleepers and people outside the town. Only the live
// selection below is put through the mover. No renderer owns this clock.
export function wallTownSchedule(town, {partOfDay = 'day', seconds = 0, clockSec = 0, darkSeconds = 0, seed = 0} = {}) {
  const part = isDay(partOfDay) ? 'day' : partOfDay;
  const playing = townBandPlaying(part, darkSeconds);
  return WALL_TOWN_PEOPLE.map(source => {
    let plan = source.routine[part];
    if (source.id === 'sump' && part === 'day' && clockSec >= 9 * 60)
      plan = {kind: 'post', at: [95, 31, 0], place: 'counting-house', task: 'inspect'};
    if (part === 'dark' && playing && ['ma-clutch', 'bonnet-bill', ...Array.from({length: 8}, (_, i) => 'ratchet-worker-' + (i + 1)),
      ...Array.from({length: 6}, (_, i) => 'ratchet-stallholder-' + (i + 1)), 'lug', 'tappet', 'spanner'].includes(source.id)) plan = source.routine.dusk;
    if (part === 'dark' && ['ratchet-stores-guard', 'ratchet-lamp-guard'].includes(source.id)) {
      const districts = [
        [[-30, 29], [12, 29], [14, 18], [14, -16], [32, -16]],
        [[108, -16], [114, -16], [120, -25]],
        [[135, -44], [118, -44], [104, -44]],
        [[85, -49], [85, -43], [104, -43], [104, -16], [84, -16]],
        [[84, 14], [84, 10], [84, -16], [32, -16], [14, -16], [14, 18], [12, 29]],
      ];
      const pace = 2.5;
      plan = {kind: 'track', place: 'round', stops: districts.flatMap((points, district) => {
        const path = [...points, districts[(district + 1) % districts.length][0]];
        const travel = points.reduce((sum, p, i) => sum + Math.hypot(path[i + 1][0] - p[0], path[i + 1][1] - p[1]) / pace, 0);
        return points.map((p, i) => ({at: [...p, 0], task: 'stand', seconds: i ? 0 : DISTRICT_SECONDS - travel}));
      })};
      const phase = source.id === 'ratchet-lamp-guard' ? 2 * DISTRICT_SECONDS : 0;
      const roundSeconds = (darkSeconds + phase) % (districts.length * DISTRICT_SECONDS);
      const target = routinePose({id: source.id, day: plan, pace, resolveAt: p => local(town, ...p)}, roundSeconds, seed);
      return {...source, plan, target, place: ['gate-yard', 'market', 'works', 'rows', 'stores'][Math.floor((darkSeconds + phase) / DISTRICT_SECONDS) % districts.length],
        awake: true, lamp: true, pace};
    }
    const target = routinePose({id: source.id, day: plan, resolveAt: p => local(town, ...p)}, seconds, seed);
    if (plan.rise) target.y = town.floor + plan.rise;
    return {...source, plan, target, place: plan.place, awake: plan.task !== 'sleep' && !(source.leaves && part !== 'day'),
      pace: 1.6, lamp: false};
  });
}

export function wallTownRows(town, timing, driver, escortId = null) {
  return wallTownSchedule(town, timing).filter(row => (row.awake || near(row.target, driver) < 6) && (near(row.target, driver) < 95 || row.id === escortId))
    .sort((a, b) => (a.id === escortId ? -1 : b.id === escortId ? 1 : near(a.target, driver) - near(b.target, driver)) || a.id.localeCompare(b.id))
    .slice(0, TOWN_PEOPLE_LIMIT).sort((a, b) => a.id.localeCompare(b.id));
}

export function wallTownGreeting(id, {partOfDay = 'day', darkSeconds = 0} = {}) {
  if (id === 'chain' || id === 'dunk' && !isDay(partOfDay) ||
      id === 'bonnet-bill' && !townBandPlaying(partOfDay, darkSeconds)) return null;
  const words = WALL_TOWN_LINES[id];
  return words ? {id: 'ratchet/greet/' + id, scene: {lines: words.map(words => ({speaker: id, words})), choices: [], autoAdvance: true}} : null;
}

export function townWaitPlace(town, feet, part) {
  if (isDay(part) && near(feet, town.spots['guard-gate']) <= 3) return true;
  // Tunnel mouths are authored by WALL-TOWN-GROUND. Waiting belongs below the
  // building, not on its public floor. The future bore card can add more doors.
  return ['tunnel-door-1', 'tunnel-door-2', 'tunnel-door-3'].some(id => {
    const at = town.spots[id];
    return near(feet, at) <= 3 && feet.y < at.y - .8;
  });
}

// Visit state stays in the people part, never in world/open or a player record.
export function stepWallTownVisit(previous = {}, context, dt) {
  const {world, view, seconds} = context, town = view.wallTown;
  if (!town) return {state: previous, requests: [], events: [], choices: []};
  const part = view.partOfDay ?? 'day', feet = view.onFoot && view.fighter?.position;
  const state = {...previous, held: !!view.interact, darkSeconds: part === 'dark'
    ? (previous.part === 'dark' ? previous.darkSeconds ?? 0 : 0) + dt : 0, part};
  const requests = [], events = [], choices = [];
  const cue = key => events.push({type: 'homeCue', cue: WALL_TOWN_CUES[key]});
  const talk = (id, lines, options = []) => {
    state.talk = 'ratchet/' + id;
    requests.push({type: 'talk', id: state.talk, person: 'chain', speaker: 'chain',
      scene: {lines: lines.map(words => ({speaker: 'chain', words})), choices: options, autoAdvance: !options.length}});
  };
  const atGate = feet && near(feet, town.spots['guard-gate']) <= 3;
  const atChain = atGate || part === 'dusk' && near(feet, local(town, -33, 35)) <= 3;
  const cargo = view.wallTownCargo ?? {};
  const hasCargo = Object.values(cargo).some(n => Number.isFinite(n) && n > 0) || world.open.home?.tin?.some(Boolean);
  let waitSeconds = 0;
  if (state.talk) {
    const selected = (view.jobEvents ?? []).find(e => e.type === 'talkChoice' && e.scene === state.talk);
    const closed = (view.jobEvents ?? []).some(e => ['openTalkClosed', 'openTalkSkipped'].includes(e.type) && e.scene === state.talk);
    if (selected) {
      if (selected.id === 'tag' && atGate && isDay(part) && hasCargo && world.scrap >= 2 && !state.tag) {
        const count = world.open.journal.filter(e => e.choiceId?.startsWith('ratchet/tag/')).length;
        choices.push({id: 'ratchet/tag/' + count, effects: [{type: 'scrap', by: -2}]});
        state.tag = {hung: true}; state.admitted = true; cue('tag');
      }
      if (selected.id === 'return' && atChain && state.tag && part === 'dusk') {
        state.tag = null; state.admitted = false; cue('returned'); talk('returned', WALL_TOWN_LINES.returned);
      }
      if (selected.id === 'wait' && townWaitPlace(town, feet, part)) {
        waitSeconds = isDay(part) ? Math.max(0, DUSK_START - (view.daySeconds ?? view.clockSec ?? 0)) : part === 'dusk'
          ? Math.max(0, DARK_START - (view.daySeconds ?? view.clockSec ?? DUSK_START)) : 0;
        // In the dark there is no next part to wait for: the land's day ends at dark and a new one comes only when
        // the night passes at the hearth. A dark wait that gave a fresh dawn would add a day to the same cold night
        // (Claude, 30 November 2026). The tunnel cards decide what a night spent in the tunnel does.
        if (waitSeconds > 0) cue('wait');
      }
      if (selected.id !== 'return') state.talk = null;
    } else if (closed) state.talk = null;
  }
  const inTown = feet && feet.x > town.origin.x + 24 && feet.x < town.origin.x + 180 &&
    Math.abs(feet.z - town.origin.z) < 80 && feet.y > town.floor - .6;
  if (!state.escort && inTown && (state.tag && part === 'dark' || !hasCargo && !state.admitted)) {
    state.escort = {id: isDay(part) ? 'chain' : 'ratchet-lamp-guard', leg: 0}; cue('escort');
  }
  if (state.escort && feet) {
    const route = [local(town, 32, -16), local(town, 14, -16), local(town, 14, 18),
      local(town, 12, 29), local(town, -49, 29)];
    let leg = state.escort.leg;
    if (near(feet, route[leg]) < .6) leg++;
    if (leg === route.length) {
      state.escort = null; state.tag = null; state.admitted = false;
      events.push({type: 'wallTownWalkedOut'});
    } else {
      const moved = followRoutine({id: 'ratchet-escort-driver', position: feet, yaw: view.fighter.yaw ?? 0,
        distance: 0, returnRoute: previous.returnRoute}, route[leg], dt,
      {pace: 2.8, radius: .35, grid: view.peopleGrid, routeGrid: view.peopleGrid,
        returnBounds: route, routeExact: true});
      state.returnRoute = moved.returnRoute; state.escort = {...state.escort, leg};
      requests.push({type: 'threadFootPosition', place: moved.position});
    }
  }
  const tap = feet && view.interact && !previous.held && !view.homeTalking;
  if (!state.talk && !state.escort && tap) {
    if (atGate && isDay(part) && !state.tag) {
      const options = [{id: 'wait', words: 'Wait until dusk.'}];
      if (hasCargo && world.scrap >= 2) options.unshift({id: 'tag', words: 'Pay two scrap for the tag.'});
      talk('gate', hasCargo ? WALL_TOWN_LINES.chain : WALL_TOWN_LINES.refused, options);
    } else if (atChain && state.tag && part === 'dusk') {
      talk('return', [], [{id: 'return', words: 'Hand back the tag.'}]);
    } else if (townWaitPlace(town, feet, part)) {
      state.talk = 'ratchet/wait';
      requests.push({type: 'talk', id: state.talk, speaker: 'you', scene: {lines: [],
        choices: [{id: 'wait', words: 'Wait for the next part of the day.'}]}});
    }
  }
  const playing = townBandPlaying(part, state.darkSeconds);
  const listener = feet || view.carPosition;
  state.bandNearby = playing && near(listener, local(town, 157, -13)) < 40;
  if (state.bandNearby && !previous.bandNearby) cue('band');
  if (state.bandNearby && Math.floor(seconds / 4) !== previous.beat) cue('bonnet');
  if (isDay(part) && near(listener, local(town, 135, -58)) < 40 && Math.floor(seconds / 4) !== previous.beat) cue('works');
  state.beat = Math.floor(seconds / 4);
  state.bandPlaying = playing;
  return {state, requests, choices, events, waitSeconds, ownsUse: !!state.talk || !!state.escort};
}
