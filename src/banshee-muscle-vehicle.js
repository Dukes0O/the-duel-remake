import * as THREE from 'three';
import { originalVehicleParts } from './unlock-vehicles.js';
import { prepareVehicleDamage } from './vehicles.js';
import { loftSkin, region, roadWheel, pocket, SIDE_START } from './car-body.js';

// The Banshee Muscle, drawn after the 1969 Ford Mustang Boss 429 SportsRoof from Codex's generated reference pictures
// (art library, ford-mustang-boss-429-1969/generated), viewed only. No maker mesh, texture, badge, emblem or lettering.
// Metres; +Z forward, +Y up, +X the car's left.
//
// CAR-RECIPE (docs/ART_LINE.md, "A car, whole, before any detail"), Kyle, 8 December 2026: "make the muscle car into a
// '69 BOSS 302 or 429, just an absolute beast". Drawn at the published sizes: length 4.760, width 1.811, height 1.290,
// wheelbase 2.743, tracks 1.486, F60-15 tyres. The side picture was traced with its wheel centres as the length scale
// and its whole height as 1.290 (the picture stands 4.5% too tall), so its proportions hold and no size comes from it.
// The race's footprint for this car is unchanged (config's box, 2.26 by 5.10): a drawing changes no race rule.
export const BANSHEE_MUSCLE_DIMENSIONS = Object.freeze({ width: 1.811, length: 4.760, height: 1.290, wheelRadius: .3375 });
// The body's nose and tail; the bumpers' outer faces stand at 2.38 and -2.38, the published length.
const NOSE = 2.31, TAIL = -2.30, FRONT_BAR = 2.335, REAR_BAR = -2.335;
const FRONT = Object.freeze({ z: 1.399, track: .743, tyre: [.245, .60, 15] });
const REAR = Object.freeze({ z: -1.344, track: .743, tyre: [.245, .60, 15] });
// The arches stand about 1.5 cm over the tall tyres, so the tyres fill them and the car crouches, as in the pictures
// (round 2; round 1 left 3 cm).
const WHEELS = [{ z: FRONT.z, arch: .352, archY: .336 }, { z: REAR.z, arch: .355, archY: .336 }];
// The hard lines: the sill; the shoulder along the fender tops, the door's sill line and the quarters; the roof's, the
// hood's and the deck's edges; the waist, a clear line from behind the front wheel back to the rear quarter (round 2), soft
// over the front wheel and the nose.
const CREASES = { sill: () => 1, waist: z => .45 + .45 * (1 - THREE.MathUtils.smoothstep(z, .85, 1.15)), belt: () => 1, top: () => 1 };

