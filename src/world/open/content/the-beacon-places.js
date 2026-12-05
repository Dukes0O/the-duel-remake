import story from '../../../story/threads/content/the-beacon.js';
import {namedThrow} from '../../../story/ledger.js';
import {LAND} from '../../scablands-names.js';
import {WHITES_DECKS, WHITES_LADDER} from '../../deck-plates.js';
import {localSitePoint, sitePosition} from '../site-rule.js';
import {DARK_START} from '../day-rule.js';
import {isHeld} from '../holds.js';
import {lightsPlace} from './lights-on-the-whites-places.js';

const id = story.id;
const buoy = spot => ['bell-buoy', spot];
const beacon = spot => [id, spot];
const ship = LAND.at('ships-in-sand');
const landing = LAND.at('ships-in-sand', 38, 22);
const mix = (from, to, t) => LAND.at('ships-in-sand',
  from.x - ship.x + (to.x - from.x) * t, from.z - ship.z + (to.z - from.z) * t);
const deckTop = {...WHITES_LADDER.top, y:WHITES_DECKS.find(deck => deck.id === WHITES_LADDER.to).y};
const atShip = {at:beacon('galley'), by:'foot', within:8, speaker:'wick', minHeight:3};
const atBuoy = {at:buoy('lamp-housing'), by:'foot', within:5, speaker:'wick'};
const nightWait = view => view.partOfDay !== 'dark' && DARK_START;
const tideNotice = (world, policy) => namedThrow(world, id + '/' + policy + '/night-' + world.ledger.night, .65);
const NIGHT_DELAY = 1;
const trialSeconds = 3;
const signalSeconds = story.beats['signal-return'].when.seconds;
const sceneAge = (view, beat) => {
  const scene = view.friendScenes?.[id];
  return scene?.beat === beat ? Math.max(0, (view.seconds ?? scene.since) - scene.since) : 0;
};
const approaching = (at, from, metres) => {
  const span = Math.hypot(from.x-at.x, from.z-at.z);
  return {...at, y:undefined, x:at.x+(from.x-at.x)*metres/span, z:at.z+(from.z-at.z)*metres/span,
    heading:Math.atan2(at.x-from.x, at.z-from.z)};
};
const unfinished = new Set(['guide-in', 'with-wick', 'drive-the-glass', 'lantern', 'by-hand', 'keep-a-light',
  'first-watch', 'on-the-word-watch', 'signal-lamp', 'dark-flare', 'dark-guide']);
const darkEnds = ['dark-buoy', 'watch-suspended'];
const offsets = {
  'lamp-housing': {x:2.1, z:0}, unload: {x:8, z:6}, 'road-side': {x:9, z:8},
  'salt-side': {x:-10, z:8}, 'bell-side': {x:0, z:-11},
};

export function beaconPlace(place, world) {
  const seed = world.open.landSeed;
  if (place === 'bell-buoy') return sitePosition(place, seed);
  if (place === 'ships-in-sand') return landing;
  if (!Array.isArray(place)) return null;
  if (place[0] === 'bell-buoy' && Object.hasOwn(offsets, place[1]))
    return localSitePoint('bell-buoy', seed, offsets[place[1]]);
  if (place[0] === 'ships-in-sand' && place[1] === 'patience-ladder') return deckTop;
  if (place[0] !== id) return null;
  if (place[1] === 'landing') return landing;
  if (place[1] === 'ladder') return WHITES_LADDER.foot;
  if (place[1] === 'galley') return lightsPlace('whites-galley',seed);
  return place[1] === 'firm-salt' ? mix(landing, sitePosition('bell-buoy', seed), .55) : null;
}

export function beaconLadder(world) {
  const record = world?.open.threads[id];
  return !!record && !record.end && ['with-wick', 'lantern'].includes(record.beat);
}

function endingNight(world, record) {
  return world.open.journal.findLast(row => row.type === 'thread' && row.key === id && row.after.end === record.end)?.night ?? record.began;
}

export function beaconTrialLit(open) {
  const threads = open?.parts?.threads;
  const trialUntil = threads?.friends?.[id]?.trialUntil ?? 0;
  return threads?.places?.checkpointsEnabled && threads.places.partOfDay === 'dark' && open.seconds < trialUntil;
}

