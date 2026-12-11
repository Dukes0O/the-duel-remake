import { loadSkylineVehicle } from './skyline-vehicle.js';
import { featureFlags } from './feature-flags.js';
import {loadSirenaWreck} from './sirena-wreck-vehicle.js';
import { CARS } from './config.js';
import { createClassicVehicle, CLASSIC_VEHICLE_DIMENSIONS } from './classic-vehicles.js';
import { createUnlockedVehicle, UNLOCK_VEHICLE_DIMENSIONS } from './unlock-vehicles.js';
import { createKoenigseggVehicle, KOENIGSEGG_VEHICLE_DIMENSIONS } from './koenigsegg-vehicle.js';
import { createEnzoVehicle, ENZO_VEHICLE_DIMENSIONS } from './enzo-vehicle.js';
import { createMclarenF1Vehicle, MCLAREN_F1_VEHICLE_DIMENSIONS } from './mclaren-f1-vehicle.js';
import { createBolideVehicle, BOLIDE_VEHICLE_DIMENSIONS } from './bolide-vehicle.js';
import { createSirenaVehicle, SIRENA_VEHICLE_DIMENSIONS } from './sirena-vehicle.js';
import {createVascaVehicle, VASCA_VEHICLE_DIMENSIONS} from './vasca-vehicle.js';
import { loadHeroVehicle } from './hero-vehicle.js';
import { loadSpeirlingVehicle } from './speirling-vehicle.js';
import {isWorldVehicle, loadWastelandVehicle} from './wasteland-vehicles.js';
import {isWorkshopCar} from './vehicles/content/workshop-cars.js';
import {isTownJobTruck} from './vehicles/view/town-job-trucks.js';