// Stations [z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC], tail to nose. The top line follows the traced side picture:
// the flat deck, the long fastback from the deck to the roof's peak (1.285 over the doors), the windscreen, the cowl
// and the long hood. The widths follow the front and rear pictures: the body widest (.905) at the fenders' and
// quarters' middle, tucked under to the sill, the cabin's sides leaning in to a narrow roof. Round 2: the roof is flat
// (its crown 2 cm over its edges, where round 1 domed it 4.5 cm) and breaks at -.50 into a straight fastback down to the
// deck, and the hood's front edge stays high and crisp to the nose instead of rolling down 7 cm. Over the front wheel
// the side is widest near the arch's top, so the arch's edge lays no shelf (docs/ART_LINE.md).
const STATIONS = [
  [TAIL, .30, .845, .33, .893, .66, .862, .88, .76, .925, .925],
  [-2.25, .26, .855, .29, .90, .68, .866, .875, .76, .885, .885],
  [-2.10, .23, .85, .27, .903, .70, .868, .878, .74, .89, .888],
  [-1.95, .21, .87, .26, .905, .72, .868, .88, .70, .905, .908],
  [-1.80, .20, .885, .26, .905, .74, .87, .882, .66, .925, .94],
  [-1.60, .20, .892, .26, .905, .75, .87, .886, .635, .976, .99],
  [-1.40, .20, .892, .26, .905, .74, .865, .886, .625, 1.026, 1.042],
  [-1.20, .20, .89, .26, .905, .71, .86, .885, .62, 1.077, 1.093],
  [-1.00, .20, .875, .26, .903, .67, .855, .885, .615, 1.128, 1.144],
  [-.80, .20, .86, .26, .90, .635, .85, .885, .60, 1.179, 1.195],
  [-.60, .20, .86, .26, .90, .61, .845, .885, .585, 1.230, 1.247],
  [-.50, .20, .86, .26, .90, .605, .845, .885, .58, 1.255, 1.275],
  [-.30, .20, .86, .26, .90, .60, .845, .885, .575, 1.259, 1.281],
  [0, .20, .86, .26, .90, .60, .845, .885, .575, 1.262, 1.285],
  [.20, .20, .86, .26, .90, .60, .845, .885, .575, 1.255, 1.278],
  [.31, .20, .86, .26, .90, .60, .845, .885, .58, 1.236, 1.258],
  [.46, .20, .86, .26, .90, .60, .843, .885, .62, 1.07, 1.10],
  [.62, .20, .86, .26, .90, .60, .84, .885, .655, .908, .925],
  [.80, .20, .86, .26, .902, .60, .836, .882, .66, .905, .921],
  [1.00, .20, .87, .26, .904, .615, .833, .88, .65, .904, .918],
  [1.20, .20, .89, .26, .905, .655, .83, .878, .64, .903, .915],
  [FRONT.z, .20, .892, .26, .905, .675, .83, .875, .63, .90, .912],
  [1.70, .20, .89, .26, .905, .645, .832, .87, .62, .895, .905],
  [2.00, .21, .865, .27, .90, .58, .836, .865, .61, .885, .89],
  [2.15, .23, .85, .25, .898, .56, .848, .855, .61, .875, .876],
  [2.26, .24, .845, .245, .896, .55, .852, .84, .60, .862, .863],
  [NOSE, .25, .84, .24, .894, .55, .852, .83, .59, .85, .851],
];
const C = k => SIDE_START + k * 5;
const SIDES = [1, -1];
const zy = p => [p[2], p[1]], zx = p => [p[2], p[0]], xy = p => [p[0], p[1]];
const mirrorX = (polygon, s) => polygon.map(([u, v]) => [u, v * s]);
const onSide = s => f => !f.cap && f.column >= SIDE_START && f.x * s > .3 && f.normal.x * s > .2;
const onTop = f => !f.cap && f.column >= C(3) && f.normal.y > .2;
const onFront = f => f.cap > 0;
const onTail = f => f.cap < 0;

// The side glass as [z, y]: one long opening from the windscreen's pillar to the quarter window's slanted rear edge, with
// the thin frame between the door's glass and the quarter's.
const SIDE_GLASS = [[.58, .90], [.32, 1.19], [-.25, 1.215], [-.66, 1.18], [-.90, .945], [-.90, .90]];
const GLASS_POST = [[-.49, .89], [-.49, 1.225], [-.515, 1.225], [-.515, .89]];
// The quarter's small scoop ahead of the rear wheel, on the body's crease.
const QUARTER_SCOOP = [[-.70, .765], [-.70, .855], [-1.02, .845], [-1.02, .81]];
// The windscreen and the long rear window in plan, as [z, x].
const SCREEN = [[.62, .64], [.62, -.64], [.31, -.56], [.31, .56]];
const BACKLIGHT = [[-.74, .52], [-.74, -.52], [-1.58, -.55], [-1.58, .55]];
// On the nose, as [x, y]: the face between the wing tips set back RECESS under the hood's front edge (round 2: the wing
// tips jut forward past it, as in the pictures), holding the wide grille and the inner lamps; the outer lamps in their own
// round recesses in the wing tips; the turn lamps low in the valance. On the tail: the recessed panel holding three tall
// lamps a side.
const RECESS = .12, FACE = NOSE - RECESS;
const NOSE_FACE = [[-.645, .40], [.645, .40], [.645, .79], [-.645, .79]];
const GRILLE = [[-.615, .47], [.615, .47], [.625, .49], [.625, .69], [.615, .705], [-.615, .705], [-.625, .69], [-.625, .49]];
const LAMP_R = .085, INNER_X = .475, OUTER_X = .765, LAMP_Y = .587;
const roundOutline = (x, y, r, n = 12) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * Math.PI * 2), y + r * Math.sin(i / n * Math.PI * 2)]);
const TURN = [[.66, .30], [.78, .30], [.78, .34], [.66, .34]];
const TAIL_PANEL = [[-.80, .59], [.80, .59], [.81, .60], [.81, .79], [.80, .80], [-.80, .80], [-.81, .79], [-.81, .60]];
const TAIL_LAMPS = [.52, .63, .74];
const SIDE_MARKERS = [[[2.06, .55], [2.15, .55], [2.15, .585], [2.06, .585]], [[-2.07, .62], [-2.16, .62], [-2.16, .655], [-2.07, .655]]];

