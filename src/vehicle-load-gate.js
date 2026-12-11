import {CARS} from './config.js';
import {createVehicle} from './vehicles.js';

// VEHICLE-LOAD-NO-HANG: a vehicle model that will not load must never freeze the game. The renderer asks this gate
// before it draws a vehicle, every frame.
//
// A model whose load failed is tried once more on its own. If that try fails too, a vehicle that may stand in (any
// vehicle but the player's own car: a rival, another racer, a job's car) is drawn as the game's plain sedan, the body
// the road's traffic uses, in its own colours, and the failure is written to the console once. The game then goes on
// without it. The player's own car does not stand in: after its one retry it keeps the "The car couldn't load" message
// and RETRY CAR button (src/screen-readiness.js), which tell the player what happened and give a way on.
//
// A hand retry (RETRY CAR) starts that model over: it is tried again, and it stands in again only if that try fails.
export function createVehicleLoadGate({assets, warn = (...line) => console.warn(...line)} = {}) {
  const retried = new Set(), standIns = new Map();
  const id = (key, finish) => finish ? `${key}:${finish}` : key;
  const named = key => CARS[key]?.name ?? key;
  // The model's status after this frame's work: 'idle', 'loading', 'ready', 'error' or 'stand-in'.
  function prepare(key, {finish, retry = false, standIn = false} = {}) {
    const name = id(key, finish);
    if (retry) {retried.add(name);standIns.delete(name);}
    let status = assets.status(key, {finish});
    if (status === 'error' && !retried.has(name)) {retried.add(name);retry = true;}
    if (status === 'idle' || status === 'error' && retry) {assets.load(key, {retry, finish});status = assets.status(key, {finish});}
    if (status !== 'error' || !standIn) return status;
    if (!standIns.has(name)) {
      const reason = assets.error?.(key, {finish}) ?? 'its model did not load';
      standIns.set(name, reason);
      warn(`The ${named(key)} model could not be loaded after a second try (${reason}), so it is drawn as a plain stand-in body and the game goes on.`);
    }
    return 'stand-in';
  }
  // The body for a vehicle: its own model when it is ready, otherwise the plain stand-in. It keeps the vehicle's key, so
  // its sockets, kits and paint are looked up for the car it stands in for.
  function body(key, appearance = {}) {
    const vehicle = assets.create(key, appearance);
    if (vehicle) return vehicle;
    const color = appearance.color ?? CARS[key]?.color, accent = appearance.accent ?? CARS[key]?.accent;
    const standIn = createVehicle({...(color != null ? {color} : {}), ...(accent != null ? {accent} : {})});
    standIn.name = `Stand-in for ${key}`;
    standIn.userData.vehicleKey = key;
    standIn.userData.vehicleSource = 'stand-in';
    return standIn;
  }
  return {prepare, body, standIns: () => [...standIns.keys()]};
}
