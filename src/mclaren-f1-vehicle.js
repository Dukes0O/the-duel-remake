import * as THREE from 'three';
import { originalVehicleParts } from './unlock-vehicles.js';
import { prepareVehicleDamage } from './vehicles.js';
import { loftSkin, region, roadWheel, inside, edgeDistance, SIDE_START } from './car-body.js';

// Original geometry from the McLaren F1 road car's public photographs, viewed only. No maker mesh, texture, badge or
// logo. Metres; +Z forward, +Y up, +X the car's left.
//
// CAR-RECIPE (docs/ART_LINE.md, "A car, whole, before any detail"): rebuilt whole on 8 December 2026 from the real
// car's published sizes and the side photograph read with the wheelbase as its scale (docs/board/looks/car-recipe/).
// Length 4.28 (the real car is 4.287; the race footprint is 4.28), width 1.82, height 1.14, wheelbase 2.718, front
// overhang .99 and rear .572, tracks 1.568 and 1.472, tyres 235/45 R17 in front and 315/45 R17 behind.
export const MCLAREN_F1_VEHICLE_DIMENSIONS = Object.freeze({
  mclaren_f1: Object.freeze({ width: 1.82, length: 4.28, height: 1.14, wheelRadius: .3575 }),
});
const { materials, batch, panel, cylinder, cockpit, exhaust } = originalVehicleParts;
const FRONT = Object.freeze({ z: 1.15, track: .784, tyre: [.235, .45, 17] });
const REAR = Object.freeze({ z: -1.568, track: .736, tyre: [.315, .45, 17] });
const AXLES = Object.freeze([FRONT.z, REAR.z]);
const TAIL = -2.14;
// The flat tail panel stands 2.5 cm inside the car's length; its lamps, grille and tips fill the rest.
const TAIL_SKIN = TAIL + .025;