const REGIONS = [
  ...SIDES.flatMap(s => [
    region({ name: 'trim', outline: GLASS_POST, project: zy, applies: onSide(s) }),
    region({ name: 'glass', outline: SIDE_GLASS, project: zy, applies: onSide(s), frame: .014, frameName: 'chrome' }),
    region({ name: null, outline: QUARTER_SCOOP, project: zy, applies: onSide(s) }),
    region({ name: 'indicator', outline: SIDE_MARKERS[0], project: zy, applies: onSide(s), frame: .006, frameName: 'chrome' }),
    region({ name: 'marker', outline: SIDE_MARKERS[1], project: zy, applies: onSide(s), frame: .006, frameName: 'chrome' }),
    region({ name: null, outline: roundOutline(OUTER_X * s, LAMP_Y, LAMP_R + .012), project: xy, applies: onFront }),
    region({ name: 'indicator', outline: TURN.map(([x, y]) => [x * s, y]), project: xy, applies: onFront, frame: .008, frameName: 'chrome' }),
  ]),
  region({ name: 'glass', outline: SCREEN, project: zx, applies: onTop, frame: .028, frameName: 'chrome' }),
  region({ name: 'glass', outline: BACKLIGHT, project: zx, applies: onTop, frame: .024, frameName: 'chrome' }),
  region({ name: null, outline: NOSE_FACE, project: xy, applies: onFront }),
  region({ name: null, outline: TAIL_PANEL, project: xy, applies: onTail }),
];