// One source of model selection for the player, rival and personal-best ghost.
// Nine original models are ready synchronously. Heritage and Aurora share the
// licensed GLB, with the former F42 sport trim and the separate GT package.
// A pending or failed import never substitutes an earlier coupe silhouette.
export function createVehicleAssets({ loadWasteland = loadWastelandVehicle, loadSkyline = loadSkylineVehicle, loadHero = loadHeroVehicle, loadSpeirling = loadSpeirlingVehicle, loadWreck = loadSirenaWreck, flags = featureFlags } = {}) {
  const wasteland = new Map();
  // VEHICLE-LOAD-NO-HANG: why the last load of each model failed, so the renderer can say so when it draws a stand-in.
  const errors = new Map();
  const slot = (key, options) => usesWastelandModel(key) ? key : isWreck(key, options) ? 'sea-wreck' : source(key);
  const failure = (name, error) => { errors.set(name, error); return false; };
  let skyline, skylinePending, skylineFailed = false;
  let hero, pending, failed = false;
  let speirling, fanPending, fanFailed = false;
  let wreck, wreckPending, wreckFailed = false;
  const isWreck = (key, options) => key === 'falcone_sirena' && options?.finish === 'sea-wreck';
  const earnedFactories = { ferrari_enzo: createEnzoVehicle, mclaren_f1: createMclarenF1Vehicle, bugatti_bolide: createBolideVehicle, falcone_sirena: createSirenaVehicle,
    ...(flags.enabled('deep-vasca') ? {falcone_vasca:createVascaVehicle} : {}) };
  const earnedDimensions = { ...ENZO_VEHICLE_DIMENSIONS, ...MCLAREN_F1_VEHICLE_DIMENSIONS, ...BOLIDE_VEHICLE_DIMENSIONS, ...SIRENA_VEHICLE_DIMENSIONS,
    ...(flags.enabled('deep-vasca') ? VASCA_VEHICLE_DIMENSIONS : {}) };
  const licensedKinds = { falcone_heritage: 'sport', aurora_gt: 'gt' };
  // TOWN-JOBS-2-LOOK: the town's road-fight trucks are drawn with the town's own switch.
  const usesWastelandModel = key => isWorkshopCar(key) || isWorldVehicle(key) || isTownJobTruck(key);
  const modelEnabled = key => flags.enabled(isWorldVehicle(key) ? 'ash-vehicles' : isTownJobTruck(key) ? 'wasteland-town' : 'wasteland-cars');
  const source = key => usesWastelandModel(key) ? (modelEnabled(key) ? 'wasteland' : null) : key === 'nissan_skyline_gtr_r34' ? (flags.enabled('nissan-skyline') ? 'skyline' : null) : key === 'mcmurtry_speirling' ? 'speirling' : Object.hasOwn(CLASSIC_VEHICLE_DIMENSIONS,key) ? 'classic' : Object.hasOwn(UNLOCK_VEHICLE_DIMENSIONS,key) ? 'unlock' : Object.hasOwn(KOENIGSEGG_VEHICLE_DIMENSIONS,key) ? 'ultimate' : Object.hasOwn(earnedDimensions,key) ? 'earned' : Object.hasOwn(licensedKinds,key) ? 'licensed' : null;
  function status(key, options) {
    if (usesWastelandModel(key)) {
      if (!modelEnabled(key)) return 'error';
      const entry = wasteland.get(key);
      return entry?.factory ? 'ready' : entry?.failed ? 'error' : entry?.pending ? 'loading' : 'idle';
    }
    if (source(key) === 'skyline') return skyline ? 'ready' : skylineFailed ? 'error' : skylinePending ? 'loading' : 'idle';
    if (isWreck(key, options)) return wreck ? 'ready' : wreckFailed ? 'error' : wreckPending ? 'loading' : 'idle';
    if (source(key) === 'speirling') return speirling ? 'ready' : fanFailed ? 'error' : fanPending ? 'loading' : 'idle';
    if (source(key) === 'licensed') return hero ? 'ready' : failed ? 'error' : pending ? 'loading' : 'idle';
    return source(key) ? 'ready' : 'error';
  }
  function load(key, { retry = false, finish } = {}) {
    if (usesWastelandModel(key)) {
      if (!modelEnabled(key)) return Promise.resolve(false);
      let entry = wasteland.get(key);
      if (entry?.factory) return Promise.resolve(true);
      if (entry?.pending) return entry.pending;
      if (entry?.failed && !retry) return Promise.resolve(false);
      entry = {factory: null, failed: false, pending: null};
      wasteland.set(key, entry);
      entry.pending = Promise.resolve().then(() => loadWasteland(key)).then(factory => {
        if (typeof factory !== 'function') throw new TypeError('Workshop asset did not return a model factory.');
        entry.factory = factory; return true;
      }).catch(error => {entry.failed = true; return failure(key, error);}).finally(() => {entry.pending = null;});
      return entry.pending;
    }
    if (source(key) === 'skyline') {
      if (skyline) return Promise.resolve(true);
      if (skylinePending) return skylinePending;
      if (skylineFailed && !retry) return Promise.resolve(false);
      skylineFailed = false;
      skylinePending = Promise.resolve().then(loadSkyline).then(factory => {
        if (typeof factory !== 'function') throw new TypeError('Skyline asset did not return a model factory.');
        skyline = factory; return true;
      }).catch(error => { skylineFailed = true; return failure('skyline', error); }).finally(() => { skylinePending = null; });
      return skylinePending;
    }
    if (isWreck(key, {finish})) {
      if (wreck) return Promise.resolve(true);
      if (wreckPending) return wreckPending;
      if (wreckFailed && !retry) return Promise.resolve(false);
      wreckFailed = false;
      wreckPending = Promise.resolve().then(loadWreck).then(factory => {
        if (typeof factory !== 'function') throw Error('Sea wreck did not return a factory.');
        wreck = factory; return true;
      }).catch(error => {wreckFailed = true; return failure('sea-wreck', error);}).finally(() => {wreckPending = null;});
      return wreckPending;
    }
    if (source(key) === 'speirling') {
      if (speirling) return Promise.resolve(true);
      if (fanPending) return fanPending;
      if (fanFailed && !retry) return Promise.resolve(false);
      fanFailed = false;
      fanPending = Promise.resolve().then(loadSpeirling).then(factory => {
        if (typeof factory !== 'function') throw new TypeError('Speirling asset did not return a model factory.');
        speirling = factory; return true;
      }).catch(error => { fanFailed = true; return failure('speirling', error); }).finally(() => { fanPending = null; });
      return fanPending;
    }
    if (source(key) !== 'licensed') return Promise.resolve(status(key) === 'ready');
    if (hero) return Promise.resolve(true);
    if (pending) return pending;
    if (failed && !retry) return Promise.resolve(false);
    failed = false;
    pending = Promise.resolve().then(loadHero).then(factory => {
      if (typeof factory !== 'function') throw new TypeError('Vehicle asset did not return a model factory.');
      hero = factory; return true;
    }).catch(error => { failed = true; return failure('licensed', error); }).finally(() => { pending = null; });
    return pending;
  }
  function create(key, options = {}) {
    if (status(key, options) !== 'ready') return null;
    const appearance = { color: CARS[key]?.color, accent: CARS[key]?.accent, ...options, key };
    if (usesWastelandModel(key)) {
      const vehicle = wasteland.get(key).factory(appearance);
      vehicle.userData.vehicleKey = key;
      vehicle.userData.vehicleSource = 'wasteland';
      return vehicle;
    }
    const vehicle = source(key) === 'skyline' ? skyline(appearance) : isWreck(key, options) ? wreck(appearance) : source(key) === 'speirling' ? speirling(appearance) : source(key) === 'classic' ? createClassicVehicle(appearance) : source(key) === 'unlock' ? createUnlockedVehicle(appearance) : source(key) === 'ultimate' ? createKoenigseggVehicle(appearance) : source(key) === 'earned' ? earnedFactories[key](appearance) : hero({ ...appearance, kind: licensedKinds[key] });
    vehicle.userData.vehicleKey = key;
    vehicle.userData.vehicleSource = source(key);
    return vehicle;
  }
  // The reason the model's last load failed, while it is failed. A model switched off or unknown has no file to fail.
  function error(key, options) {
    if (status(key, options) !== 'error') return null;
    if (usesWastelandModel(key) ? !modelEnabled(key) : !source(key)) return 'its model is switched off or unknown';
    const cause = errors.get(slot(key, options));
    return cause ? String(cause.message || cause) : 'its model did not load';
  }
  return { source, status, load, create, error };
}