// Stations [z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC], tail to nose. The top line, the underside, the window line
// and the roof follow the traced side photograph; the widths follow the front and rear photographs. The widest point
// runs at .60 to .74 m from nose to tail: the flat flank and its waist crease.
const STATIONS = [
  [TAIL_SKIN, .30, .76, .34, .82, .52, .80, .70, .66, .80, .82],
  [-2.075, .28, .82, .31, .87, .57, .85, .75, .69, .845, .87],
  [-1.98, .25, .845, .28, .89, .63, .855, .80, .69, .89, .92],
  [-1.80, .22, .86, .27, .90, .70, .865, .85, .71, .925, .96],
  [-1.568, .17, .87, .23, .91, .74, .87, .875, .72, .945, .99],
  [-1.30, .145, .87, .21, .905, .70, .86, .88, .70, .955, 1.01],
  [-1.00, .135, .865, .20, .895, .65, .82, .89, .64, .985, 1.04],
  [-.75, .133, .86, .20, .89, .62, .79, .86, .58, 1.02, 1.07],
  [-.40, .133, .86, .20, .885, .60, .78, .82, .535, 1.06, 1.10],
  [-.05, .133, .86, .20, .885, .60, .775, .78, .52, 1.07, 1.11],
  [.30, .133, .86, .20, .885, .60, .775, .75, .54, 1.04, 1.10],
  [.70, .133, .865, .20, .89, .62, .78, .73, .63, .93, 1.00],
  [.95, .14, .87, .22, .895, .66, .80, .76, .69, .855, .94],
  [FRONT.z, .15, .87, .25, .90, .72, .82, .79, .70, .83, .88],
  [1.35, .14, .85, .24, .88, .70, .80, .765, .66, .785, .82],
  [1.55, .12, .80, .22, .84, .65, .76, .70, .60, .715, .73],
  [1.75, .11, .76, .19, .80, .52, .72, .60, .55, .625, .63],
  [1.92, .12, .70, .17, .76, .40, .70, .50, .52, .515, .52],
  [2.04, .13, .60, .17, .66, .34, .60, .43, .44, .455, .46],
  [2.10, .15, .48, .18, .54, .31, .48, .385, .34, .41, .415],
  [2.13, .19, .34, .21, .40, .30, .34, .355, .24, .37, .375],
  [2.14, .24, .20, .25, .25, .30, .20, .33, .14, .34, .34],
];
// Columns of the half section: the side runs from the sill corner (c0) by five samples a span to the top centre (c6).
const C = k => SIDE_START + k * 5;
const SIDES = [1, -1];
const zy = p => [p[2], p[1]], zx = p => [p[2], p[0]], xy = p => [p[0], p[1]];
const across = (polygon, s) => polygon.map(([u, v]) => [u, v * s]);
const sweep = (cx, cy, rx, ry, count = 20, power = 2) => Array.from({ length: count }, (_, i) => {
  const a = i / count * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
  return [cx + rx * Math.sign(c) * Math.abs(c) ** (2 / power), cy + ry * Math.sign(s) * Math.abs(s) ** (2 / power)];
});
const onSide = s => f => !f.cap && f.column >= SIDE_START && f.x * s > .3 && f.normal.x * s > .2;
const onTop = f => !f.cap && f.column >= C(3) && f.normal.y > .2;
const onNose = f => !f.cap && f.column >= SIDE_START && f.z > 1.6 && f.normal.z > .25;
const onWingFront = s => f => !f.cap && f.column >= C(1) && f.x * s > 0 && f.z > 1.55 && f.normal.z > .05 && f.normal.y > -.2;
const onTail = f => f.cap < 0;
// The side glass, read off the side photograph as [z, y]: the small quarter window behind its pillar, then the door's.
const QUARTER_GLASS = [[-.93, .894], [-.763, .991], [-.485, 1.042], [-.485, .797]];
const DOOR_GLASS = [[-.455, 1.045], [0, 1.066], [.416, 1.008], [.763, .894], [.694, .712], [.208, .738], [-.45, .80]];
// The windscreen and the engine cover's glass in plan, as [z, x].
const SCREEN = [[1.31, 0], [1.29, .48], [1.25, .69], [.36, .53], [.31, .30], [.30, 0], [.31, -.30], [.36, -.53], [1.25, -.69], [1.29, -.48]];
const REAR_GLASS = [[-.46, .38], [-.60, .40], [-1.22, .30], [-1.26, 0], [-1.22, -.30], [-.60, -.40], [-.46, -.38]];
// The headlamp pods sunk into the fronts of the wings, seen from ahead as [x, y] on the car's left: rounded
// teardrops, their round ends outboard; the two lamps in each, as [x, y].
const LAMP_POD = [[.30, .46], [.46, .44], [.60, .45], [.71, .49], [.755, .555], [.72, .625], [.60, .635], [.44, .575]];
const HEADLAMPS = [[.50, .52], [.64, .55]];
// The bonnet's raised lid between the pods, in plan as [z, x], with the vent slot at its foot.
const LID = [[1.37, .27], [1.37, -.27], [1.84, -.22], [1.93, -.12], [1.95, 0], [1.93, .12], [1.84, .22]];
// The rounded oval mouth low in the nose, a round lamp in each end, as [x, y].
const MOUTH = sweep(0, .235, .47, .076, 32, 2.8);
const MOUTH_LAMPS = [.405, .235, .042];
// The long scoop along the door, as [z, y]: it starts thin low behind the front wheel, deepens and widens back to the
// dark inlet ahead of the rear wheel, which two blades cross.
const INTAKE = [[.45, .22], [.45, .26], [-.55, .56], [-1.15, .63], [-1.16, .22]];
const INLET = [[-.78, .31], [-.78, .50], [-1.15, .61], [-1.16, .24]];
const BLADES = [[[-.79, .395], [-.79, .41], [-1.155, .44], [-1.155, .425]]];
const REGIONS = [
  ...SIDES.flatMap(s => [
    region({ name: 'glass', outline: QUARTER_GLASS, project: zy, applies: onSide(s), frame: .016 }),
    region({ name: 'glass', outline: DOOR_GLASS, project: zy, applies: onSide(s), frame: .016 }),
    ...BLADES.map(blade => region({ name: 'paint', outline: blade, project: zy, applies: onSide(s) })),
    region({ name: 'grille', outline: INLET, project: zy, applies: onSide(s) }),
    // The scoop's crisp edge, drawn as the shadow line along its rim.
    region({ name: 'paint', outline: INTAKE, project: zy, applies: onSide(s), frame: .006, frameName: 'shade' }),
  ]),
  region({ name: 'glass', outline: SCREEN, project: zx, applies: onTop, frame: .035 }),
  region({ name: 'glass', outline: REAR_GLASS, project: zx, applies: onTop, frame: .028 }),
  // The louvred vent behind the engine cover's glass, and two slots each side of it.
  ...Array.from({ length: 7 }, (_, i) => region({ name: 'trim', project: zx, applies: onTop,
    outline: [[-1.335 - i * .037, -.33], [-1.335 - i * .037, .33], [-1.353 - i * .037, .33], [-1.353 - i * .037, -.33]] })),
  region({ name: 'grille', outline: [[-1.32, -.345], [-1.32, .345], [-1.60, .345], [-1.60, -.345]], project: zx, applies: onTop }),
  ...SIDES.flatMap(s => [[.42, .46, .49, .45], [.51, .55, .58, .54]].map(([a, b, c, d]) => region({ name: 'trim', project: zx, applies: onTop,
    outline: across([[-1.16, a], [-1.16, b], [-1.50, c], [-1.50, d]], s) }))),
  ...SIDES.map(s => region({ name: 'pod', outline: LAMP_POD.map(([x, y]) => [x * s, y]), project: xy, applies: onWingFront(s), frame: .012 })),
  region({ name: 'grille', outline: [[1.39, -.19], [1.39, .19], [1.44, .19], [1.44, -.19]], project: zx, applies: onTop }),
  region({ name: 'paint', outline: LID, project: zx, applies: onTop, frame: .005 }),
  region({ name: 'grille', outline: MOUTH, project: xy, applies: f => f.cap > 0 || (onNose(f) && f.z > 1.85) }),
  ...SIDES.flatMap(s => [
    region({ name: 'indicator', outline: across([[.50, .425], [.72, .425], [.72, .455], [.50, .455]].map(([x, y]) => [y, x]), s).map(([y, x]) => [x, y]),
      project: xy, applies: f => onNose(f) && f.x * s > 0 }),
  ]),
  // The flat tail: the black mesh band right across it, the lamps set in it, and the slotted valance under them.
  region({ name: 'grille', outline: [[-.745, .505], [.745, .505], [.745, .725], [-.745, .725]], project: xy, applies: onTail, frame: .012 }),
  ...SIDES.flatMap(s => [.455, .41, .365].map(y => region({ name: 'trim', project: xy, applies: onTail,
    outline: across([[y, .35], [y, .64], [y + .026, .64], [y + .026, .35]], s).map(([v, u]) => [u, v]) }))),
  ...[.455, .41].map(y => region({ name: 'trim', project: xy, applies: onTail, outline: [[-.26, y], [.26, y], [.26, y + .026], [-.26, y + .026]] })),
];

