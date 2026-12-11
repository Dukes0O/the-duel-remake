import * as THREE from 'three';
import { originalVehicleParts } from './unlock-vehicles.js';
import { prepareVehicleDamage } from './vehicles.js';
import { loftSkin, region, roadWheel, pocket, SIDE_START } from './car-body.js';

// The Falcone F42, the default starter, drawn after the Ferrari F40 from Codex's generated reference pictures (art
// library, ferrari-f40/generated), viewed only. No maker mesh, texture, badge or logo. Metres; +Z forward, +Y up, +X
// the car's left.
//
// CAR-RECIPE (docs/ART_LINE.md, "A car, whole, before any detail"): rebuilt whole on 8 December 2026 at the F40's
// published sizes: length 4.358, width 1.970, height 1.124, wheelbase 2.450, tracks 1.594 and 1.606, tyres 245/40 R17
// in front and 335/35 R17 behind. The side picture was traced with the wheelbase as its scale (its roof stands 1.122 m
// at that scale, so its heights hold); the overhangs, 1.048 in front and .860 behind, share the length that is left.
// The race's footprint for this car is unchanged (config's default box, 2.04 by 4.70): a drawing changes no race rule.
export const FALCONE_F42_DIMENSIONS = Object.freeze({ width: 1.97, length: 4.358, height: 1.124, wheelRadius: .333 });
const { materials, batch, cylinder, cockpit, exhaust } = originalVehicleParts;
const NOSE = 2.179, TAIL = -2.179;
const FRONT = Object.freeze({ z: 1.131, track: .797, tyre: [.245, .40, 17] });
const REAR = Object.freeze({ z: -1.319, track: .803, tyre: [.335, .35, 17] });
// The arches stand about 2.5 cm over the front tyres and 3.5 cm over the rear ones.
const WHEELS = [{ z: FRONT.z, arch: .355, archY: .30 }, { z: REAR.z, arch: .38, archY: .32 }];
// The hard lines: the sill all along; the shoulder (the belt) along the doors and the rear haunches, softer over the
// front wings; the roof's edge and the engine cover's edges.
const CREASES = { sill: () => 1, belt: z => .75 - .4 * THREE.MathUtils.smoothstep(z, .6, 1.2), top: () => .5 };
const TAIL_SKIN = TAIL + .02;

// Stations [z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC], tail to nose. The top line and the window line follow the
// traced side picture; the widths follow the front and rear pictures, widest (.985) over the rear wheels. Over the
// engine the centre (the slatted cover) stands above the haunches' tops; over the cabin the top edge is the roof's.
const STATIONS = [
  [TAIL_SKIN, .18, .93, .20, .965, .45, .93, .80, .80, .83, .82],
  [-2.05, .17, .95, .19, .975, .48, .94, .82, .80, .85, .84],
  [-1.90, .16, .96, .17, .982, .52, .945, .83, .78, .845, .87],
  [-1.72, .14, .965, .15, .985, .55, .94, .83, .74, .84, .90],
  [-1.55, .12, .965, .14, .985, .58, .93, .82, .71, .845, .925],
  [FRONT.z - 2.45, .11, .96, .13, .985, .60, .92, .81, .69, .865, .965],
  [-1.10, .10, .95, .12, .975, .58, .90, .80, .67, .95, 1.015],
  [-.85, .10, .94, .11, .965, .52, .88, .78, .64, 1.04, 1.06],
  [-.60, .10, .935, .11, .955, .47, .86, .76, .60, 1.05, 1.095],
  [-.30, .10, .93, .11, .95, .45, .85, .74, .58, 1.07, 1.124],
  [0, .10, .93, .11, .95, .44, .85, .73, .58, 1.065, 1.118],
  [.20, .10, .93, .11, .95, .44, .855, .73, .60, 1.04, 1.095],
  [.40, .10, .93, .11, .95, .44, .86, .73, .68, .95, .99],
  [.60, .10, .93, .11, .95, .43, .87, .74, .76, .83, .89],
  [.80, .10, .935, .11, .945, .42, .885, .74, .825, .78, .80],
  [.95, .10, .94, .11, .95, .41, .89, .725, .825, .762, .768],
  [FRONT.z, .10, .94, .11, .95, .40, .89, .705, .82, .743, .752],
  [1.30, .10, .935, .10, .945, .39, .88, .67, .805, .705, .718],
  [1.45, .095, .93, .10, .94, .38, .87, .62, .78, .655, .67],
  [1.60, .085, .92, .09, .93, .37, .855, .57, .76, .605, .62],
  [1.75, .08, .91, .085, .922, .36, .848, .52, .735, .55, .555],
  // The nose, as the side picture shows it: the lid's front edge, an upright face for the lamps, then the bumper's
  // flat top and its blunt front.
  [1.90, .075, .905, .08, .917, .34, .843, .46, .725, .475, .48],
  [1.985, .075, .902, .08, .914, .33, .840, .44, .722, .455, .46],
  [2.01, .075, .900, .08, .912, .33, .838, .40, .720, .41, .415],
  [2.035, .075, .898, .08, .910, .32, .835, .35, .715, .355, .36],
  [2.10, .08, .89, .085, .90, .30, .825, .345, .70, .352, .355],
  [2.15, .09, .87, .09, .885, .28, .82, .33, .66, .338, .34],
  [NOSE, .10, .80, .11, .82, .24, .74, .30, .58, .31, .315],
];
const C = k => SIDE_START + k * 5;
const SIDES = [1, -1];
const zy = p => [p[2], p[1]], zx = p => [p[2], p[0]], xy = p => [p[0], p[1]];
const mirrorX = (polygon, s) => polygon.map(([u, v]) => [u, v * s]);
const onSide = s => f => !f.cap && f.column >= SIDE_START && f.x * s > .3 && f.normal.x * s > .2;
const onTop = f => !f.cap && f.column >= C(3) && f.normal.y > .2;
const onNoseFace = f => !f.cap && f.column >= SIDE_START && f.z > 1.95 && f.normal.z > .3;
const onFront = f => f.cap > 0;
const onTail = f => f.cap < 0;

