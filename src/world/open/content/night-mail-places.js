import story from '../../../story/threads/content/night-mail.js';
import {LAND} from '../../scablands-names.js';
import {ROAD_NET, roadPointFrom} from '../../scablands-road.js';
import {WHITES_LADDER} from '../../deck-plates.js';
import {localSitePoint, sitePosition, siteSpot} from '../site-rule.js';
import {radioPlace} from './radio-hill-voice-places.js';
import {DARK_START} from '../day-rule.js';

const here = 'night-mail';
const mail = spot => [here, spot];
const hill = spot => ['radio-hill', spot];
const ship = LAND.at('ships-in-sand');
const mix = (a, b, t) => LAND.at('ships-in-sand', a.x - ship.x + (b.x - a.x) * t, a.z - ship.z + (b.z - a.z) * t);
const landing = LAND.at('ships-in-sand', 38, 22);
const ladder = WHITES_LADDER.foot;
const besideLadder = (x, z) => LAND.at('ships-in-sand', ladder.x - ship.x + x, ladder.z - ship.z + z);
const shipSpots = {
  imre:besideLadder(-2.6,2), channel:besideLadder(-2.6,3.4),
  wick:besideLadder(1.4,2.6), sprat:besideLadder(.1,4.8),
};
const choiceNight = (world, choice) => world.ledger.history.find(row => row.choiceId === here+'/'+choice)?.night;
const shore = LAND.at('ships-in-sand', 66, 53);

export function nightMailPlace(place, world) {
  const seed = world.open.landSeed;
  if (place === 'radio-hill' || place === 'bell-buoy') return sitePosition(place, seed);
  if (place === 'ships-in-sand') return ladder;
  if (!Array.isArray(place)) return null;
  const [site, spot] = place;
  if (site !== here) return null;
  if (spot === 'landing') return landing;
  if (spot === 'ladder') return ladder;
  if (spot === 'shore') return shore;
  if (Object.hasOwn(shipSpots,spot)) return shipSpots[spot];
  if (spot === 'park') return siteSpot('radio-hill', seed, 'car-stop');
  if (spot === 'hut') return siteSpot('radio-hill', seed, 'door');
  const centre = sitePosition('radio-hill', seed);
  const base = radioPlace(hill('ramp-foot'), centre);
  const road = ROAD_NET.road('salt-road');
  const fork = roadPointFrom(road, base.x, base.z, 115);
  const whites = mix(base, shore, .1);
  const tracks = world.open.found.includes('bell-buoy') ? sitePosition('bell-buoy', seed) : mix(whites, shore, .64);
  const from = spot.startsWith('pursuer') ? fork : spot.startsWith('blocker') ? roadPointFrom(road, fork.x, fork.z, 35) : null;
  if (from) {
    const which = Number(spot.slice(-1)), cross = (which - 2) * 9;
    return {x:from.x+cross, z:from.z+12};
  }
  return ({
    'road-fork': fork, 'salt-fork': whites, bearing: tracks, 'walk-start': localSitePoint('radio-hill', seed, {x:4,z:26}),
    shelter: mix(base, shore, .075), 'far-shelter': mix(shore, landing, .35),
  })[spot] ?? null;
}