export function createBansheeMuscleVehicle({ key = 'banshee_muscle', color = 0xd55b25, accent = 0x161d21 } = {}) {
  const { materials, batch, cylinder, cockpit, exhaust } = originalVehicleParts;
  const vehicle = new THREE.Group(); vehicle.name = key;
  const m = materials(color, accent), data = vehicle.userData, b = batch(vehicle);
  m.paint.metalness = .3; m.paint.roughness = .27;
  m.glass.color.setHex(0x1a2423); m.glass.opacity = .8;
  const chrome = new THREE.MeshStandardMaterial({ name: 'Bright chrome', color: 0xe4e7e8, metalness: 1, roughness: .12 });
  const grille = new THREE.MeshStandardMaterial({ name: 'Grille mesh', color: 0x0b0c0d, roughness: .85, metalness: .1 });
  // The rims' centres are painted black between the bright spokes (round 2). Mirror chrome on a rim's face reflects the
  // dark road and reads flat grey, so the rims' chrome is a brighter, more diffuse polish.
  const wheelChrome = new THREE.MeshStandardMaterial({ name: 'Polished rim', color: 0xffffff, metalness: .55, roughness: .2 });
  const rimBlack = new THREE.MeshStandardMaterial({ name: 'Rim centre black', color: 0x0a0b0c, roughness: .6, metalness: .2 });
  const scoopBlack = new THREE.MeshStandardMaterial({ name: 'Satin black scoop', color: 0x141516, roughness: .55, metalness: .1 });
  const indicator = new THREE.MeshStandardMaterial({ name: 'Indicator lenses', color: 0xe0862a, emissive: 0x6b3008, roughness: .25 });
  const marker = new THREE.MeshStandardMaterial({ name: 'Rear marker lenses', color: 0x9b1712, emissive: 0x3a0503, roughness: .3 });
  const lining = new THREE.MeshStandardMaterial({ name: 'Cabin lining', color: 0x1d1f21, roughness: .9 });
  Object.assign(data, {
    paint: m.paint, originalColor: m.paint.color.clone(), wheels: [], wheelPivots: [],
    brakeLights: [], boostFlames: [], damageMeshes: [], size: { ...BANSHEE_MUSCLE_DIMENSIONS }, unlockKey: key,
    // The shared projector's side-window centre (canonical y 1.275) lands mid-pane at 1.05 m; the screens' centres at
    // z .46 and -1.16.
    damageSpace: { scale: [.897, .823, 1.035], offset: [0, 0, 0], frontGlassZ: .46, rearGlassZ: -1.16 },
  });

  const { groups } = loftSkin({
    stations: STATIONS, wheels: WHEELS, wellInner: .5, step: .025, regions: REGIONS, creases: CREASES,
    classify: face => skinMaterial(face),
  });
  const named = { paint: m.paint, glass: m.glass, chrome, trim: m.carbon, under: m.carbon, liner: m.carbon, grille, indicator, marker };
  pockets(b, { grille, paint: m.paint }, groups);
  for (const [name, geometry] of groups) { b.add(geometry, named[name]); geometry.dispose(); }
  // The cabin's lining below the windows and under the roof, so no view through the glass runs out of the car.
  const cabin = STATIONS.filter(s => s[0] >= -1.6 && s[0] <= .9).map(([z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC]) =>
    [z, base + .03, wS - .04, yS + .01, wM - .045, yM, wB - .045, yB - .01, wT - .04, yT - .03, Math.min(yC, yT + .06) - .035]);
  const inner = loftSkin({ stations: cabin, wellInner: .5, step: .07, inward: true,
    classify: face => face.cap ? (face.y < .8 ? 'lining' : null) : 'lining' });
  for (const [, geometry] of inner.groups) { b.add(geometry, lining); geometry.dispose(); }

  // Two bucket seats; the driver on the left.
  cockpit(vehicle, b, m, [.36, .02, -.22], .9);
  scoop(b, scoopBlack, grille);
  front(b, m, chrome, grille);
  tail(vehicle, b, m, chrome, exhaust, cylinder);
  for (const side of SIDES) {
    // A body-colour racing mirror on the door's front top corner.
    b.tube(m.paint, [[side * .835, .88, .50], [side * .855, .925, .495], [side * .865, .945, .49]], .013, 8);
    b.box(m.paint, [.07, .065, .13], [side * .875, .965, .48], [0, side * -.1, 0], .03);
    b.box(m.carbon, [.006, .05, .10], [side * .911, .965, .475], [0, side * -.1, 0], .004);
    // The door's pull.
    b.box(chrome, [.012, .022, .13], [side * .868, .80, -.36], [0, 0, 0], .008);
  }
  for (const [axle, isFront] of [[FRONT, true], [REAR, false]]) for (const side of SIDES) {
    const { spin, caliper, radius } = roadWheel(m, { tyre: axle.tyre, side, spokes: 5, rimMaterial: wheelChrome, caliperColor: 0x3a3d40,
      square: true, centre: rimBlack });
    const pivot = new THREE.Group();
    pivot.name = `${isFront ? 'Front' : 'Rear'} wheel ${side > 0 ? 'left' : 'right'}`;
    pivot.position.set(side * axle.track, radius, axle.z);
    pivot.userData = { front: isFront, restPosition: pivot.position.clone(), radius };
    pivot.add(spin, caliper); vehicle.add(pivot);
    data.wheels.push(spin); data.wheelPivots.push(pivot);
  }
  b.finish(data);
  shutLines(vehicle, m);
  prepareVehicleDamage(vehicle);
  vehicle.updateMatrixWorld(true);
  return vehicle;
}