export function beaconLampLit(world, part) {
  const record = world?.open.threads[id];
  if (part !== 'dark' || !record || !world.ledger.made.includes(id + '/lamp')) return false;
  if (record.end === 'signal-light')
    return world.ledger.night > endingNight(world, record) && tideNotice(world, 'radio') &&
      world.ledger.marks.includes(id + '/notice/' + world.ledger.night);
  if (record.end === 'nightly-light') return true;
  if (record.end === 'watch-expired') return ['first-watch','second-watch'].includes(record.beat);
  return !record.end && ['first-watch','second-watch','signal-return'].includes(record.beat);
}

export function beaconFlare(world, view) {
  if (view.partOfDay !== 'dark' || !view.checkpointsEnabled) return false;
  const record = world.open.threads[id];
  if (!record) return false;
  if (!record.end) {
    if (record.beat === 'dark-guide') return true;
    const choice = world.open.journal.findLast(row => row.type === 'thread' && row.key === id && row.after.beat === 'dark-flare');
    return record.beat === 'dark-flare' && world.ledger.night - (choice?.night ?? record.began) >= NIGHT_DELAY;
  }
  return darkEnds.includes(record.end) && world.ledger.night > endingNight(world, record) &&
    tideNotice(world, 'flare') && !world.ledger.marks.includes(id + '/guided/' + world.ledger.night);
}

const glassRoute = ['ships', 'firm-salt', 'bell-buoy'].map((id, index) => ({
  id, at:[beacon('landing'),beacon('firm-salt'),buoy('unload')][index], within:index ? 75 : 38,
}));
const guide = mission => ({...mission, rule: {...mission.rule, home:beacon('landing'), pickup:'bell-buoy',
  followers:true, saltHaze:true, stretches:2, secondsEach:35, followersLoseLampsMetres:mission.rule.maxGapMetres,
  homeWithin:45, success:'home', walkedIn:'home', wrecked:'lost',
  moments:mission.rule.moments.map((id, index) => ({
    id, at:['bell-buoy',beacon('firm-salt'),beacon('landing')][index], within:55,
  })),
}});

export function beaconCart(world, view, mission) {
  const record = world.open.threads[id];
  const walkers = mission?.thread === id && mission.state.walkers;
  if (walkers) return walkers;
  if (view.partOfDay === 'dark' && record && !record.end && record.beat === 'signal-return') {
    const travelled = Math.min(sceneAge(view, record.beat), signalSeconds) * 1.6;
    const bell = beaconPlace('bell-buoy',world);
    const approach = beaconPlace(buoy('bell-side'),world);
    return approaching(bell, approach, 16 - travelled);
  }
  if (beaconFlare(world, view) || record && !record.end &&
      (['at-the-buoy','guide-in','dark-guide'].includes(record.beat) || record.beat === 'flare' && view.partOfDay === 'dark'))
    return beaconPlace('bell-buoy', world);
  return null;
}