const steps = (ids, spots, radii) => ids.map((id, index) => ({id, at:mail(spots[index]), within:radii[index]}));
const atShip = {at:mail('ladder'), by:'foot', within:15, speaker:'captain-imre'};
export const nightMail = {
  story,
  place: nightMailPlace,
  call: {anywhere: true},
  scenes: {
    'the-spare': {at:mail('hut'), by:'foot', within:9, speaker:'hetty',
      destinations:{
        // Each way names itself on the map (ROUTE-NAMES-NOT-NULL).
        road:{at:mail('road-fork'), by:'car', within:38, name:'The road, lamps lit'},
        whites:{at:mail('salt-fork'), by:'car', within:40, name:'Across the Whites'},
        walk:{at:mail('walk-start'), by:'foot', within:5, name:'On foot with the Walkers'},
      }, identifyDestinations: true},
    'on-the-air': {by:'car', radio:true, automatic:true},
    'road-chase': {by:'car'}, 'road-blocked': {by:'car'}, 'salt-drive': {by:'car'},
    walkers: {at:mail('shelter'), by:'foot', within:15},
    'walk-in-at-dawn': {...atShip, wait: view => view.partOfDay !== 'dark' && DARK_START},
    'before-dawn': {...atShip, speaker:'wick'}, 'late-with-valve': {...atShip, speaker:'wick'},
    'broken-valve': {...atShip, speaker:'wick'}, 'the-channel': {
      ...atShip, marker:mail('channel'), talkAt:mail('imre'), talkWithin:2.5,
    },
  },
  reports: {'radio-hill':mail('hut'), 'ships-in-sand':mail('ladder'), 'tin-town':['tin-town','gate']},
  mission(mission, context, record, rule, state) {
    const {world, seconds} = context;
    const handoffNight = choiceNight(world,'enter/the-spare');
    const night = world.ledger.night;
    const lateNight = handoffNight === undefined ? rule.ask({nights:1, since:'the-spare'}) : night > handoffNight;
    // The open-land clock starts at zero on reload. On the handoff night that
    // gives the player a fresh window, even before they choose a route.
    const beganAt = state.handedOff ?? (handoffNight === night ? 0 : seconds);
    const elapsed = seconds - beganAt;
    const delay = {elapsed, lateNight, late:'late'};
    if (mission.kind === 'drive') return {...mission, rule: {...mission.rule, ...delay,
      late:'lost', stranded:'lost', wrecked:'wrecked', success:'arrived', hiddenMoments:true,
      ...(context.world.open.found.includes('bell-buoy') && {nearCue:{at:'bell-buoy', within:400, cue:'open.buoy.bell'}}),
      moments:steps(mission.rule.moments, ['salt-fork','bearing','landing'], [65,75,48])}};
    const chase = mission.kind === 'outrun';
    const starts = Array.from({length:mission.cars}, (_, i) => mail((chase ? 'pursuer-' : 'blocker-') + (i + 1)));
    return {...mission, rule: {...mission.rule, ...delay, delivery:true, riderStarts:starts,
      escape:mail('landing'), escapeWithin:45, success:chase ? 'away' : 'won', wrecked:chase ? 'caught' : 'lost'}};
  },
  onEntry(beatId, context, state) {
    if (beatId === 'the-spare') state.handedOff = context.seconds;
  },
  before(record, context, staging, rule, _state, decision) {
    if (!['walkers','walk-in-at-dawn'].includes(record.beat)) return null;
    const {view, world} = context;
    const walkedNight = choiceNight(world,'choice/walk');
    const nextNight = walkedNight === undefined ? rule.ask({nights:1}) : world.ledger.night > walkedNight;
    if (record.beat === 'walkers' && !nextNight && view.partOfDay === 'dark' && decision.interact && view.onFoot &&
        rule.ask({reach: staging.at, within: staging.within})) {
      decision.interact = false;
      return {leave:{to:'hearth-bank', night:world.ledger.night}};
    }
    const stageWalk = (key, out) => ({...out, choices:[{id:here+'/'+key,effects:[{type:'mark',id:here+'/'+key}]}]});
    if (record.beat === 'walkers' && nextNight && !world.ledger.marks.includes(here+'/walk-resumed')) {
      const car = nightMailPlace(mail('park'), world), foot = nightMailPlace(mail('shelter'), world);
      return stageWalk('walk-resumed',{requests:[
        {type:'threadTaken', id:here, held:true, car, foot},
        {type:'threadTaken', id:here, held:false},
      ], waitSeconds: DARK_START});
    }
    if (record.beat === 'walk-in-at-dawn' && !world.ledger.marks.includes(here+'/second-leg') && !rule.has('entered', record.beat)) {
      const foot = nightMailPlace(mail('far-shelter'), world);
      return stageWalk('second-leg',{requests:[{type:'threadFootPosition', place:foot}]});
    }
    return null;
  },
  afterChoice(beatId, choice, context, rule) {
    if (beatId !== 'the-channel' || !rule.has('chose', 'walk')) return [];
    const park = nightMailPlace(mail('park'), context.world);
    return [
      {type:'threadTaken', id:here, held:true, car:park, foot:{...park,x:park.x+3}},
      {type:'threadTaken', id:here, held:false},
    ];
  },
  people(world, record) {
    if (record.end || !['the-spare','walkers','walk-in-at-dawn','before-dawn','late-with-valve','broken-valve','the-channel'].includes(record.beat)) return [];
    const at = key => nightMailPlace(mail(key), world);
    const guest = (id, position, task = 'stand') => ({id, figure:id, position, task});
    if (record.beat === 'the-spare') return [guest('rell', at('walk-start'))];
    if (record.beat === 'walkers' || record.beat === 'walk-in-at-dawn')
      return [guest('rell', at(record.beat === 'walkers' ? 'shelter' : 'ladder'), 'walk')];
    return [guest('wick',at('wick')),guest('sprat',at('sprat')),guest('captain-imre',at('imre'))];
  },
};