function skinMaterial({ y, column, maxColumn, cap }) {
  if (cap) return 'paint';
  if (column < SIDE_START) return maxColumn <= SIDE_START && y > .2 ? 'liner' : 'under';
  return 'paint';
}

// Pockets behind the holes: the grille and the outer lamps' recesses in the nose, the quarters' small scoops and the
// recessed tail panel (painted, as on the car).
function pockets(b, { grille, paint }, groups) {
  const skins = [...groups.values()].map(geometry => new THREE.Mesh(geometry)), ray = new THREE.Raycaster();
  const add = ({ walls, back }, wallMaterial, backMaterial = wallMaterial) => {
    b.add(walls, wallMaterial); b.add(back, backMaterial); walls.dispose(); back.dispose();
  };
  for (const s of SIDES) {
    const middle = [0, 1].map(k => QUARTER_SCOOP.reduce((sum, point) => sum + point[k], 0) / QUARTER_SCOOP.length);
    const surface = (z, y) => {
      const dz = z - middle[0], dy = y - middle[1], d = Math.hypot(dz, dy) || 1;
      ray.set(new THREE.Vector3(s * 3, y + dy / d * .004, z + dz / d * .004), new THREE.Vector3(-s, 0, 0));
      const hit = ray.intersectObjects(skins, false)[0];
      return hit ? hit.point.x : s * .9;
    };
    add(pocket({ outline: QUARTER_SCOOP, place: (z, y, x) => [x, y, z], surface, depth: .05, inward: -s, steps: 3 }), grille);
    add(pocket({ outline: roundOutline(OUTER_X * s, LAMP_Y, LAMP_R + .012), place: (x, y, z) => [x, y, z], surface: () => NOSE,
      depth: .08, inward: -1, steps: 2 }), grille);
  }
  // The recessed face: painted walls from the nose back to FACE, the face itself a painted panel with the grille's
  // opening, and the grille's own pocket behind it.
  const recess = pocket({ outline: NOSE_FACE, place: (x, y, z) => [x, y, z], surface: () => NOSE, depth: RECESS - .004, inward: -1, steps: 6 });
  b.add(recess.walls, paint); recess.walls.dispose(); recess.back.dispose();
  const panel = new THREE.Shape(NOSE_FACE.map(([x, y]) => new THREE.Vector2(x, y)));
  panel.holes.push(new THREE.Path(GRILLE.map(([x, y]) => new THREE.Vector2(x, y))));
  const face = new THREE.ShapeGeometry(panel); face.translate(0, 0, FACE); b.add(face, paint); face.dispose();
  add(pocket({ outline: GRILLE, place: (x, y, z) => [x, y, z], surface: () => FACE, depth: .15, inward: -1 }), grille);
  add(pocket({ outline: TAIL_PANEL, place: (x, y, z) => [x, y, z], surface: () => TAIL, depth: .06, inward: 1, steps: 2 }), paint);
}

// The hood's big scoop (round 2): low, long and flat, 9 cm over the hood where round 1's stood 16 cm, rising from the hood
// behind and open across its front in a wide slot with a dark duct behind it.
function scoop(b, black, grille) {
  const FRONT_Z = 1.86;
  const stations = [
    [.95, .86, .25, .87, .26, .885, .25, .895, .22, .90, .903],
    [1.10, .86, .31, .87, .32, .91, .31, .935, .29, .945, .95],
    [1.40, .86, .32, .87, .325, .925, .32, .965, .30, .975, .982],
    [1.70, .86, .32, .87, .325, .93, .32, .975, .30, .985, .992],
    [FRONT_Z, .86, .32, .87, .325, .93, .32, .975, .30, .985, .992],
  ];
  const mouth = [[-.275, .918], [.275, .918], [.275, .962], [-.275, .962]];
  const { groups } = loftSkin({ stations, step: .03, regions: [region({ name: null, outline: mouth, project: xy, applies: f => f.cap > 0 })],
    // A cap's column is -1, so the ends are kept before the underside is dropped.
    classify: face => face.cap ? 'shell' : face.column < SIDE_START ? null : 'shell' });
  for (const [, geometry] of groups) { b.add(geometry, black); geometry.dispose(); }
  const duct = pocket({ outline: mouth, place: (x, y, z) => [x, y, z], surface: () => FRONT_Z, depth: .30, inward: -1, steps: 4 });
  b.add(duct.walls, grille); b.add(duct.back, grille); duct.walls.dispose(); duct.back.dispose();
}