export function createMclarenF1Vehicle({ key = 'mclaren_f1', color = 0xb8bdc2, accent = 0x202329 } = {}) {
  if (!Object.hasOwn(MCLAREN_F1_VEHICLE_DIMENSIONS, key)) return null;
  const vehicle = new THREE.Group(); vehicle.name = key;
  const m = materials(color, accent), data = vehicle.userData, b = batch(vehicle);
  m.paint.name = 'F1 silver body'; m.paint.metalness = .72; m.paint.roughness = .3;
  m.accent.name = 'F1 charcoal trim'; m.glass.color.setHex(0x111a1f); m.glass.opacity = .86;
  m.glass.roughness = .08; m.glass.metalness = .15;
  m.headlight.color.setHex(0xc6d0cd); m.headlight.emissive.setHex(0x7c928e); m.headlight.emissiveIntensity = .3;
  m.carbon.color.setHex(0x101315); m.seat.color.setHex(0x3b3d40);
  m.disc = new THREE.MeshStandardMaterial({ name: 'Brake disc', color: 0x5d6266, metalness: .75, roughness: .42 });
  const lining = new THREE.MeshStandardMaterial({ name: 'Cabin lining', color: 0x2a2c2f, roughness: .9 });
  const pod = new THREE.MeshPhysicalMaterial({ name: 'Lamp pod glass', color: 0x46525a, metalness: .55, roughness: .12, clearcoat: 1 });
  const grille = new THREE.MeshStandardMaterial({ name: 'Grille mesh', color: 0x08090a, roughness: .92, metalness: 0 });
  Object.assign(data, {
    paint: m.paint, originalColor: m.paint.color.clone(), wheels: [], wheelPivots: [],
    brakeLights: [], boostFlames: [], damageMeshes: [], size: { ...MCLAREN_F1_VEHICLE_DIMENSIONS[key] },
    ultimateKey: key,
    // The shared projector's side-window centre (canonical y 1.275, z -.06) lands mid-pane at .92 m; the screens'
    // centres at z .75 and -.70.
    damageSpace: { scale: [.9, .72, .93], offset: [0, 0, 0], frontGlassZ: .80, rearGlassZ: -.75 },
  });

  const wheels = [{ z: FRONT.z, arch: .385, archY: .3215 }, { z: REAR.z, arch: .41, archY: .3575 }];
  const { groups } = loftSkin({
    stations: STATIONS, wheels, wellInner: .52, step: .025, regions: REGIONS,
    classify: face => skinMaterial(face),
    press: (p, n, column) => pressIn(p, column),
  });
  const indicator = new THREE.MeshStandardMaterial({ name: 'Indicator lenses', color: 0xd9822b, emissive: 0x6b3008, roughness: .25 });
  const named = { paint: m.paint, glass: m.glass, trim: m.carbon, under: m.carbon, liner: m.carbon, shade: m.accent, pod, grille, indicator };
  for (const [name, geometry] of groups) { b.add(geometry, named[name]); geometry.dispose(); }
  // The cabin's lining below the beltline, its two bulkheads and the headliner under the solid roof, so no view
  // through the glass runs out of the car.
  const cabin = STATIONS.filter(s => s[0] >= -1.0 && s[0] <= 1.36).map(([z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC]) =>
    [z, base + .03, wS - .04, yS + .01, wM - .045, yM, wB - .045, yB - .01, wT - .04, yT - .03, yC - .035]);
  const inner = loftSkin({ stations: cabin, wellInner: .5, step: .07, inward: true,
    classify: face => face.cap ? (face.y < .78 ? 'lining' : null) : face.column < C(3) || (face.z > -.44 && face.z < .28) ? 'lining' : null });
  for (const [, geometry] of inner.groups) { b.add(geometry, lining); geometry.dispose(); }

  // The defining F1 layout: one driver ahead of two rear passenger seats.
  cockpit(vehicle, b, m, [0, -.055, .08], .80, false);
  for (const side of [-1, 1]) {
    const x = side * .405;
    b.box(m.seat, [.34, .085, .38], [x, .385, -.38], [0, 0, 0], .045);
    b.box(m.seat, [.35, .43, .105], [x, .57, -.60], [-.15, 0, 0], .04);
    b.box(m.carbon, [.22, .11, .09], [x, .81, -.64], [0, 0, 0], .025);
    b.box(m.accent, [.025, .32, .01], [x - side * .07, .59, -.535], [-.15, 0, side * -.07], .002);
    // A slim mirror on a stalk from the door, at the foot of the windscreen.
    b.tube(m.carbon, [[side * .80, .80, .82], [side * .86, .83, .80], [side * .90, .845, .78]], .011, 8);
    b.box(m.paint, [.075, .065, .12], [side * .915, .85, .77], [0, side * -.14, 0], .028);
    b.box(m.alloy, [.006, .05, .095], [side * .953, .85, .768], [0, side * -.14, 0], .004);
  }
  tail(b, m, indicator);
  // The four tips sit low in the middle of the rear valance; the outer two carry the boost flames.
  const tip = TAIL + .125;
  exhaust(vehicle, b, m, [[-.17, .235, tip], [.17, .235, tip]], .038);
  for (const x of [-.08, .08]) {
    cylinder(b, m.alloy, .038, .18, [x, .235, tip], [Math.PI / 2, 0, 0]);
    cylinder(b, m.exhaust, .03, .015, [x, .235, tip - .096], [Math.PI / 2, 0, 0]);
  }
  roofScoop(b, m);
  for (const [axle, front] of [[FRONT, true], [REAR, false]]) for (const side of [1, -1]) {
    const { spin, caliper, radius } = roadWheel(m, { tyre: axle.tyre, side, spokes: 10 });
    const pivot = new THREE.Group();
    pivot.name = `${front ? 'Front' : 'Rear'} wheel ${side > 0 ? 'left' : 'right'}`;
    pivot.position.set(side * axle.track, radius, axle.z);
    pivot.userData = { front, restPosition: pivot.position.clone(), radius };
    pivot.add(spin, caliper); vehicle.add(pivot);
    data.wheels.push(spin); data.wheelPivots.push(pivot);
  }
  b.finish(data);
  fittedDetails(vehicle, m, pod);
  prepareVehicleDamage(vehicle);
  vehicle.updateMatrixWorld(true);
  return vehicle;
}

