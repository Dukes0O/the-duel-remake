import * as THREE from 'three';
import { originalVehicleParts } from './unlock-vehicles.js';
import { prepareVehicleDamage } from './vehicles.js';
import { loftSkin, region, roadWheel, pocket, inside, edgeDistance, archHeight, SIDE_START } from './car-body.js';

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
// The arches stand 3.4 cm over the front tyres and 4.25 cm over the rear ones, as in the side photograph.
const WHEELS = [{ z: FRONT.z, arch: .355, archY: .3215 }, { z: REAR.z, arch: .40, archY: .3575 }];
// The hard lines the skin passes through, read off the photographs: the sill's lower edge all along the car; the
// waist, which runs from the tail along the haunch and the door and fades out over the front wing; and the shoulder
// (the belt), the line under the side windows that runs from the door back over each haunch and round its top into
// the tail (round 4: the haunches read swollen at the chase camera with no shoulder line).
const CREASES = {
  sill: () => 1,
  waist: z => 1 - THREE.MathUtils.smoothstep(z, .45, 1.05),
  belt: z => .8 * (1 - THREE.MathUtils.smoothstep(z, .25, .70)),
};
const TAIL = -2.14;
// The flat tail panel stands 2.5 cm inside the car's length; its lamps, grille and tips fill the rest.
const TAIL_SKIN = TAIL + .025;