// The nose: the four round lamps (the inner pair in the grille, the outer pair in their recesses), the grille's bright
// surround, and the long bumper wrapping round the corners.
function front(b, m, chrome, grille) {
  const lampAt = (x, z) => {
    const ring = new THREE.TorusGeometry(LAMP_R, .009, 6, 28); b.add(ring, chrome, [x, LAMP_Y, z]); ring.dispose();
    const lens = new THREE.SphereGeometry(LAMP_R * .96, 24, 10, 0, Math.PI * 2, 0, .55).rotateX(Math.PI / 2).scale(1, 1, .45);
    b.add(lens, m.headlight, [x, LAMP_Y, z - .015]); lens.dispose();
  };
  for (const s of SIDES) { lampAt(s * INNER_X, FACE - .12); lampAt(s * OUTER_X, NOSE - .065); }
  // The grille's bars, and its bright surround on the recessed face.
  for (let i = 0; i < 6; i++) b.box(m.carbon, [1.22, .006, .01], [0, .49 + i * .04, FACE - .13], [0, 0, 0], 0);
  for (let i = 0; i < 14; i++) b.box(m.carbon, [.006, .23, .01], [-.585 + i * .09, .587, FACE - .13], [0, 0, 0], 0);
  const surround = [[-.615, .47], [.615, .47], [.625, .49], [.625, .69], [.615, .712], [-.615, .712], [-.625, .69], [-.625, .49], [-.615, .47]]
    .map(([x, y]) => [x, y, FACE + .004]);
  b.tube(chrome, surround, .009, 48);
  // The bumper: a bright blade across the nose, its ends turning back round the fenders' corners.
  const bar = [[-.86, .42, 2.03], [-.855, .42, 2.18], [-.82, .42, 2.285], [-.68, .42, FRONT_BAR - .01], [0, .42, FRONT_BAR],
    [.68, .42, FRONT_BAR - .01], [.82, .42, 2.285], [.855, .42, 2.18], [.86, .42, 2.03]];
  const blade = sweep(bar, [[-.035, -.03], [0, -.035], [.04, -.02], [.045, .01], [.03, .035], [-.035, .03]]);
  b.add(blade, chrome); blade.dispose();
  for (const s of SIDES) b.box(chrome, [.02, .07, .02], [s * .48, .355, NOSE + .01], [0, 0, 0], .006);
  b.box(grille, [1.2, .03, .05], [0, .372, NOSE - .02], [0, 0, 0], .01);
}

// The tail: three tall lamps a side in the recessed panel, the deep bumper with its notch for the plate, the plate
// below, the round reversing lamps in the valance and the twin pipes.
function tail(vehicle, b, m, chrome, exhaust, cylinder) {
  const back = TAIL + .06;
  for (const s of SIDES) for (const x of TAIL_LAMPS) {
    b.box(m.brake, [.062, .17, .012], [s * x, .695, back - .008], [0, 0, 0], .01);
    const rim = [[-.036, -.092], [.036, -.092], [.036, .092], [-.036, .092], [-.036, -.092]].map(([u, v]) => [s * x + u, .695 + v, back - .012]);
    b.tube(chrome, rim, .006, 20);
  }
  const bar = [[-.86, .47, -2.08], [-.855, .47, -2.20], [-.81, .47, -2.29], [-.6, .47, REAR_BAR + .005], [0, .47, REAR_BAR],
    [.6, .47, REAR_BAR + .005], [.81, .47, -2.29], [.855, .47, -2.20], [.86, .47, -2.08]];
  const blade = sweep(bar, [[-.03, -.05], [.025, -.05], [.04, -.02], [.045, .015], [.035, .045], [-.03, .05]]);
  b.add(blade, chrome); blade.dispose();
  cylinder(b, chrome, .055, .015, [0, .675, back - .008], [Math.PI / 2, 0, 0], 24);
  b.box(m.plate, [.30, .14, .008], [0, .36, TAIL - .012], [0, 0, 0], .006);
  for (const s of SIDES) {
    cylinder(b, chrome, .048, .02, [s * .65, .36, TAIL - .004], [Math.PI / 2, 0, 0], 24);
    cylinder(b, m.headlight, .038, .012, [s * .65, .36, TAIL - .012], [Math.PI / 2, 0, 0], 24);
  }
  exhaust(vehicle, b, m, [[-.50, .27, -2.29], [.50, .27, -2.29]], .038);
  b.box(m.carbon, [1.5, .05, .5], [0, .20, TAIL + .3], [0, 0, 0], .01);
}