// The black rubbing strip round the whole car, as [z, y] of its centre line, read off the side picture: low at the
// nose, rising past the front wheel and along the doors to the tail.
const STRIP = [[NOSE, .30], [1.55, .375], [.70, .425], [-.70, .43], [-1.80, .455], [TAIL, .462]];
const STRIP_HALF = .011;
const stripPieces = () => STRIP.slice(1).map(([z1, y1], i) => {
  const [z0, y0] = STRIP[i];
  return [[z0, y0 - STRIP_HALF], [z0, y0 + STRIP_HALF], [z1, y1 + STRIP_HALF], [z1, y1 - STRIP_HALF]];
});
// The side glass as [z, y]: the door's glass under the raked pillar and the roof, and the small quarter window behind
// the door's rear pillar.
const DOOR_GLASS = [[.72, .765], [.16, 1.045], [-.44, 1.05], [-.44, .735], [.40, .735]];
const QUARTER_GLASS = [[-.50, .78], [-.50, 1.035], [-.66, 1.03], [-.86, .93], [-.86, .80]];
// The tall intake behind the door, under the quarter window, open to the front; the long scoop ahead of the rear
// wheel, deepest at its rear end.
const UPPER_INTAKE = [[-.49, .60], [-.49, .765], [-.68, .765], [-.68, .62]];
const LOWER_INTAKE = [[-.30, .345], [-.79, .40], [-.79, .27], [-.55, .27]];
// Five upright vents behind each rear wheel.
const VENTS = Array.from({ length: 5 }, (_, i) => {
  const z = -1.885 - i * .048;
  return [[z, .55], [z, .75], [z - .022, .75], [z - .022, .55]];
});
// The windscreen and the slatted engine cover in plan, as [z, x].
const SCREEN = [[.82, .70], [.82, -.70], [.17, -.55], [.17, .55]];
const COVER = [[-.66, .50], [-.66, -.50], [-1.71, -.60], [-1.71, .60]];
const COVER_SLOTS = Array.from({ length: 5 }, (_, i) => {
  const z = -.80 - i * .17;
  return [[z, .05], [z, .43 + i * .02], [z - .075, .43 + i * .02], [z - .075, .05]];
});
// The front: the lid's shut line, the closed lamp covers on the wings' fronts, the two ducts in the lid.
const LID = [[.90, .62], [.90, -.62], [2.02, -.66], [2.02, .66]];
const LAMP_COVER = [[1.72, .52], [1.72, .79], [1.95, .78], [1.95, .52]];
const DUCT = [[1.56, .25], [1.36, .325], [1.36, .175]];
// On the nose's sloping face, as [x, y]: the lamp clusters (clear inside, amber outside); in the bumper below the strip,
// the wide grille and an opening each side; on the tail, the black mesh band and the bumper's reflectors.
const LAMP = [[.45, .368], [.61, .368], [.61, .44], [.45, .44]];
const AMBER = [[.625, .368], [.80, .368], [.80, .44], [.625, .44]];
// The dark recess the lamps sit in, under the lid's front edge.
const LAMP_RECESS = [[.40, .356], [.84, .356], [.84, .452], [.40, .452]];
const GRILLE = [[-.46, .13], [.46, .13], [.49, .195], [.46, .26], [-.46, .26], [-.49, .195]];
const SIDE_OPENING = [[.60, .13], [.76, .13], [.76, .26], [.60, .26]];
const BAND = [[-.86, .48], [.86, .48], [.88, .50], [.88, .70], [.86, .72], [-.86, .72], [-.88, .70], [-.88, .50]];
const REFLECTOR = [[.67, .26], [.82, .26], [.82, .33], [.67, .33]];
const EXHAUST_BOX = [[-.15, .19], [.15, .19], [.17, .21], [.17, .29], [.15, .31], [-.15, .31], [-.17, .29], [-.17, .21]];

