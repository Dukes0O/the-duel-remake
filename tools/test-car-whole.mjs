// CAR-RECIPE measuring check (docs/ART_LINE.md, "A car, whole, before any detail"): each car that follows a real one,
// measured as drawn against that car's published sizes. Length and height from the drawn model; the body's width below
// 62% of its height, so mirrors do not count; wheelbase and both tracks from the wheel pivots; each wheel's diameter
// from its tyre. Headless and private: the shared model fixtures, no player storage, browser or rendering context.
//
// A car passes when every size is inside its tolerance. A car not yet rebuilt is listed in WAITING with the card that
// will rebuild it; it must still fail somewhere, so the list only shrinks: when a car passes, take it off the list.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { models } from './audit-vehicle-grounding.mjs';

// The makers' published sizes, metres; tracks and tyres from the same specifications. Tyre diameter = rim + 2 x section
// x aspect. Length, width, height and wheelbase for the F1, Enzo and Bolide are those in tools/art/earned-outlines.py;
// the Skyline's are in docs/cars/nissan-skyline-gtr-r34.md. The two starters follow real cars in spirit, so they are
// held to those cars: the Falcone F42 to the Ferrari F40, the Stuttgart 959-S to the Porsche 959.
const tyre = (section, aspect, rim) => rim * .0254 + 2 * section * aspect;
const REAL = {
  mclaren_f1: { car: 'McLaren F1', length: 4.287, width: 1.820, height: 1.140, wheelbase: 2.718,
    tracks: [1.568, 1.472], diameters: [tyre(.235, .45, 17), tyre(.315, .45, 17)] },
  falcone_f42: { car: 'Ferrari F40', length: 4.358, width: 1.970, height: 1.124, wheelbase: 2.450,
    tracks: [1.594, 1.606], diameters: [tyre(.245, .40, 17), tyre(.335, .35, 17)] },
  stuttgart_959s: { car: 'Porsche 959', length: 4.260, width: 1.840, height: 1.280, wheelbase: 2.300,
    tracks: [1.504, 1.550], diameters: [tyre(.235, .45, 17), tyre(.255, .40, 17)] },
  ferrari_enzo: { car: 'Ferrari Enzo', length: 4.702, width: 2.035, height: 1.147, wheelbase: 2.650,
    tracks: [1.660, 1.650], diameters: [tyre(.245, .35, 19), tyre(.345, .35, 19)] },
  bugatti_bolide: { car: 'Bugatti Bolide', length: 4.756, width: 1.990, height: .995, wheelbase: 2.750 },
  // Kyle, 8 December 2026: the Banshee Muscle becomes a 1969 Mustang Boss 429 SportsRoof. Length, width, wheelbase and
  // the 1969 Mustang's tracks as Ford published them; the height Codex's reference set was made to; F60-15 tyres.
  banshee_muscle: { car: '1969 Mustang Boss 429', length: 4.760, width: 1.811, height: 1.290, wheelbase: 2.743,
    tracks: [1.486, 1.486], diameters: [tyre(.245, .60, 15), tyre(.245, .60, 15)] },
  nissan_skyline_gtr_r34: { car: 'Nissan Skyline GT-R R34', length: 4.600, width: 1.785, height: 1.360, wheelbase: 2.665,
    tracks: [1.480, 1.490], diameters: [tyre(.245, .40, 18), tyre(.245, .40, 18)] },
};
const TOLERANCE = { length: .01, width: .015, height: .02, wheelbase: .01, track: .02, diameter: .03 };
// Cars still drawn to an earlier model's sizes, each with the card that rebuilds it (listed worst first on the card).
const WAITING = {
  stuttgart_959s: 'CAR-RECIPE, a later round',
  ferrari_enzo: 'CAR-RECIPE, a later round',
  bugatti_bolide: 'CAR-RECIPE, a later round',
  nissan_skyline_gtr_r34: 'CAR-RECIPE, a later round',
};

const point = new THREE.Vector3();
function measure(vehicle) {
  const data = vehicle.userData, pivots = new Set(data.wheelPivots);
  const onWheel = node => { for (let at = node; at; at = at.parent) if (pivots.has(at)) return true; return false; };
  vehicle.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  vehicle.traverseVisible(node => { if (node.isMesh) bounds.union(new THREE.Box3().setFromObject(node)); });
  const height = bounds.max.y;
  let half = 0;
  vehicle.traverseVisible(node => {
    if (!node.isMesh || onWheel(node)) return;
    const positions = node.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld);
      if (point.y < height * .62) half = Math.max(half, Math.abs(point.x));
    }
  });
  const axle = front => data.wheelPivots.filter(pivot => !!pivot.userData.front === front);
  const mean = (pivots, value) => pivots.reduce((sum, pivot) => sum + value(pivot), 0) / pivots.length;
  const [front, rear] = [axle(true), axle(false)];
  return {
    length: bounds.max.z - bounds.min.z, width: 2 * half, height,
    wheelbase: mean(front, pivot => pivot.position.z) - mean(rear, pivot => pivot.position.z),
    tracks: [front, rear].map(pivots => 2 * mean(pivots, pivot => Math.abs(pivot.position.x))),
    diameters: [front, rear].map(pivots => 2 * mean(pivots, pivot => pivot.userData.radius)),
  };
}

function misses(drawn, real) {
  const out = [];
  const check = (name, value, target, tolerance) => {
    const error = value / target - 1;
    if (!(Math.abs(error) <= tolerance)) out.push(`${name} ${value.toFixed(3)} m against ${target.toFixed(3)} (${(error * 100).toFixed(1)}%)`);
  };
  for (const name of ['length', 'width', 'height', 'wheelbase']) check(name, drawn[name], real[name], TOLERANCE[name]);
  real.tracks?.forEach((target, i) => check(i ? 'rear track' : 'front track', drawn.tracks[i], target, TOLERANCE.track));
  real.diameters?.forEach((target, i) => check(i ? 'rear wheel' : 'front wheel', drawn.diameters[i], target, TOLERANCE.diameter));
  return out;
}

let checks = 0;
for (const key of Object.keys(WAITING)) assert.ok(Object.hasOwn(REAL, key), `${key} waits for a rebuild but has no published sizes`);
for (const [key, real] of Object.entries(REAL)) {
  const model = models.find(row => row.key === key);
  assert.ok(model, `${key} is a car in the game`);
  const drawn = measure(model.vehicle), faults = misses(drawn, real);
  if (Object.hasOwn(WAITING, key)) {
    assert.ok(faults.length > 0, `${key} now matches the ${real.car}: take it off WAITING (${WAITING[key]})`);
    console.log(`waiting  ${key} (${WAITING[key]}): ${faults.join('; ')}`);
  } else {
    assert.deepEqual(faults, [], `${key} drawn whole to the ${real.car}'s published sizes`);
    console.log(`whole    ${key}: length ${drawn.length.toFixed(3)}, width ${drawn.width.toFixed(3)}, height ${drawn.height.toFixed(3)}, wheelbase ${drawn.wheelbase.toFixed(3)}, tracks ${drawn.tracks.map(v => v.toFixed(3)).join('/')}, wheels ${drawn.diameters.map(v => v.toFixed(3)).join('/')}`);
  }
  checks++;
}
console.log(`Car whole: ${checks} cars measured against their real cars; ${Object.keys(REAL).length - Object.keys(WAITING).length} whole, ${Object.keys(WAITING).length} waiting for a rebuild.`);