// Which material a face of the skin wears before the regions cut it: paint, with the underside and the wheel wells dark.
function skinMaterial({ y, column, maxColumn, cap }) {
  if (cap) return 'paint';
  if (column < SIDE_START) return maxColumn <= SIDE_START && y > .2 ? 'liner' : 'under';
  return 'paint';
}

// How far a point is pressed in: the scoop deepens toward its inlet and the lamp pods sit back.
function pressIn(p, column) {
  if (column < SIDE_START) return 0;
  const ax = Math.abs(p.x);
  if (ax > .6 && inside(p.z, p.y, INTAKE)) {
    const reach = THREE.MathUtils.clamp((.45 - p.z) / 1.4, 0, 1), edge = THREE.MathUtils.clamp(edgeDistance(p.z, p.y, INTAKE) / .04, 0, 1);
    return .085 * reach * edge;
  }
  if (p.z > 1.6 && inside(ax, p.y, LAMP_POD)) return .012 * THREE.MathUtils.clamp(edgeDistance(ax, p.y, LAMP_POD) / .03, 0, 1);
  return 0;
}

// The tail is flat; its grille band and slots are regions of the skin. Here: the four round lamps (red brake lamps
// inside, amber outside), the plate on the band, the deck's shelf over it and the black diffuser with the tips in it.
function tail(b, m, indicator) {
  const z = TAIL_SKIN;
  b.box(m.plate, [.40, .10, .008], [0, .60, z - .006], [0, 0, 0], .004);
  for (const side of [-1, 1]) for (const [x, lens] of [[.475, m.brake], [.65, indicator]]) {
    cylinder(b, m.carbon, .088, .012, [side * x, .615, z - .004], [Math.PI / 2, 0, 0], 28);
    cylinder(b, lens, .078, .01, [side * x, .615, z - .012], [Math.PI / 2, 0, 0], 28);
    const ring = new THREE.TorusGeometry(.08, .005, 6, 28); b.add(ring, m.alloy, [side * x, .615, z - .015]); ring.dispose();
  }
  // The engine deck ends in a shelf over the band.
  b.box(m.paint, [1.50, .06, .05], [0, .76, z], [0, 0, 0], .02);
  b.box(m.carbon, [1.0, .16, .22], [0, .225, z + .15], [0, 0, 0], .015);
}