const REGIONS = [
  ...SIDES.flatMap(s => [
    ...stripPieces().map(outline => region({ name: 'trim', outline, project: zy, applies: onSide(s) })),
    region({ name: 'glass', outline: DOOR_GLASS, project: zy, applies: onSide(s), frame: .014 }),
    region({ name: 'glass', outline: QUARTER_GLASS, project: zy, applies: onSide(s), frame: .014 }),
    ...VENTS.map(outline => region({ name: 'grille', outline, project: zy, applies: onSide(s) })),
    region({ name: null, outline: UPPER_INTAKE, project: zy, applies: onSide(s) }),
    region({ name: null, outline: LOWER_INTAKE, project: zy, applies: onSide(s) }),
    region({ name: 'paint', outline: mirrorX(LAMP_COVER, s), project: zx, applies: onTop, frame: .005 }),
    region({ name: 'grille', outline: mirrorX(DUCT, s), project: zx, applies: onTop }),
    region({ name: 'lamp', outline: LAMP.map(([x, y]) => [x * s, y]), project: xy, applies: f => onNoseFace(f) && f.x * s > 0, frame: .01 }),
    region({ name: 'indicator', outline: AMBER.map(([x, y]) => [x * s, y]), project: xy, applies: f => onNoseFace(f) && f.x * s > 0, frame: .01 }),
    region({ name: 'grille', outline: LAMP_RECESS.map(([x, y]) => [x * s, y]), project: xy, applies: f => onNoseFace(f) && f.x * s > 0 }),
    region({ name: 'grille', outline: SIDE_OPENING.map(([x, y]) => [x * s, y]), project: xy, applies: onFront }),
    region({ name: 'reflector', outline: REFLECTOR.map(([x, y]) => [x * s, y]), project: xy, applies: onTail }),
  ]),
  region({ name: 'glass', outline: SCREEN, project: zx, applies: onTop, frame: .03 }),
  // The first region that claims a face wins: the cover's slots before the cover.
  ...SIDES.flatMap(s => COVER_SLOTS.map(outline => region({ name: 'grille', outline: mirrorX(outline, s), project: zx, applies: onTop }))),
  region({ name: 'cover', outline: COVER, project: zx, applies: onTop, frame: .02 }),
  region({ name: 'paint', outline: LID, project: zx, applies: onTop, frame: .004 }),
  region({ name: 'grille', outline: GRILLE, project: xy, applies: onFront }),
  region({ name: 'trim', outline: [[-.9, .296], [.9, .296], [.9, .318], [-.9, .318]], project: xy, applies: f => onFront(f) || onNoseFace(f) }),
  region({ name: 'trim', outline: [[-.99, .451], [.99, .451], [.99, .473], [-.99, .473]], project: xy, applies: onTail }),
  region({ name: null, outline: BAND, project: xy, applies: onTail }),
  region({ name: null, outline: EXHAUST_BOX, project: xy, applies: onTail }),
];

