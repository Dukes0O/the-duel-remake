import * as THREE from 'three';
import { featureFlags } from './feature-flags.js';

// Model-local metres. Every car uses its authored size, then a small adjustment
// for its nose, roof and body center. +Z is forward on every vehicle model.
const ADJUSTMENTS = Object.freeze({
  rattler: Object.freeze({frontY: .48, roofLift: .10, roofZ: -.24, shieldLift: .1}),
  longhaul: Object.freeze({frontY: .95, roofLift: .10, roofZ: 1.4, shieldLift: .2}),
  scarab: Object.freeze({frontY: .5, roofY: 1.65, roofLift: .08, roofZ: .64, shieldLift: .1}),
  bully: Object.freeze({frontY: .58, roofLift: .10, roofZ: -.55, shieldLift: .20}),
  falcone_f42: Object.freeze({ frontY: 0.48, roofLift: 0.10, roofZ: -0.24, shieldLift: 0 }),
  stuttgart_959s: Object.freeze({ frontY: 0.50, roofLift: 0.09, roofZ: -0.36, shieldLift: 0 }),
  falcone_heritage: Object.freeze({ frontY: 0.49, roofLift: 0.10, roofZ: -0.22, shieldLift: 0 }),
  aurora_gt: Object.freeze({ frontY: 0.50, roofLift: 0.12, roofZ: -0.22, shieldLift: 0 }),
  dusthawk_rally: Object.freeze({ frontY: 0.67, roofLift: 0.08, roofZ: -0.38, shieldLift: 0.10 }),
  banshee_muscle: Object.freeze({ frontY: 0.51, roofLift: 0.09, roofZ: -0.52, shieldLift: 0 }),
  viper_proto: Object.freeze({ frontY: 0.39, roofLift: 0.09, roofZ: -0.26, shieldLift: 0 }),
  titan_monster: Object.freeze({ frontY: 1.81, roofLift: 0.14, roofZ: -0.25, shieldLift: 0.22 }),
  koenigsegg_jesko: Object.freeze({ frontY: 0.34, roofLift: 0.10, roofZ: -0.20, shieldLift: 0 }),
  ferrari_enzo: Object.freeze({ frontY: 0.36, roofLift: 0.10, roofZ: -0.18, shieldLift: 0 }),
  mclaren_f1: Object.freeze({ frontY: 0.36, roofLift: 0.10, roofZ: -0.18, shieldLift: 0 }),
  bugatti_bolide: Object.freeze({ frontY: 0.32, roofLift: 0.08, roofZ: -0.10, shieldLift: 0 }),
  falcone_sirena: Object.freeze({ frontY: 0.34, roofLift: 0.08, roofZ: -0.22, shieldLift: 0 }),
  ...(featureFlags.enabled('deep-vasca') ? {falcone_vasca: Object.freeze({frontY: .55, roofLift: .15, roofZ: -.2, shieldLift: 0})} : {}),
  mcmurtry_speirling: Object.freeze({ frontY: 0.32, roofLift: 0.08, roofZ: -0.10, shieldLift: 0 }),
  // The Kogane prize car exists only with its switch on (as in config.js); without sockets its first appearance in a race or garage threw.
  ...(featureFlags.enabled('nissan-skyline') ? { nissan_skyline_gtr_r34: Object.freeze({ frontY: 0.46, roofLift: 0.08, roofZ: -0.22, shieldLift: 0 }) } : {}),
  // The Ash Men's world vehicles (src/wasteland-vehicles.js WORLD_VEHICLES). Without these the Wash never started with
  // `ash-vehicles` on (ASH-VEHICLES-FIXES). The buggy's front frame runs .37 to .88 m up and its cage tops out at
  // 1.54 m; the bike's roof stands behind the seat; the hauler's cab is open, so its roof is the cab's back frame.
  'ash-raider-buggy': Object.freeze({ frontY: .55, roofLift: .08, roofZ: .1, shieldLift: .1 }),
  'ash-scout-bike': Object.freeze({ frontY: .6, roofY: 1.0, roofLift: .1, roofZ: -.7, shieldLift: .1 }),
  'ash-ember-hauler': Object.freeze({ frontY: .8, roofY: 1.85, roofLift: .1, roofZ: 1.0, shieldLift: .2 }),
});

export const VEHICLE_SOCKET_KEYS = Object.freeze(Object.keys(ADJUSTMENTS));

export function vehicleSocketLayout(key, size) {
  const adjustment = ADJUSTMENTS[key];
  if (!adjustment) throw new Error(`Unknown vehicle socket layout: ${key}`);
  if (!size || ![size.width, size.length, size.height].every(value => Number.isFinite(value) && value > 0)) {
    throw new Error(`Vehicle ${key} needs positive model dimensions`);
  }

  const halfWidth = size.width / 2;
  const halfLength = size.length / 2;
  const shoulderY = size.height * 0.55;
  return Object.freeze({
    front: Object.freeze([0, adjustment.frontY, halfLength + 0.04]),
    rear: Object.freeze([0, adjustment.frontY, -halfLength - 0.04]),
    roof: Object.freeze([0, adjustment.roofY ?? size.height + adjustment.roofLift, adjustment.roofZ]),
    hood: Object.freeze([0, Math.max(adjustment.frontY + 0.14, size.height * 0.57), halfLength * 0.43]),
    left: Object.freeze([halfWidth + 0.04, shoulderY, 0]),
    right: Object.freeze([-halfWidth - 0.04, shoulderY, 0]),
    door: Object.freeze([halfWidth + 0.03, shoulderY, -halfLength * 0.08]),
    shield: Object.freeze([0, size.height * 0.54 + adjustment.shieldLift, 0]),
  });
}

export function ensureVehicleSockets(vehicle) {
  if (vehicle.userData.vehicleSockets) return vehicle.userData.vehicleSockets;
  const layout = vehicleSocketLayout(vehicle.userData.vehicleKey, vehicle.userData.size);
  const sockets = Object.fromEntries(Object.entries(layout).map(([name, position]) => {
    const socket = new THREE.Group();
    socket.name = `vehicle-socket-${name}`;
    socket.position.fromArray(position);
    vehicle.add(socket);
    return [name, socket];
  }));
  vehicle.userData.vehicleSockets = sockets;
  return sockets;
}