// Stations [z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC], tail to nose. The top line, the underside, the window line
// and the roof follow the traced side photograph; the widths follow the front and rear photographs. The widest point
// runs at .60 to .74 m from nose to tail: the flat flank and its waist crease.
// Round 4: the haunches are slimmer over their widest point, their shoulder nearer it, and the tail's corners squarer:
// over the tail the deck's edge stands out near the shoulder, so seen from behind the top corners are tight, not a
// 16 cm chamfer.
const STATIONS = [
  [TAIL_SKIN, .30, .82, .33, .865, .52, .85, .72, .77, .79, .82],
  [-2.075, .28, .845, .31, .885, .57, .87, .76, .78, .835, .87],
  [-1.98, .25, .85, .28, .893, .63, .872, .80, .765, .885, .92],
  [-1.80, .22, .86, .27, .897, .70, .876, .85, .74, .925, .96],
  [-1.568, .17, .87, .23, .90, .74, .878, .875, .725, .945, .99],
  [-1.30, .145, .87, .21, .897, .70, .868, .88, .70, .955, 1.01],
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
const SIDES_OF = outlines => SIDES.flatMap(s => outlines.map(outline => outline.map(([x, y]) => [x * s, y])));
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
// The side glass, read off the side photograph as [z, y]: the small quarter window, the thin dark pillar between it and
// the door's glass, leaning back toward its foot, then the door's glass.
const QUARTER_GLASS = [[-.93, .894], [-.763, .991], [-.475, 1.042], [-.525, .797]];
const SIDE_PILLAR = [[-.475, 1.05], [-.445, 1.05], [-.495, .79], [-.525, .79]];
const DOOR_GLASS = [[-.445, 1.045], [0, 1.066], [.416, 1.008], [.763, .894], [.694, .712], [.208, .738], [-.495, .80]];
// The windscreen and the engine cover's glass in plan, as [z, x].
const SCREEN = [[1.31, 0], [1.29, .48], [1.25, .69], [.36, .53], [.31, .30], [.30, 0], [.31, -.30], [.36, -.53], [1.25, -.69], [1.29, -.48]];
const REAR_GLASS = [[-.46, .38], [-.60, .40], [-1.22, .30], [-1.26, 0], [-1.22, -.30], [-.60, -.40], [-.46, -.38]];
// The headlamp pods sunk into the fronts of the wings, seen from ahead as [x, y] on the car's left: rounded
// teardrops, their round ends outboard and high, pointing in toward the bonnet; the two lamps in each, as [x, y]. The
// side photograph puts the pod's glass at .50 to .65 m high, from 1.62 to 1.85 m ahead of the middle.
// Round 4: 17% wider than round 3, toward the bonnet, as the front photograph shows them.
const POD_OUTER = .763, POD_WIDER = 1.17;
const LAMP_POD = [[.33, .50], [.46, .49], [.60, .495], [.69, .51], [.745, .545], [.763, .585], [.748, .625], [.70, .652],
  [.62, .658], [.49, .615], [.40, .56]].map(([x, y]) => [POD_OUTER - (POD_OUTER - x) * POD_WIDER, y]);
const HEADLAMPS = [[.50, .552], [.645, .578]];
// The bonnet's raised lid between the pods, in plan as [z, x], with the vent slot at its foot.
const LID = [[1.37, .27], [1.37, -.27], [1.84, -.22], [1.93, -.12], [1.95, 0], [1.93, .12], [1.84, .22]];
// The rounded oval mouth low in the nose, a round lamp in each end, as [x, y].
const MOUTH = sweep(0, .235, .47, .076, 32, 2.8);
const MOUTH_LAMPS = [.405, .235, .042];
// The scoop along the door, as [z, y], measured on the side photograph (wheel centres to scale) and checked on the
// menu-camera photograph. Its top edge is a crease that rises from the rear arch, then runs forward and down along the
// door to a point just behind the front wheel. Its foot is a second crease shaped like a V: from the rear arch down to
// the bottom of the door's rear shut line, then up to the same point. The scoop is shallow ahead of the rear wheel and
// deepens forward; its narrow front, under the top crease, is the darkest part in both photographs (20 to 30% of the
// wheelbase behind the front wheel), and there it opens into a deep intake. One blade runs along it, from inside the
// scoop at the door's rear edge forward and down through its foot.
const line = points => z => {
  const i = THREE.MathUtils.clamp(points.findIndex(([pz]) => pz >= z), 1, points.length - 1);
  const [z0, y0] = points[i - 1], [z1, y1] = points[i];
  return y0 + (y1 - y0) * (z - z0) / (z1 - z0);
};
const SCOOP_TIP = -1.27, SCOOP_MID = -.30, SCOOP_FRONT = .30, SCOOP_POINT = .655;
const scoopTop = line([[SCOOP_TIP, .66], [-1.05, .74], [-.54, .696], [SCOOP_POINT, .497]]);
const scoopFoot = line([[-1.14, .50], [.06, .23], [SCOOP_POINT, .497]]);
// The hole, in convex pieces: behind the door's middle (its rear edge follows the arch's curve, 2.5 cm clear of it),
// the door's front half, and the intake in the point.
const SCOOP = [
  [[-1.14, .50], [SCOOP_TIP, scoopTop(SCOOP_TIP)], [-1.05, scoopTop(-1.05)], [-.54, scoopTop(-.54)], [SCOOP_MID, scoopTop(SCOOP_MID)], [SCOOP_MID, scoopFoot(SCOOP_MID)]],
  [[SCOOP_MID, scoopTop(SCOOP_MID)], [SCOOP_FRONT, scoopTop(SCOOP_FRONT)], [SCOOP_FRONT, scoopFoot(SCOOP_FRONT)], [.06, scoopFoot(.06)], [SCOOP_MID, scoopFoot(SCOOP_MID)]],
];
const INTAKE = [[SCOOP_FRONT, scoopTop(SCOOP_FRONT)], [SCOOP_POINT, scoopTop(SCOOP_POINT)], [SCOOP_FRONT, scoopFoot(SCOOP_FRONT)]];
const BLADE = [[-.34, .494], [-.34, .516], [.37, .383], [.37, .361]];
// Two blades across the intake, as the rear and rear three-quarter photographs show, leaning with the scoop.
const INTAKE_BLADES = [[[.30, .474], [.30, .486], [.56, .506], [.56, .494]], [[.30, .404], [.30, .416], [.52, .468], [.52, .456]]];
// How far the scoop's floor lies under the skin: v runs from 0 at the foot to 1 at the crease. The floor is deepest,
// and nearly parallel to the door, under the crease, where a step down from the skin gives the crease its shadow;
// it curves out to meet the skin at the foot. Along the car it is a few millimetres deep behind the door's middle
// (where the rear shut line crosses it in one clean line, as in the photographs) and deepens over the door's front half.
// Round 4: toward the intake the floor's upper part turns further in under the crease, so it faces away from the light
// and darkens going in, as the channel does in the photograph (it was lit as one flat plane).
const scoopDepth = (z, v) => (.005 + .057 * THREE.MathUtils.smoothstep(z, -.75, SCOOP_FRONT) ** 2) * (1 - (1 - v) ** 2)
  + .07 * THREE.MathUtils.smoothstep(z, -.25, SCOOP_FRONT) * v ** 3;
// The floor's own top and foot: the hole's crease lines with their corners rounded (a fold in the floor's rows showed
// as a hard facet), kept just above the top edge and just below the foot, so the hole's rim always lies over floor.
const ROUND = .03;
const smoothMin = (a, b) => { const h = Math.max(ROUND - Math.abs(a - b), 0) / ROUND; return Math.min(a, b) - h * h * ROUND / 4; };
const through = ([z0, y0], [z1, y1]) => z => y0 + (y1 - y0) * (z - z0) / (z1 - z0);
const TOP_LINES = [through([SCOOP_TIP, .66], [-1.05, .74]), through([-1.05, .74], [-.54, .696]), through([-.54, .696], [SCOOP_POINT, .497])];
const FOOT_LINES = [through([-1.14, .50], [.06, .23]), through([.06, .23], [SCOOP_POINT, .497])];
const floorTop = z => TOP_LINES.map(f => f(z)).reduce(smoothMin) + ROUND / 4;
const floorFoot = z => -FOOT_LINES.map(f => -f(z)).reduce(smoothMin) - ROUND / 4;
// The tail's black band, recessed under the deck's shelf, and the slots of the valance under it, as [x, y].
const BAND = [[-.745, .505], [.745, .505], [.745, .725], [-.745, .725]];
const SLOTS = [...SIDES_OF([.455, .41, .365].map(y => [[.35, y], [.64, y], [.64, y + .026], [.35, y + .026]])),
  ...[.455, .41].map(y => [[-.26, y], [.26, y], [.26, y + .026], [-.26, y + .026]])];
const REGIONS = [
  ...SIDES.flatMap(s => [
    region({ name: 'trim', outline: SIDE_PILLAR, project: zy, applies: onSide(s) }),
    region({ name: 'glass', outline: QUARTER_GLASS, project: zy, applies: onSide(s), frame: .016 }),
    region({ name: 'glass', outline: DOOR_GLASS, project: zy, applies: onSide(s), frame: .016 }),
    region({ name: 'paint', outline: BLADE, project: zy, applies: onSide(s) }),
    ...INTAKE_BLADES.map(outline => region({ name: 'paint', outline, project: zy, applies: onSide(s) })),
    // The scoop and the intake are holes in the skin: the scoop's floor and the intake's pocket give them depth.
    region({ name: null, outline: INTAKE, project: zy, applies: onSide(s) }),
    ...SCOOP.map(outline => region({ name: null, outline, project: zy, applies: onSide(s) })),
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
  // The flat tail: holes for the black band right across it and for the valance's slots; pockets behind give them depth.
  region({ name: null, outline: BAND, project: xy, applies: onTail }),
  ...SLOTS.map(outline => region({ name: null, outline, project: xy, applies: onTail })),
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
  const pod = new THREE.MeshPhysicalMaterial({ name: 'Lamp pod glass', color: 0x262e34, metalness: .5, roughness: .1, clearcoat: 1 });
  const grille = new THREE.MeshStandardMaterial({ name: 'Grille mesh', color: 0x08090a, roughness: .92, metalness: 0 });
  Object.assign(data, {
    paint: m.paint, originalColor: m.paint.color.clone(), wheels: [], wheelPivots: [],
    brakeLights: [], boostFlames: [], damageMeshes: [], size: { ...MCLAREN_F1_VEHICLE_DIMENSIONS[key] },
    ultimateKey: key,
    // The shared projector's side-window centre (canonical y 1.275, z -.06) lands mid-pane at .92 m; the screens'
    // centres at z .75 and -.70.
    damageSpace: { scale: [.9, .72, .93], offset: [0, 0, 0], frontGlassZ: .80, rearGlassZ: -.75 },
  });

  const { groups, sample } = loftSkin({
    stations: STATIONS, wheels: WHEELS, wellInner: .52, step: .025, regions: REGIONS, creases: CREASES,
    classify: face => skinMaterial(face),
    press: (p, n, column) => pressIn(p, column),
  });
  const indicator = new THREE.MeshStandardMaterial({ name: 'Indicator lenses', color: 0xd9822b, emissive: 0x6b3008, roughness: .25 });
  const named = { paint: m.paint, glass: m.glass, trim: m.carbon, under: m.carbon, liner: m.carbon, pod, grille, indicator };
  const floors = SIDES.map(s => scoopFloor(s, sample));
  for (const floor of floors) b.add(floor, m.paint);
  pockets(b, m, grille, groups, floors);
  for (const floor of floors) floor.dispose();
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
  roofScoop(b, m, sample);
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

// How far a point is pressed in: the lamp pods.
function pressIn(p, column) {
  if (column < SIDE_START) return 0;
  const ax = Math.abs(p.x);
  // Sunk 2.6 cm under a steep lip of the wing (round 4: a shallow ramp showed as a pale rim round each pod).
  if (p.z > 1.55 && inside(ax, p.y, LAMP_POD)) return .026 * THREE.MathUtils.clamp(edgeDistance(ax, p.y, LAMP_POD) / .012, 0, 1);
  return 0;
}

// The door's scoop behind its hole on side s: a floor meshed finer than the skin (whose rows, 4 to 5 cm apart on the
// flank, are too coarse for its curve: pressing the skin made its reflections ripple), and the step under the crease.
// The floor runs a few millimetres past the hole's foot and edges, just under the skin, so no crack shows.
function scoopFloor(s, sample) {
  const columns = new Map(), skinX = (z, y) => {
    const key = z.toFixed(4);
    if (!columns.has(key)) columns.set(key, sample(z).slice(SIDE_START).filter(([, py], i, all) => i === 0 || py > all[i - 1][1]));
    const points = columns.get(key), i = Math.max(1, points.findIndex(([, py]) => py >= y));
    // A cubic through the four nearest rows, so the floor's curve has no kinks at the skin's rows.
    const at = k => points[THREE.MathUtils.clamp(k, 0, points.length - 1)];
    const [x0, y0] = at(i - 2), [x1, y1] = at(i - 1), [x2, y2] = at(i), [x3, y3] = at(i + 1);
    const t = THREE.MathUtils.clamp((y - y1) / ((y2 - y1) || 1), 0, 1);
    const m1 = (x2 - x0) / ((y2 - y0) || 1) * (y2 - y1), m2 = (x3 - x1) / ((y3 - y1) || 1) * (y2 - y1);
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * x1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * x2 + (t3 - t2) * m2;
  };
  const NZ = 64, NV = 12, tuck = .005, under = .0015, positions = [], indices = [];
  const zAt = i => THREE.MathUtils.lerp(SCOOP_TIP - tuck, SCOOP_FRONT, i / NZ);
  for (let i = 0; i <= NZ; i++) {
    // Near the rear arch the floor stops 1.5 cm over the arch, under the skin, so the wheel well never shows it.
    const z = zAt(i), top = floorTop(Math.max(z, SCOOP_TIP));
    const foot = Math.min(Math.max(floorFoot(z), archHeight(WHEELS, z) + .015), top - .01) - tuck;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, y = THREE.MathUtils.lerp(foot, top, v);
      const depth = Math.max(scoopDepth(z, THREE.MathUtils.clamp((y - foot - tuck) / ((top - foot - tuck) || 1), 0, 1)), under);
      positions.push(s * (skinX(z, y) - depth), y, z);
    }
    // The step under the crease: from just under the skin a few millimetres above the crease down to the floor.
    const lip = top + tuck;
    positions.push(s * (skinX(z, lip) - under), lip, z);
  }
  const row = NV + 2;
  for (let i = 0; i < NZ; i++) for (let j = 0; j < row - 1; j++) {
    const a = i * row + j, b = a + 1, c = a + row + 1, d = a + row;
    indices.push(...(s > 0 ? [a, b, c, a, c, d] : [a, d, c, a, c, b]));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

// Pockets behind the holes in the skin: the intakes behind the front wheels (found on the skin as drawn), the tail's
// band and the valance's slots.
function pockets(b, m, grille, groups, floors) {
  const skins = [...groups.values(), ...floors].map(geometry => new THREE.Mesh(geometry)), ray = new THREE.Raycaster();
  // Matte black inside: a glossier wall facing up would show the sky and read as a gap.
  const add = ({ walls, back }) => { b.add(walls, grille); b.add(back, grille); walls.dispose(); back.dispose(); };
  const middle = [0, 1].map(k => INTAKE.reduce((sum, point) => sum + point[k], 0) / INTAKE.length);
  for (const s of SIDES) {
    const surface = (z, y) => {
      // Just outside the hole's rim, where the skin is, or the scoop's floor at the intake's rear edge.
      const dz = z - middle[0], dy = y - middle[1], d = Math.hypot(dz, dy) || 1;
      ray.set(new THREE.Vector3(s * 3, y + dy / d * .006, z + dz / d * .006), new THREE.Vector3(-s, 0, 0));
      const hit = ray.intersectObjects(skins, false)[0];
      return hit ? hit.point.x : s * .80;
    };
    add(pocket({ outline: INTAKE, place: (z, y, x) => [x, y, z], surface, depth: .17, inward: -s }));
  }
  add(pocket({ outline: BAND, place: (x, y, z) => [x, y, z], surface: () => TAIL_SKIN, depth: .12, inward: 1 }));
  for (const outline of SLOTS) add(pocket({ outline, place: (x, y, z) => [x, y, z], surface: () => TAIL_SKIN, depth: .035, inward: 1, steps: 1 }));
}

// The tail is flat, with its band and slots recessed. Here: the four round lamps set back in the band (red brake lamps
// inside, amber outside), the plate on the band, the band's slats, the deck's shelf over it and the black diffuser.
function tail(b, m, indicator) {
  const z = TAIL_SKIN;
  b.box(m.plate, [.40, .10, .008], [0, .60, z + .025], [0, 0, 0], .004);
  for (const side of [-1, 1]) for (const [x, lens] of [[.475, m.brake], [.65, indicator]]) {
    cylinder(b, m.carbon, .088, .09, [side * x, .615, z + .07], [Math.PI / 2, 0, 0], 28);
    cylinder(b, lens, .078, .01, [side * x, .615, z + .022], [Math.PI / 2, 0, 0], 28);
    const ring = new THREE.TorusGeometry(.08, .005, 6, 28); b.add(ring, m.alloy, [side * x, .615, z + .02]); ring.dispose();
  }
  for (const y of [.535, .575, .655, .695]) b.box(m.darkAlloy, [1.46, .007, .012], [0, y, z + .065], [0, 0, 0], 0);
  // The engine deck ends in a shelf over the band.
  b.box(m.paint, [1.52, .055, .07], [0, .757, z + .01], [0, 0, 0], .02);
  b.box(m.carbon, [1.0, .16, .22], [0, .225, z + .15], [0, 0, 0], .015);
}

// The snorkel on the roof's centre, as in the front and side photographs: a rounded hump that rises out of the roof
// right at the top of the windscreen and fades back into it toward the engine cover, with a rounded dark mouth open to
// the front, a third of the screen's width. Its sides meet the roof at a tangent, so it reads as part of the roof.
function roofScoop(b, m, sample) {
  // The roof's height at x, from the section's top edge to its centre.
  const roofAt = (x, z) => {
    const top = sample(z).slice(C(4)), ax = Math.abs(x);
    for (let i = 1; i < top.length; i++) {
      const [x0, y0] = top[i - 1], [x1, y1] = top[i];
      if (ax <= x0 && ax >= x1) return y0 + (y1 - y0) * (x0 - ax) / ((x0 - x1) || 1);
    }
    return top.at(-1)[1];
  };
  const MOUTH_Z = .29, END_Z = -.55, THROAT = .09, MOUTH_HALF = .15;
  const rise = z => .045 * THREE.MathUtils.smoothstep(z, END_Z, -.25);
  const halfWidth = z => .13 + .11 * THREE.MathUtils.smoothstep(z, END_Z, .05);
  const bell = u => Math.sqrt(Math.max(0, (1 + Math.cos(Math.PI * THREE.MathUtils.clamp(u, -1, 1))) / 2));
  const outer = (u, z) => { const x = u * halfWidth(z); return [x, roofAt(x, z) + rise(z) * bell(u) - .002, z]; };
  // The mouth: flat along its foot, 6 mm over the roof, with a rounded top 8 mm inside the hump's skin.
  const mouth = (u, z) => {
    const x = u * MOUTH_HALF, round = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.5), .4);
    return [x, roofAt(x, MOUTH_Z) + .006 + (rise(MOUTH_Z) - .016) * round, z];
  };
  const U = Array.from({ length: 17 }, (_, i) => -1 + i / 8);
  const Z = Array.from({ length: 13 }, (_, i) => THREE.MathUtils.lerp(MOUTH_Z, END_Z, i / 12));
  const away = (point, from) => new THREE.Vector3(...point).sub(from);
  b.add(sheet(Z.map(z => U.map(u => outer(u, z))), point => away(point, new THREE.Vector3(0, 1.0, point[2]))), m.paint);
  // The rim round the mouth, facing forward, and the dark throat behind it: its roof, its floor and its back wall.
  b.add(sheet([U.map(u => outer(u, MOUTH_Z)), U.map(u => mouth(u, MOUTH_Z))], () => new THREE.Vector3(0, 0, 1)), m.paint);
  const back = MOUTH_Z - THROAT, centre = new THREE.Vector3(0, roofAt(0, MOUTH_Z) + .02, 0);
  b.add(sheet([U.map(u => mouth(u, MOUTH_Z + .002)), U.map(u => mouth(u, back))], point => centre.clone().setZ(point[2]).sub(new THREE.Vector3(...point))), m.carbon);
  b.add(sheet([[-1, 1].map(u => mouth(u, MOUTH_Z + .002)), [-1, 1].map(u => mouth(u, back))], () => new THREE.Vector3(0, 1, 0)), m.carbon);
  b.add(sheet([U.map(u => mouth(u, back)), U.map(u => [u * MOUTH_HALF, roofAt(0, MOUTH_Z) + .006, back])], () => new THREE.Vector3(0, 0, 1)), m.carbon);
}

// A grid of points (rows of columns) as one smooth mesh, its faces turned toward `out(point)`, a direction away from
// the solid it bounds (judged once, on the middle face: the grid's faces all wind the same way).
function sheet(rows, out) {
  const columns = rows[0].length, positions = rows.flat().flat(), indices = [];
  for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < columns - 1; c++) {
    const a = r * columns + c, d = a + columns;
    indices.push(a, a + 1, d + 1, a, d + 1, d);
  }
  const point = i => new THREE.Vector3(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
  const middle = Math.floor(indices.length / 6) * 3, [i, j, k] = indices.slice(middle, middle + 3);
  const normal = point(j).sub(point(i)).cross(point(k).sub(point(i)));
  const centroid = point(i).add(point(j)).add(point(k)).multiplyScalar(1 / 3);
  if (normal.dot(out(centroid.toArray())) < 0) for (let f = 0; f < indices.length; f += 3) [indices[f + 1], indices[f + 2]] = [indices[f + 2], indices[f + 1]];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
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