export function createFalconeF42Vehicle({ key = 'falcone_f42', color = 0xc81d11, accent = 0xf2c200 } = {}) {
  const vehicle = new THREE.Group(); vehicle.name = key;
  const m = materials(color, accent), data = vehicle.userData, b = batch(vehicle);
  m.paint.metalness = .3; m.paint.roughness = .27;
  m.glass.color.setHex(0x16201f); m.glass.opacity = .82;
  m.carbon.color.setHex(0x101315);
  const grille = new THREE.MeshStandardMaterial({ name: 'Grille mesh', color: 0x0a0b0c, roughness: .9, metalness: 0 });
  const cover = new THREE.MeshPhysicalMaterial({ name: 'Slatted engine cover glass', color: 0x7f888b, metalness: .3, roughness: .12,
    clearcoat: 1, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide });
  // Named as every car's headlamps are, so the night lighting finds them and lights them.
  const lamp = new THREE.MeshPhysicalMaterial({ name: 'Headlamp lenses', color: 0xd9dfdc, emissive: 0x6d7774, emissiveIntensity: .25, roughness: .1, clearcoat: 1 });
  const indicator = new THREE.MeshStandardMaterial({ name: 'Indicator lenses', color: 0xe0862a, emissive: 0x6b3008, roughness: .25 });
  const reflector = new THREE.MeshStandardMaterial({ name: 'Rear reflectors', color: 0x9b1712, emissive: 0x3a0503, roughness: .3 });
  const lining = new THREE.MeshStandardMaterial({ name: 'Cabin lining', color: 0x2a2c2f, roughness: .9 });
  const silver = new THREE.MeshStandardMaterial({ name: 'Wheel silver', color: 0xd9dcdd, metalness: .6, roughness: .3 });
  Object.assign(data, {
    paint: m.paint, originalColor: m.paint.color.clone(), wheels: [], wheelPivots: [],
    brakeLights: [], boostFlames: [], damageMeshes: [], size: { ...FALCONE_F42_DIMENSIONS }, classicKey: key,
    // The shared projector's side-window centre (canonical y 1.275) lands mid-pane at .90 m; the screens' centres at
    // z .50 and -1.19.
    damageSpace: { scale: [.975, .705, .947], offset: [0, 0, 0], frontGlassZ: .50, rearGlassZ: -1.19 },
  });

  const { groups } = loftSkin({
    stations: STATIONS, wheels: WHEELS, wellInner: .52, step: .025, regions: REGIONS, creases: CREASES,
    classify: face => skinMaterial(face),
  });
  const named = { paint: m.paint, glass: m.glass, cover, trim: m.carbon, under: m.carbon, liner: m.carbon, grille, lamp, indicator, reflector };
  pockets(b, grille, groups);
  for (const [name, geometry] of groups) { b.add(geometry, named[name]); geometry.dispose(); }
  // The cabin's lining below the windows and under the roof, so no view through the glass runs out of the car.
  const cabin = STATIONS.filter(s => s[0] >= -.95 && s[0] <= .95).map(([z, base, wS, yS, wM, yM, wB, yB, wT, yT, yC]) =>
    [z, base + .03, wS - .04, yS + .01, wM - .045, yM, wB - .045, yB - .01, wT - .04, yT - .03, Math.min(yC, yT + .06) - .035]);
  const inner = loftSkin({ stations: cabin, wellInner: .5, step: .07, inward: true,
    classify: face => face.cap ? (face.y < .7 ? 'lining' : null) : face.column < C(3) || face.z > -.62 && face.z < .15 ? 'lining' : null });
  for (const [, geometry] of inner.groups) { b.add(geometry, lining); geometry.dispose(); }

  // Two seats; the driver on the left.
  cockpit(vehicle, b, m, [.33, -.075, -.08], .80);
  // The engine under the slatted cover.
  b.box(m.carbon, [1.1, .26, .95], [0, .70, -1.22], [0, 0, 0], .03);
  for (const side of SIDES) {
    // A small mirror on a stalk at the door's front top corner.
    b.tube(m.paint, [[side * .845, .76, .62], [side * .90, .80, .61], [side * .935, .835, .60]], .012, 8);
    b.box(m.paint, [.07, .06, .12], [side * .95, .845, .59], [0, side * -.12, 0], .026);
    b.box(m.carbon, [.006, .045, .09], [side * .985, .845, .585], [0, side * -.12, 0], .004);
  }
  wing(b, m);
  tail(vehicle, b, m, indicator);
  for (const [axle, front] of [[FRONT, true], [REAR, false]]) for (const side of SIDES) {
    const { spin, caliper, radius } = roadWheel(m, { tyre: axle.tyre, side, spokes: 5, rimMaterial: silver });
    const pivot = new THREE.Group();
    pivot.name = `${front ? 'Front' : 'Rear'} wheel ${side > 0 ? 'left' : 'right'}`;
    pivot.position.set(side * axle.track, radius, axle.z);
    pivot.userData = { front, restPosition: pivot.position.clone(), radius };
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

// Pockets behind the holes: the two intakes on each side (found on the skin as drawn), the tail's mesh band and the
// exhaust's surround.
function pockets(b, grille, groups) {
  const skins = [...groups.values()].map(geometry => new THREE.Mesh(geometry)), ray = new THREE.Raycaster();
  const add = ({ walls, back }) => { b.add(walls, grille); b.add(back, grille); walls.dispose(); back.dispose(); };
  for (const s of SIDES) for (const [outline, depth] of [[UPPER_INTAKE, .16], [LOWER_INTAKE, .10]]) {
    const middle = [0, 1].map(k => outline.reduce((sum, point) => sum + point[k], 0) / outline.length);
    const surface = (z, y) => {
      const dz = z - middle[0], dy = y - middle[1], d = Math.hypot(dz, dy) || 1;
      ray.set(new THREE.Vector3(s * 3, y + dy / d * .006, z + dz / d * .006), new THREE.Vector3(-s, 0, 0));
      const hit = ray.intersectObjects(skins, false)[0];
      return hit ? hit.point.x : s * .9;
    };
    add(pocket({ outline, place: (z, y, x) => [x, y, z], surface, depth, inward: -s }));
  }
  add(pocket({ outline: BAND, place: (x, y, z) => [x, y, z], surface: () => TAIL_SKIN, depth: .10, inward: 1 }));
  add(pocket({ outline: EXHAUST_BOX, place: (x, y, z) => [x, y, z], surface: () => TAIL_SKIN, depth: .06, inward: 1, steps: 2 }));
}

// The wing: a plank right across the tail on two fins that rise out of the rear haunches, as in the side and rear
// pictures.
function wing(b, m) {
  for (const side of SIDES) {
    const fin = new THREE.Shape([[-1.70, .80], [-1.93, 1.10], [-2.165, 1.105], [-2.165, .80]].map(([z, y]) => new THREE.Vector2(z, y)));
    const geometry = new THREE.ExtrudeGeometry(fin, { depth: .05, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 2, steps: 1 });
    geometry.rotateY(-Math.PI / 2).translate(side * .84 + .025, 0, 0);
    b.add(geometry, m.paint); geometry.dispose();
  }
  b.box(m.paint, [1.78, .032, .27], [0, 1.104, -2.035], [-.035, 0, 0], .012);
  b.box(m.paint, [1.78, .03, .012], [0, 1.124, -2.166], [0, 0, 0], .004);
}

// The tail: four round lamps standing back in the mesh band (red inside, amber outside), a plate on the band, the
// exhaust's three tips in their surround, and a dark diffuser under the bumper.
function tail(vehicle, b, m, indicator) {
  const z = TAIL_SKIN;
  b.box(m.plate, [.40, .10, .008], [0, .59, z + .03], [0, 0, 0], .004);
  for (const side of SIDES) for (const [x, lens] of [[.55, m.brake], [.74, indicator]]) {
    cylinder(b, m.carbon, .092, .08, [side * x, .60, z + .05], [Math.PI / 2, 0, 0], 28);
    cylinder(b, lens, .082, .01, [side * x, .60, z + .006], [Math.PI / 2, 0, 0], 28);
    const ring = new THREE.TorusGeometry(.086, .006, 6, 28); b.add(ring, m.carbon, [side * x, .60, z + .004]); ring.dispose();
  }
  const tip = TAIL + .115;
  exhaust(vehicle, b, m, [[-.09, .25, tip], [.09, .25, tip]], .042);
  cylinder(b, m.alloy, .036, .18, [0, .25, tip], [Math.PI / 2, 0, 0]);
  cylinder(b, m.exhaust, .028, .015, [0, .25, tip - .096], [Math.PI / 2, 0, 0]);
  b.box(m.carbon, [1.3, .04, .30], [0, .165, z + .15], [0, 0, 0], .012);
}

// Shut lines fitted to the skin as drawn: the door's front and rear edges and its foot.
function shutLines(vehicle, m) {
  vehicle.updateMatrixWorld(true);
  const skins = vehicle.userData.damageMeshes.filter(({ mesh }) => mesh.material === m.paint).map(({ mesh }) => mesh);
  const b = batch(vehicle), ray = new THREE.Raycaster();
  for (const side of SIDES) for (const points of [
    [[.74, .73], [.70, .40], [.67, .14]],
    [[-.44, .73], [-.46, .40], [-.40, .14]],
    [[.67, .14], [-.40, .14]],
  ]) {
    const seam = [];
    for (let segment = 0; segment < points.length - 1; segment++) for (let j = 0; j <= 8; j++) {
      const t = j / 8, z = THREE.MathUtils.lerp(points[segment][0], points[segment + 1][0], t), y = THREE.MathUtils.lerp(points[segment][1], points[segment + 1][1], t);
      ray.set(new THREE.Vector3(side * 3, y, z), new THREE.Vector3(-side, 0, 0));
      const hit = ray.intersectObjects(skins, false)[0];
      if (hit && Math.abs(hit.point.x) > .8) seam.push([hit.point.x + side * .003, y, z]);
    }
    if (seam.length > 1) b.tube(m.carbon, seam, .0035, seam.length * 2);
  }
  b.finish(vehicle.userData);
}
