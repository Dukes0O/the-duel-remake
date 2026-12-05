import {controlKey} from '../../control-text.js';
import {stepHomeRaidOut} from './home-raidout-rule.js';
// The release tray and the self-haul are separate physical actions. No menu selects either.
import {COLLECTION, COLLECTION_CUES} from './content/home-collection.js';
import {MULE_HALT, MULE_PLACES} from './content/home-mule.js';
import {IRON_LINE, IRON_RAIL_GATE_SPUR, ironLineLength, sampleIronLine} from '../iron-line.js';
import {createJob, stepJob} from '../jobs/job-engine.js';
import {groundCentre, outsideBy, homeLoadKg} from './home-rule.js';
import {startHomeRaid} from './home-raid-rule.js';

export const COLLECTION_DEPOT = Object.freeze({...MULE_PLACES.dam.position, x: MULE_PLACES.dam.position.x + 28});
export function recoverCollection(home) {
  return ['depot', 'returning'].includes(home.collection?.where)
    ? {...home, collection: {...home.collection, where: 'home', recovery: null}} : home;
}
const gap = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
export const collectionReleaseTray = () => ({x: COLLECTION_DEPOT.x - 10, z: COLLECTION_DEPOT.z + 5});
const haltIndex = IRON_LINE.findIndex(p => p.id === 'rail-halt');
export const COLLECTION_RETURN_RAIL = Object.freeze([
  {id: 'collection-depot', position: COLLECTION_DEPOT},
  ...IRON_RAIL_GATE_SPUR.slice(0, 2).toReversed(), ...IRON_LINE.slice(haltIndex, 4).toReversed(),
]);
export function collectionRecoveryTarget(home, view) {
  const c = home?.collection;
  if (!view.homeGround || c?.ending !== 'taken' || c.where !== 'depot' || view.homeTalking ||
      view.fighter?.knockedDown || Math.abs(view.speedKmh ?? 0) >= 1.5) return null;
  const p = view.onFoot ? view.fighter?.position : view.carPosition;
  if (view.onFoot && gap(p, collectionReleaseTray()) <= 2) return 'release';
  if (gap(p, COLLECTION_DEPOT) > 5) return null;
  if (c.target === 'filter') return !view.onFoot && view.homeVehicle === 'flatbed' && homeLoadKg(home) + 440 <= 9000 ? 'hook' : null;
  return view.onFoot ? 'engine' : null;
}
function chase(home, seed, where, difficulty) {
  const raid = startHomeRaid(home, seed, false, difficulty);
  return {...raid, id: 'collection-return/' + home.collection.sitting, seed, vehicle: 'flatbed', from: groundCentre(home), nest: {centre: COLLECTION_DEPOT, gate: COLLECTION_DEPOT},
    seen: true, loud: true, entered: true, chase: true, friends: [], crates: [], trail: [], heldCrate: null, damage: 0,
    entry: {x: where.x, z: where.z + 25}, normal: {x: 0, z: 1},
    riders: raid.riders.slice(0, 2).map((r, n) => ({...r, id: `collection-return/${home.collection.sitting}/${n}`,
      kind: 'bike', chaser: true, post: {...where}, nextShot: 2, shots: 0, position: {x: where.x + (n ? 5 : -5), z: where.z + 25}}))};
}
export function stepCollectionRecovery(home, previous, view, dt, {tap, seed}) {
  let state = {forms: [], ...previous, departed: 12}, events = [], requests = [], lines = [], prompt = '', used = false;
  const cue = key => events.push({type: 'homeCue', cue: COLLECTION_CUES[key]});
  const say = words => lines.push({speaker: 'mr-crisp', words});
  const target = collectionRecoveryTarget(home, view), c = home.collection;
  if (target === 'release') prompt = `Press ${controlKey('play', 'interact')} to pay sixty scrap for the release of your load. You have ${home.scrap} scrap.`;
  if (target === 'hook') prompt = `Press ${controlKey('play', 'interact')} to hook your settling tank to the flatbed. Two hired Rats will follow you home.`;
  if (target === 'engine') prompt = `Press ${controlKey('play', 'interact')} to hook the wagons with your Mule engine. Drive to the Halt, then take your car home. Two hired Rats will follow.`;
  if (tap && target) {
    used = true;
    if (target === 'release') {
      say('Collection charges. Terribly sorry.');
      if (home.scrap >= COLLECTION.price) { home = recoverCollection({...home, scrap: home.scrap - COLLECTION.price}); cue('tow'); }
      else say('It needs sixty scrap. Your load will stay here until you are ready.');
    } else {
      home = {...home, collection: {...c, where: 'returning', recovery: {metres: 0, railDone: false}}};
      state.returnChase = chase(home, seed, COLLECTION_DEPOT, view.difficulty); cue('tow');
    }
  }
  if (home.collection.where === 'returning' && !view.homeTalking) {
    let p = view.onFoot ? view.fighter?.position : view.carPosition;
    if (home.collection.target === 'filter' && !view.onFoot && view.homeVehicle === 'flatbed' && view.carPosition) {
      home = {...home, flatbed: {x: view.carPosition.x, z: view.carPosition.z, yaw: view.homeCarHeading ?? home.flatbed.yaw}};
    }
    if (home.collection.target === 'mule' && !home.collection.recovery.railDone) {
      state.recoveryJob ??= {...createJob({id: 'collection-return-mule', name: 'Bring the wagons back', steps: [{kind: 'drivetrain',
        path: COLLECTION_RETURN_RAIL, massTonnes: 180, tractiveKn: 80, brakeKn: 100, maxSpeed: 18, stopAtEnd: true}]}, seed),
        stepState: {metres: home.collection.recovery.metres, speed: 0}};
      state.recoveryJob = stepJob(state.recoveryJob, {...view, controls: view.controls ?? {}}, dt);
      const train = state.recoveryJob.requests.find(r => r.type === 'train');
      requests.push(...state.recoveryJob.requests);
      if (train) {
        state.train = {path: train.path, metres: train.metres, owned: true}; p = train.position;
        home = {...home, collection: {...home.collection, recovery: {...home.collection.recovery, metres: train.metres}}};
      }
      if (state.recoveryJob.done) {
        home = {...home, collection: {...home.collection, recovery: {...home.collection.recovery, railDone: true}}};
        state.recoveryJob = null; state.train = null; p = MULE_HALT.position;
        requests.push({type: 'muleRailEnd', at: MULE_HALT.position});
        say('The wagons are at the Halt. Your car is waiting. I am sorry about the bikes.');
      }
      prompt = `${controlKey('car', 'throttle', 'KeyW')} gives throttle. ${controlKey('car', 'brake', 'KeyS')} brakes. Stop at the Halt, then drive your car home with the Rats behind you.`;
    } else prompt = home.collection.target === 'filter' ? 'Bring the settling tank home on your flatbed.' : 'The wagons are safe at the Halt. Lead the hired Rats back to your ground.';
    state.recoveryPosition = home.collection.target === 'filter' && (view.onFoot || view.homeVehicle !== 'flatbed') ? home.flatbed : p;
    state.returnChase ??= chase(home, seed, p ?? COLLECTION_DEPOT, view.difficulty);
    if (p && !state.returnChase.outcome) {
      const chaseView = state.recoveryJob ? {...view, onFoot: false, carPosition: p} : view;
      const fought = stepHomeRaidOut(home, state.returnChase, chaseView, dt);
      home = fought.home; state.returnChase = fought.raid; events.push(...fought.events);
    }
    state.battle = state.returnChase;
    const failed = (view.car?.armour ?? 100) <= 0 || view.fighter?.knockedDown;
    const carrying = home.collection.target === 'mule' ? home.collection.recovery.railDone : !view.onFoot && view.homeVehicle === 'flatbed';
    if (failed) {
      home = {...home, collection: {...home.collection, where: 'depot', recovery: null}};
      state.recoveryJob = state.train = state.returnChase = state.battle = null;
      requests.push({type: 'muleRailEnd'}, {type: 'muleRecover'});
      say('Your load is back at the depot. Nothing is lost. You can try again.');
    } else if (carrying && p && outsideBy(p.x, p.z, home) === 0) {
      home = recoverCollection(home); cue('tow'); state.battle = state.returnChase = null;
      say('Your load is home. There is no form for that. I am sorry.');
    }
  }
  if (home.collection.where === 'home') {
    state.recoveryJob = state.train = state.returnChase = state.battle = null;
    requests.push({type: 'marker', place: null});
  } else requests.push({type: 'marker', place: home.collection.where === 'depot' ? {...COLLECTION_DEPOT, radius: 6} : {...groundCentre(home), radius: 7}});
  return {home, state, events, requests, lines, prompt, used};
}