export const theBeacon = {
  story,
  place: beaconPlace,
  scenes: {
    'at-the-buoy': {at:'bell-buoy', within:32},
    'guide-in': {at:'bell-buoy', by:'car', within:60},
    'with-wick': atShip,
    lantern: {at:beacon('ladder'), by:'foot', within:6, speaker:'wick'},
    'drive-the-glass': {at:beacon('landing'), by:'car', within:38},
    'by-hand': {at:buoy('unload'), by:'foot', within:15},
    'keep-a-light': {...atBuoy, radio:true},
    'first-watch': {...atBuoy, within:18, wait:nightWait},
    relight: {...atBuoy, wait:nightWait}, 'second-watch': {...atBuoy, within:18},
    'on-the-word-watch': {by:'car'},
    'signal-lamp': {...atBuoy, wait:nightWait},
    'dark-flare': {witness:true},
    'dark-guide': {at:'bell-buoy', by:'car', within:60},
  },
  follow: {
    lantern: {
      scene: {at:beacon('landing'), by:'car', within:38},
      mission: {
        id:id+'/drive-the-lantern', kind:'drive', by:'car', holds:story.beats['drive-the-glass'].mission.holds,
        rule:{moments:glassRoute, success:'intact'},
        outcomes:{intact:{next:'by-hand'}},
      },
    },
  },
  before(record, {seconds, view, previousEvents}, staging, rule, state) {
    if (record.beat !== 'keep-a-light') return null;
    if (previousEvents.some(event => event.type === 'threadMissionOutcome' && event.id === id+'/light-the-buoy'))
      state.trialUntil = seconds + trialSeconds;
    return (state.trialUntil ?? 0) > seconds && view.partOfDay === 'dark' ? {state, choices:[], events:[], requests:[]} : null;
  },
  reports: {'ships-in-sand':beacon('ladder'), 'radio-hill':['radio-hill','door']},
  expired(record, rule) {
    const retry = story.ignored[1];
    if (['relight','second-watch'].includes(record.beat) && rule.ask(retry.when)) return retry;
    const [opening,, unfinishedStage] = story.ignored;
    if (unfinished.has(record.beat) && rule.ask(unfinishedStage.when)) return unfinishedStage;
    return record.beat === 'at-the-buoy' && rule.ask({nights:opening.afterNights, since:'flare'}) ? opening : null;
  },
  mission(mission) {
    if (mission.kind === 'onfoot')
      return {...mission, rule:{...mission.rule, footAction:true, success:'lit', within:2.5}};
    if (mission.kind !== 'drive') return mission;
    if (mission.rule.maxGapMetres) return guide(mission);
    return {...mission, rule:{...mission.rule, success:'intact', wrecked:'broken', breakAtKmh:10,
      moments:glassRoute}};
  },
  afterEnd(context, record, rule, state, decision, observed) {
    const {world, view, holds} = context;
    const night = world.ledger.night;
    if (decision.activeMission || isHeld(holds, 'signs') || view.partOfDay !== 'dark') return null;
    if (record.end === 'signal-light' && night > endingNight(world, record) && tideNotice(world, 'radio') &&
        !view.onFoot && !world.ledger.marks.includes(id + '/notice/' + night)) {
      return {notice:story.beats['on-the-word-watch'].lines,
        choices:[{id:id+'/notice/'+night,effects:[{type:'mark',id:id+'/notice/'+night}]}]};
    }
    if (!beaconFlare(world,view) || !observed || view.onFoot || !rule.ask({reach:'bell-buoy',within:60})) return null;
    const mission = guide(story.beats['dark-guide'].mission);
    const seen = id + '/guided/' + night;
    const outcomes = Object.fromEntries(Object.entries(mission.outcomes).map(([key, row]) =>
      [key,{...row,next:undefined,effects:[...row.effects,{type:'mark',id:seen}]}]));
    return {mission:{...mission,id:mission.id+'/'+night,outcomes}, notice:story.beats['dark-guide'].lines};
  },
  people(world, record, view) {
    const at = spot => beaconPlace(spot,world);
    const pose = (id, position, task = 'stand', yaw = 0) => ({id,figure:id,position,task,yaw});
    if (record.end && !beaconFlare(world, view) && view.threadMission?.thread !== id) {
      const ladder = at(beacon('ladder'));
      return [pose('wick',ladder),pose('captain-imre',{...ladder,x:ladder.x+2.5}),
        pose('sprat',{...ladder,z:ladder.z+2.5})];
    }
    if (['with-wick','lantern'].includes(record.beat))
      return [pose('wick',at(beacon(record.beat === 'lantern' ? 'ladder' : 'galley')))];
    if (record.beat === 'by-hand') return [pose('sprat',at(buoy('bell-side')))];
    if (['first-watch','relight','second-watch','keep-a-light'].includes(record.beat)) {
      const sprat = pose('sprat',at(buoy('bell-side')));
      if (record.beat === 'relight' &&
          (view.partOfDay !== 'dark' || world.ledger.history.findLast(row => row.key === id+'/put-out')?.night === world.ledger.night))
        return [sprat];
      const bracket = at(buoy('lamp-housing'));
      if (['first-watch','relight'].includes(record.beat)) {
        const remaining = Math.max(0, 9 - sceneAge(view, record.beat) * 1.6);
        const wick = approaching(bracket,landing,remaining);
        return [pose('wick',wick,remaining ? 'walk' : 'stand',wick.heading),sprat];
      }
      return [pose('wick',bracket),sprat];
    }

    const position = beaconCart(world, view, view.threadMission);
    if (!position) return [];
    const head = world.ledger.marks.includes('lights-on-the-whites/sprat-led') ? 'sprat' : 'fathom';
    const walking = !!view.threadMission?.state.walkers || !record.end && record.beat === 'signal-return';
    return [head, head === 'sprat' ? 'fathom' : 'sprat', 'kedge'].map((id,i) =>
      pose(id,{...position,x:position.x+i*1.75,z:position.z+i},walking ? 'walk' : 'stand',position.heading));
  },
};