// Shut lines fitted to the skin as drawn: the door's front and rear edges and its foot, and the hood's edges.
function shutLines(vehicle, m) {
  vehicle.updateMatrixWorld(true);
  const skins = vehicle.userData.damageMeshes.filter(({ mesh }) => mesh.material === m.paint).map(({ mesh }) => mesh);
  const b = batch(vehicle), ray = new THREE.Raycaster();
  for (const side of SIDES) for (const points of [
    [[.66, .875], [.67, .55], [.66, .28]],
    [[-.52, .875], [-.53, .55], [-.48, .28]],
    [[.66, .28], [-.48, .28]],
  ]) {
    const seam = [];
    for (let segment = 0; segment < points.length - 1; segment++) for (let j = 0; j <= 8; j++) {
      const t = j / 8, z = THREE.MathUtils.lerp(points[segment][0], points[segment + 1][0], t), y = THREE.MathUtils.lerp(points[segment][1], points[segment + 1][1], t);
      ray.set(new THREE.Vector3(side * 3, y, z), new THREE.Vector3(-side, 0, 0));
      const hit = ray.intersectObjects(skins, false)[0];
      if (hit && Math.abs(hit.point.x) > .75) seam.push([hit.point.x + side * .003, y, z]);
    }
    if (seam.length > 1) b.tube(m.carbon, seam, .0035, seam.length * 2);
  }
  for (const side of SIDES) {
    const seam = [];
    for (let j = 0; j <= 16; j++) {
      const z = THREE.MathUtils.lerp(.66, NOSE - .03, j / 16), x = side * .57;
      ray.set(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects(skins, false)[0];
      if (hit) seam.push([x, hit.point.y + .003, z]);
    }
    if (seam.length > 1) b.tube(m.carbon, seam, .0035, seam.length * 2);
  }
  b.finish(vehicle.userData);
}

// A bumper: a closed section swept along a level path, the section kept upright (its u outward from the car, its v up),
// with flat ends.
function sweep(points, section, steps = 48) {
  const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const positions = [], up = new THREE.Vector3(0, 1, 0), n = section.length;
  // The section's u points away from the car: the side is chosen once, at the path's middle, so it never flips at a corner.
  const middle = path.getPointAt(.5), sign = Math.sign(new THREE.Vector3().crossVectors(path.getTangentAt(.5), up).z * middle.z) || 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, at = path.getPointAt(t), tangent = path.getTangentAt(t);
    const out = new THREE.Vector3().crossVectors(tangent, up).normalize().multiplyScalar(sign);
    for (const [u, v] of section) positions.push(at.x + out.x * u, at.y + v, at.z + out.z * u);
  }
  const index = [];
  for (let i = 0; i < steps; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + (k + 1) % n, c = a + n, d = b + n;
    index.push(a, c, b, b, c, d);
  }
  for (let k = 1; k < n - 1; k++) index.push(0, k + 1, k, steps * n, steps * n + k, steps * n + k + 1);
  // Flipping u mirrors the section, so the faces turn inside out unless their order turns too.
  if (sign < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  const flat = geometry.toNonIndexed(); geometry.dispose();
  flat.computeVertexNormals();
  return flat;
}

const batch = group => originalVehicleParts.batch(group);