// The snorkel on the roof's centre, its mouth open to the front.
function roofScoop(b, m) {
  const shape = [];
  for (const [z, half, top] of [[.16, .11, 1.135], [.07, .12, 1.141], [-.25, .12, 1.141], [-.46, .06, 1.112]]) shape.push([z, half, top]);
  for (let i = 0; i < shape.length - 1; i++) {
    const [z0, h0, t0] = shape[i], [z1, h1, t1] = shape[i + 1];
    panel(b, m.paint, [[-h0, t0, z0], [h0, t0, z0], [h1, t1, z1], [-h1, t1, z1]]);
    for (const s of [-1, 1]) panel(b, m.paint, s > 0
      ? [[h0, t0, z0], [h0 + .01, 1.07, z0], [h1 + .01, 1.07, z1], [h1, t1, z1]]
      : [[-h1, t1, z1], [-h1 - .01, 1.07, z1], [-h0 - .01, 1.07, z0], [-h0, t0, z0]]);
  }
  b.box(m.carbon, [.20, .03, .012], [0, 1.121, .142], [0, 0, 0], .005);
}

// Details fitted to the skin as drawn: the lamps in the pods and the mouth, and the shut lines.
function fittedDetails(vehicle, m, pod) {
  vehicle.updateMatrixWorld(true);
  const skins = vehicle.userData.damageMeshes.filter(({ mesh }) => mesh.material === m.paint || /pod|Grille/.test(mesh.material.name)).map(({ mesh }) => mesh);
  const b = batch(vehicle), ray = new THREE.Raycaster();
  const surfaceY = (x, z) => { ray.set(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)); return ray.intersectObjects(skins, false)[0]?.point.y; };
  for (const side of [-1, 1]) {
    // Two round lamps in each pod and one in each end of the mouth, each square to the skin it sits in.
    for (const [x, y, size, lens] of [...HEADLAMPS.map(([x, y]) => [x, y, .031, m.headlight]), [...MOUTH_LAMPS, pod]]) {
      ray.set(new THREE.Vector3(side * x, y, 3), new THREE.Vector3(0, 0, -1));
      const hit = ray.intersectObjects(skins, false)[0];
      if (!hit) continue;
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal)).toArray().slice(0, 3);
      cylinder(b, m.darkAlloy, size * 1.22, .014, hit.point.clone().addScaledVector(normal, .002).toArray(), rotation, 24);
      cylinder(b, lens, size, .01, hit.point.clone().addScaledVector(normal, .008).toArray(), rotation, 24);
    }
    // Shut lines on the curved side: the door's front edge behind the front wheel and its long diagonal rear edge.
    for (const points of [
      [[.78, .72], [.62, .74], [.42, .76], [.22, .75]],
      [[.71, -.57], [.45, -.28], [.22, -.02]],
    ]) {
      const seam = [];
      for (let segment = 0; segment < points.length - 1; segment++) for (let j = 0; j <= 6; j++) {
        const t = j / 6, y = THREE.MathUtils.lerp(points[segment][0], points[segment + 1][0], t), z = THREE.MathUtils.lerp(points[segment][1], points[segment + 1][1], t);
        ray.set(new THREE.Vector3(side * 3, y, z), new THREE.Vector3(-side, 0, 0));
        const hit = ray.intersectObjects(skins, false)[0];
        if (hit && Math.abs(hit.point.x) > .7) seam.push([hit.point.x + side * .003, y, z]);
      }
      if (seam.length > 1) b.tube(m.carbon, seam, .0035, seam.length * 2);
    }
  }
  b.finish(vehicle.userData);
}
