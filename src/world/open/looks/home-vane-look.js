// HOME-VANE-LOOK. Reads story state and poses only; never owns a clock, save or rule.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createScrapWear, scrapNoise} from '../../scrap-look.js';
import {vaneStanding} from '../content/home-vane.js';
import {vanePlace} from '../home-vane-rule.js';
import {gateOf, newsBoardSpot} from '../home-rule.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';

// Pressed panel returns: a shallow recessed centre and narrow rolled perimeter.
// Generated in Node as well as the browser, with no downloaded runtime texture.
function pressedSeams() {
  const size = 256, data = new Uint8Array(size * size * 4);
  const height = (x, y) => {
    const edge = Math.min(x, y, size - 1 - x, size - 1 - y);
    return .5 + .5 * Math.tanh((edge - 10) / 1.8);
  };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = new THREE.Vector3((height(x - 1, y) - height(x + 1, y)) * 1.7,
      (height(x, y + 1) - height(x, y - 1)) * 1.7, 1).normalize();
    const i = (y * size + x) * 4;
    data[i] = (n.x * .5 + .5) * 255; data[i + 1] = (n.y * .5 + .5) * 255;
    data[i + 2] = (n.z * .5 + .5) * 255; data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}

export function createHomeVaneLook() {
  const group = new THREE.Group(); group.name = 'home-vane';
  const geometries = new Set(), materials = new Set(), textures = new Set(), instances = [];
  const material = (color, extra = {}) => {
    const surface = new THREE.MeshStandardMaterial({color, roughness: .48, ...extra});
    materials.add(surface); return surface;
  };
  const seam = pressedSeams(); textures.add(seam);
  const wear = createScrapWear({dust: 0x88745a, dustTop: .55, paint: .025});
  const white = wear.apply(material(0xecece4, {normalMap: seam, normalScale: new THREE.Vector2(.55, .55), roughness: .32}));
  const trim = wear.apply(material(0x285854, {roughness: .35, metalness: .12}));
  const steel = material(0x737a78, {roughness: .42, metalness: .4});
  const dark = material(0x202c2c), cream = material(0xe9dec0), wood = wear.apply(material(0x817058, {roughness: .95}));
  const grain = new Uint8Array(128 * 128 * 4), noise = scrapNoise().image.data;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const i = (y * 128 + x) * 4;
    const shade = .65 + noise[(y * 128 + Math.floor(x / 8)) * 4 + 1] / 255 * .5;
    for (let c = 0; c < 3; c++) grain[i + c] = [154, 133, 102][c] * shade;
    grain[i + 3] = 255;
  }
  const woodMap = new THREE.DataTexture(grain, 128, 128);
  woodMap.colorSpace = THREE.SRGBColorSpace; woodMap.needsUpdate = true;
  woodMap.magFilter = THREE.LinearFilter; woodMap.minFilter = THREE.LinearMipmapLinearFilter; woodMap.generateMipmaps = true;
  textures.add(woodMap); wood.color.setHex(0xffffff); wood.map = woodMap;
  const glass = material(0xe1f2ef, {transparent: true, opacity: .2, roughness: .12, metalness: .18, depthWrite: false});
  const water = material(0xc5ddd8, {transparent: true, opacity: .18, roughness: .12, depthWrite: false});
  const cap = material(0x26645c, {roughness: .35});
  function mesh(parent, geometry, surface, x, y, z, name) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, surface);
    object.name = name; object.position.set(x, y, z); object.castShadow = object.receiveShadow = true;
    parent.add(object); return object;
  }
  function rounded(w, h, d, radius = .035) {
    return new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w / 3, h / 3, d / 3));
  }
  const panel = (p, w, h, d, m, x, y, z, name, radius) => mesh(p, rounded(w, h, d, radius), m, x, y, z, name);
  function batch(parent, shapes, surface, name) {
    const geometry = mergeGeometries(shapes, false); shapes.forEach(part => part.dispose());
    return mesh(parent, geometry, surface, 0, 0, 0, name);
  }
  const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  function lettering(lines, paper = false, small = false) {
    if (typeof document === 'undefined') return material(paper ? 0xf0e5c9 : 0xf1f0e7);
    const canvas = document.createElement('canvas'); canvas.width = paper ? 512 : 1024; canvas.height = paper ? 640 : 224;
    const c = canvas.getContext('2d'), w = 1024, h = paper ? 1280 : 224;
    if (paper) c.scale(.5, .5);
    c.fillStyle = paper ? '#efe4c8' : '#eceee5'; c.fillRect(0, 0, w, h);
    const noise = scrapNoise().image.data;
    // Paper fibres and enamel's faint orange-peel grain, well below the ink contrast.
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const n = noise[(((y % 128) * 128 + x % 128) * 4) + 1];
      c.fillStyle = `rgba(90,76,51,${n / 255 * (paper ? .075 : .025)})`; c.fillRect(x, y, 1, paper ? 3 : 1);
    }
    c.strokeStyle = paper ? '#b9aa88' : '#647e73'; c.lineWidth = paper ? 2 : 3;
    c.strokeRect(24, 20, w - 48, h - 40);
    c.fillStyle = '#234b46'; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach((line, i) => {
      c.font = paper ? `${small ? 74 : 62}px "Segoe Script", "Brush Script MT", cursive` : `${i ? 54 : 66}px Georgia, serif`;
      c.fillText(line, w / 2, paper ? h * .27 + i * 140 : (i ? 158 : 72), w - (paper ? 130 : 75));
    });
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
    textures.add(texture); return material(0xffffff, {map: texture, roughness: paper ? .88 : .4});
  }

  const kiosk = new THREE.Group(); kiosk.name = 'home-vane-kiosk'; group.add(kiosk);
  panel(kiosk, 3.2, .18, 2.4, trim, 0, .09, 0, 'kiosk-floor');
  // Hollow construction: no solid block filling the serving bay.
  panel(kiosk, 3.12, 1.02, .13, white, 0, .68, 1.12, 'kiosk-counter-base');
  for (const side of [-1, 1]) {
    panel(kiosk, 1.43, .78, .018, steel, side * .745, .68, 1.192, 'pressed-panel-reveal');
    panel(kiosk, 1.416, .766, .028, white, side * .745, .68, 1.205, 'pressed-enamel-panel');
  }
  panel(kiosk, 3.1, 2.25, .13, white, 0, 1.36, -1.13, 'kiosk-back');
  for (const side of [-1, 1]) panel(kiosk, .16, 2.3, 2.4, white, side * 1.52, 1.35, 0, 'kiosk-side', .052);
  panel(kiosk, 3.35, .09, .48, trim, 0, 1.22, 1.12, 'kiosk-counter');
  panel(kiosk, 3.48, .22, 2.65, white, 0, 2.5, 0, 'kiosk-roof', .07);
  panel(kiosk, 3.38, .055, 2.55, trim, 0, 2.385, 0, 'kiosk-trim-band');
  const signMaterial = lettering(['PURE. SAFE. YOURS.', 'VANE WATER']);
  signMaterial.emissive.setHex(0xe6e4ce); signMaterial.emissiveMap = signMaterial.map;
  panel(kiosk, 2.96, .38, .08, signMaterial, 0, 2.19, 1.21, 'kiosk-sign');
  // Actual trim returns and separate side access door, with a narrow gasket reveal.
  panel(kiosk, .018, 1.98, .91, dark, -1.609, 1.2, -.23, 'kiosk-door-gasket');
  panel(kiosk, .025, 1.93, .86, white, -1.624, 1.2, -.23, 'kiosk-side-door');
  panel(kiosk, .06, .16, .035, steel, -1.65, 1.26, .06, 'kiosk-door-handle');
  const railParts = [-1, 1].map(side => block(.055, .8, .065, side * 1.4, 1.63, 1.22));
  batch(kiosk, railParts, steel, 'shutter-guides');
  panel(kiosk, 2.78, .12, .16, steel, 0, 2.04, 1.11, 'shutter-roll');
  const shutter = new THREE.Group(); shutter.name = 'kiosk-closed-shutter'; kiosk.add(shutter);
  const slats = [];
  for (let i = 0; i < 15; i++) slats.push(rounded(2.76, .057, .045, .012).translate(0, 1.27 + i * .05, 1.2));
  batch(shutter, slats, steel, 'shutter-slats');
  panel(shutter, 2.8, .045, .06, trim, 0, 1.245, 1.23, 'shutter-bottom-bar');
  mesh(shutter, new THREE.TorusGeometry(.034, .009, 5, 10, Math.PI), steel, .06, 1.26, 1.405, 'padlock-shackle');
  panel(shutter, .072, .08, .035, material(0x847855, {metalness: .45}), .06, 1.21, 1.405, 'shutter-padlock');

  panel(shutter, .025, .11, .026, steel, .06, 1.31, 1.39, 'padlock-hasp');
  panel(shutter, .025, .018, .19, steel, .06, 1.356, 1.305, 'padlock-hasp-return');

  const fridge = new THREE.Group(); fridge.name = 'kiosk-fridge'; kiosk.add(fridge);
  panel(fridge, 1.1, .96, .54, dark, .65, 1.57, .25, 'fridge-cabinet');
  panel(fridge, .96, .8, .02, cream, .65, 1.59, .53, 'fridge-back');
  const shelfParts = [1.24, 1.61].map(y => block(.96, .025, .36, .65, y, .74));
  batch(fridge, shelfParts, steel, 'fridge-shelves');
  const bottleProfile = [[0, 0], [.052, 0], [.068, .018], [.071, .055], [.069, .235], [.063, .261], [.031, .298], [.029, .34], [0, .34]];
  const bottleGeometry = new THREE.LatheGeometry(bottleProfile.map(p => new THREE.Vector2(...p)), 12);
  const liquidGeometry = new THREE.LatheGeometry([[0, .018], [.055, .018], [.061, .035], [.061, .224], [0, .224]].map(p => new THREE.Vector2(...p)), 12);
  const capGeometry = new THREE.CylinderGeometry(.033, .033, .025, 12).translate(0, .337, 0);
  // Leave room below the next shelf, including the cap. All stocked and carried bottles share this size.
  for (const geometry of [bottleGeometry, liquidGeometry, capGeometry]) geometry.scale(1, .93, 1);
  const bottleParts = [[bottleGeometry, glass, 'bottle-glass'], [liquidGeometry, water, 'clear-water'], [capGeometry, cap, 'bottle-cap']];
  bottleParts.forEach(([geometry]) => geometries.add(geometry));
  function bottles(parent, positions, name) {
    const root = new THREE.Group(); root.name = name; parent.add(root);
    for (const [geometry, surface, part] of bottleParts) {
      const instance = new THREE.InstancedMesh(geometry, surface, positions.length); instance.name = part;
      instances.push(instance);
      positions.forEach(([x, y, z], i) => instance.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z)));
      instance.instanceMatrix.needsUpdate = true; instance.castShadow = false; root.add(instance);
    }
    return root;
  }
  const stock = bottles(fridge, [1.265, 1.635].flatMap(y => [.3, .53, .76, .99].map(x => [x, y, .77])), 'fridge-bottles');
  panel(fridge, 1, .82, .012, glass, .65, 1.59, .94, 'fridge-glass-door');
  batch(fridge, [block(.035, .85, .035, .14, 1.59, .96), block(.035, .85, .035, 1.16, 1.59, .96),
    block(1.05, .035, .035, .65, 2.01, .96), block(1.05, .035, .035, .65, 1.17, .96)], steel, 'fridge-door-frame');
  panel(fridge, .027, .22, .04, steel, .2, 1.58, .99, 'fridge-handle');
  const lampMaterial = material(0xe6e2cf, {emissive: 0xffefcd, emissiveIntensity: 1.4});
  panel(kiosk, .72, .05, .13, lampMaterial, -.38, 2.38, 1.13, 'kiosk-lamp');
  panel(kiosk, .8, .045, .23, trim, -.38, 2.43, 1.12, 'kiosk-lamp-hood');
  const solar = panel(kiosk, .86, .035, .62, material(0x233b48, {metalness: .28, roughness: .3}), .5, 2.64, -.24, 'kiosk-solar-panel');
  solar.rotation.x = .15;
  const cells = [];
  for (let i = 0; i < 5; i++) cells.push(block(.008, .008, .6, -.4 + i * .2, .0215, 0));
  batch(solar, cells, steel, 'solar-cell-lines');
  // Noise is shared with the tin wear. A thin, irregular deposit on the leading roof edge.
  const dustMaterial = material(0xa3957a, {alphaMap: scrapNoise(), transparent: true, opacity: .34, depthWrite: false, roughness: 1});
  const roofDeposit = new THREE.PlaneGeometry(3.25, 1, 24, 8), roofPoints = roofDeposit.attributes.position;
  for (let i = 0; i < roofPoints.count; i++) {
    const angle = (.5 - roofPoints.getY(i)) * Math.PI / 2;
    roofPoints.setXYZ(i, roofPoints.getX(i), 2.54 + .073 * Math.cos(angle), 1.255 + .073 * Math.sin(angle));
  }
  roofDeposit.computeVertexNormals();
  const roofDust = mesh(kiosk, roofDeposit, dustMaterial, 0, 0, 0, 'roof-edge-dust');
  roofDust.castShadow = false;
  function depositMask(radial) {
    const data = new Uint8Array(128 * 128 * 4);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const i = (y * 128 + x) * 4, u = x / 127, v = y / 127;
      const edge = radial ? 1 - Math.hypot((u - .5) * 2, (v - .5) * 2) : Math.min(v, u * 8, (1 - u) * 8);
      const fade = THREE.MathUtils.smoothstep(edge + (noise[i] / 255 - .5) * .25, 0, radial ? .35 : .85);
      data[i] = data[i + 1] = data[i + 2] = 255 * fade; data[i + 3] = 255;
    }
    const texture = new THREE.DataTexture(data, 128, 128);
    texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true; texture.needsUpdate = true; textures.add(texture); return texture;
  }
  // Shallow wind-blown wedges meet the plinth, with irregular toes instead of a painted border.
  const bankParts = [];
  for (const [length, x, z, yaw] of [[3.3, 0, 1.22, 0], [3.3, 0, -1.22, Math.PI],
    [2.44, 1.62, 0, Math.PI / 2], [2.44, -1.62, 0, -Math.PI / 2]]) {
    const g = new THREE.PlaneGeometry(length, 1, 32, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const along = p.getX(i), t = .5 - p.getY(i);
      const n = noise[((Math.floor((along / length + .5) * 110) + 128 * 37) * 4)];
      const amount = .55 + n / 255;
      p.setXYZ(i, along, -.008 + .12 * amount * (1 - t) ** 2, t * .25 * amount);
    }
    g.computeVertexNormals(); g.rotateY(yaw).translate(x, 0, z); bankParts.push(g);
  }
  const dustMask = depositMask(false); dustMaterial.alphaMap = dustMask;
  const bankMaterial = material(0x40372d, {roughness: 1, bumpMap: scrapNoise(), bumpScale: .008,
    alphaMap: dustMask, transparent: true, depthWrite: false});
  const footDust = batch(kiosk, bankParts, bankMaterial, 'kiosk-foot-dust');
  footDust.castShadow = false;
  const pallet = new THREE.Group(); pallet.name = 'shrink-wrapped-bottles'; kiosk.add(pallet);
  pallet.position.set(2.13, 0, -.2);
  batch(pallet, [-.3, 0, .3].map(x => block(.13, .12, .75, x, .06, 0)).concat(
    [-.3, -.15, 0, .15, .3].map(z => block(.86, .045, .11, 0, .145, z))), wood, 'bottle-pallet');
  const palletStock = bottles(pallet, [-.25, 0, .25].flatMap(x => [-.23, 0, .23].map(z => [x, .17, z])), 'pallet-stock');
  const wrap = panel(pallet, .72, .35, .69, material(0xe4eeea, {transparent: true, opacity: .16, roughness: .23, depthWrite: false}), 0, .35, 0, 'shrink-wrap', .06);
  const folds = [];
  for (let i = 0; i < 6; i++) folds.push(block(.73, .003, .004, 0, .23 + i * .037, .349));
  const wrapFolds = batch(pallet, folds, glass, 'wrap-stretched-folds');

  const rubble = new THREE.Group(); rubble.name = 'vane-kiosk-torn'; group.add(rubble);
  const wreckWear = createScrapWear({dust: 0x88745a, dustTop: .5, paint: .17});
  const wreckWhite = wreckWear.apply(material(0xdbdcd3, {side: THREE.DoubleSide, roughness: .6, normalMap: seam}));
  const wreckSteel = wreckWear.apply(material(0x58605d, {roughness: .72, metalness: .35}));
  // Each panel retains its folded return, thickness and pressed centre after buckling.
  const wreckPanels = [
    [1.8, 1.1, -.65, .24, .28, -1.43, .05, -.3],
    [1.43, .95, .45, .49, .38, -1.05, -.2, .54],
    [1.65, 1.05, -.63, .68, -.12, -.68, .24, -.52],
    [1.43, .78, .28, .83, .12, -1.24, .1, .27],
  ];
  for (const [i, [w, h, x, y, z, rx, ry, rz]] of wreckPanels.entries()) {
    const bent = new THREE.Group(); bent.position.set(x, y, z); bent.rotation.set(rx, ry, rz); rubble.add(bent);
    const buckle = g => {
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const u = p.getX(j), v = p.getY(j);
        p.setZ(j, p.getZ(j) + .28 * Math.abs(u + .12) + .06 * Math.sin(v * 5 + i));
      }
      g.computeVertexNormals(); return g;
    };
    mesh(bent, buckle(rounded(w, h, .085, .025)), wreckSteel, 0, 0, 0, 'bent-panel-return');
    mesh(bent, buckle(rounded(w - .045, h - .045, .045, .018)), wreckWhite, 0, 0, .038, 'bent-enamel-panel');
  }
  // A full roof slab propped on its rear edge makes the pile's depth legible from the road.
  const wreckRoof = new THREE.Group(); wreckRoof.position.set(.12, .88, -.8);
  wreckRoof.rotation.set(-.62, .1, -.08); rubble.add(wreckRoof);
  panel(wreckRoof, 3.48, .22, 2.65, wreckWhite, 0, 0, 0, 'kiosk-roof-tipped', .07);
  panel(wreckRoof, 3.38, .055, 2.55, trim, 0, -.12, 0, 'fallen-roof-trim');
  const rails = [];
  function beam(a, b) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start);
    const g = new THREE.BoxGeometry(.065, direction.length(), .065);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    g.translate(...start.add(end).multiplyScalar(.5).toArray()); rails.push(g);
  }
  for (const points of [
    [[-1.48, .06, .8], [-1.4, 1.25, .45], [-.97, 1.75, .22]],
    [[1.4, .06, -.7], [1.6, 1.15, -.45], [1.13, 1.54, -.16]],
    [[-1.48, .08, .8], [.2, .16, 1.04], [1.65, .42, .65]],
    [[-1.4, 1.25, .45], [-.5, 1.38, .1], [.3, 1.15, -.15]],
  ]) for (let i = 1; i < points.length; i++) beam(points[i - 1], points[i]);
  batch(rubble, rails, wreckSteel, 'kiosk-bent-frame');
  const fallenSign = panel(rubble, 2.96, .5, .07, wreckSteel, -.2, .12, 1.37, 'kiosk-sign-face-down');
  fallenSign.rotation.set(Math.PI / 2, .04, -.18);
  // The snapped corner folds back, exposing a little of the original face; the rest faces the dirt.
  const signCorner = panel(rubble, .78, .26, .035, lettering(['', 'VANE']), -1.26, .2, 1.32, 'kiosk-sign-bent-corner');
  signCorner.rotation.set(-.92, .1, -.18);
  const fallenFridge = new THREE.Group(); fallenFridge.name = 'kiosk-fridge-on-side';
  fallenFridge.position.set(1.82, .56, .47); fallenFridge.rotation.set(0, -.28, Math.PI / 2); rubble.add(fallenFridge);
  panel(fallenFridge, 1.1, .96, .54, dark, 0, 0, 0, 'fallen-fridge-cabinet');
  panel(fallenFridge, .96, .8, .025, cream, 0, 0, .285, 'fallen-fridge-liner');
  batch(fallenFridge, [-.36, 0, .36].map(y => block(.96, .025, .35, 0, y, .46)), steel, 'fallen-fridge-shelves');
  batch(fallenFridge, [block(.035, .85, .035, -.51, 0, .6), block(.035, .85, .035, .51, 0, .6),
    block(1.05, .035, .035, 0, .42, .6), block(1.05, .035, .035, 0, -.42, .6)], wreckSteel, 'fallen-fridge-door-frame');
  const spilled = bottles(rubble, [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], 'spilled-vane-bottles');
  spilled.children.forEach(instance => {
    for (let i = 0; i < 5; i++) instance.setMatrixAt(i, new THREE.Matrix4().compose(
      new THREE.Vector3(.65 + i * .34, .08, 1.2 + .24 * Math.sin(i * 3.1)),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, i * 1.8)), new THREE.Vector3(1, 1, 1)));
    instance.instanceMatrix.needsUpdate = true;
  });
  const wetGeometry = new THREE.CircleGeometry(1, 40), wetPoints = wetGeometry.attributes.position;
  for (let i = 1; i < wetPoints.count; i++) {
    const radius = .9 + .12 * Math.sin(i * 2.7) + .06 * Math.cos(i * 1.3);
    wetPoints.setXYZ(i, wetPoints.getX(i) * radius * 1.6, wetPoints.getY(i) * radius * .85, 0);
  }
  // Damp soil darkens the existing land; a lit glossy overlay looked like a separate sheet.
  const wetMaterial = new THREE.MeshBasicMaterial({color: 0x070604, transparent: true, opacity: .76,
    alphaMap: depositMask(true), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1});
  materials.add(wetMaterial);
  const wet = mesh(rubble, wetGeometry, wetMaterial, 1.1, .022, 1.08, 'spilled-water-dark-ground');
  wet.rotation.x = -Math.PI / 2; wet.castShadow = false;
  const shards = [];
  for (let i = 0; i < 22; i++) {
    const shard = new THREE.TetrahedronGeometry(.025 + (i % 4) * .009);
    shard.scale(1, .2, 1.8).rotateY(i * 2.4).translate(1 + Math.sin(i * 4.2) * 1.2, .035, 1.1 + Math.cos(i * 2.1) * .55);
    shards.push(shard);
  }
  batch(rubble, shards, material(0xc8ded9, {roughness: .08, metalness: .3}), 'broken-bottle-glints');
  const carried = bottles(group, [[0, 0, 0]], 'vane-clear-bottle');

  const paper = new THREE.Group(); paper.name = 'vane-note'; group.add(paper);
  function sheet(parent, w, h, x, y, z, name, lines, small = false) {
    const g = new THREE.PlaneGeometry(w, h, 10, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w, v = p.getY(i) / h;
      p.setZ(i, .012 * u * u + .018 * Math.max(0, -v) ** 2 + .003 * Math.sin(u * 7 + v * 4));
    }
    g.computeVertexNormals();
    const root = new THREE.Group(); root.name = name; root.position.set(x, y, z); parent.add(root);
    mesh(root, g, lettering(lines, true, small), 0, 0, .002, name + '-ink');
    const back = material(0xd3c4a2, {side: THREE.BackSide, roughness: .95});
    mesh(root, g, back, 0, 0, -.001, name + '-paper-edge');
    return root;
  }
  const note = sheet(paper, .55, .7, 0, 1.5, .065, 'cream-card', ['What a capable', 'little ground.', 'I expect we shall', 'be neighbours.', 'V.']);
  const letter = sheet(paper, .55, .7, 0, 1.5, .065, 'vane-letter', ['How unfortunate', 'about the kiosk.', 'Accidents happen', 'to everybody.', 'V.']);
  mesh(paper, new THREE.SphereGeometry(.012, 8, 6), steel, 0, 1.81, .082, 'card-pin');
  const notice = sheet(paper, .32, .18, .72, 1.2, .065, 'no-buying-notice', ['Do not buy', 'her water.'], true);
  // Fixed hand offsets of the existing walker-3 surveyor; the people part owns his route.
  const crisp = new THREE.Group(); crisp.name = 'crisp-clipboard-and-tape'; group.add(crisp);
  panel(crisp, .23, .3, .012, material(0x817058, {roughness: .95}), .3, .82, .065, 'crisp-clipboard');
  sheet(crisp, .195, .25, .3, .82, .077, 'crisp-paper', ['Gate', 'Width _____', 'Boundary ___', 'M. Crisp']);
  panel(crisp, .085, .028, .018, steel, .3, .958, .095, 'clipboard-spring-clip');
  panel(crisp, .085, .075, .055, cap, -.3, .935, .06, 'measuring-tape-case');
  panel(crisp, .3, .012, .008, steel, -.44, .935, .085, 'measuring-tape');
  const marks = [];
  for (let i = 0; i < 15; i++) marks.push(block(.002, i % 5 ? .005 : .01, .001, -.58 + i * .019, .935, .09));
  batch(crisp, marks, dark, 'steel-tape-graduations');

  return {group, update(home, state, people, shift) {
    group.visible = !!home?.vane;
    if (!group.visible) return;
    const v = home.vane, at = vanePlace(home), closed = v.closed !== null && v.closed !== undefined;
    kiosk.visible = vaneStanding(home);
    kiosk.position.set(at.x, scablandsSurfaceHeightAt(at.x, at.z) + (shift?.(at.x, at.z) ?? 0), at.z);
    kiosk.rotation.y = at.yaw;
    shutter.visible = closed; stock.visible = palletStock.visible = wrap.visible = wrapFolds.visible = !closed;
    signMaterial.emissiveIntensity = closed ? 0 : .34;
    lampMaterial.emissiveIntensity = closed ? 0 : 1.4;
    wear.uniforms.uScrapDustTop.value = closed ? 1.05 : .55;
    dustMaterial.opacity = closed ? .68 : .34;
    footDust.scale.y = closed ? 1.5 : 1;
    wear.follow(kiosk);
    rubble.visible = v.torn !== null && v.torn !== undefined && home.raids?.sittings === v.torn;
    rubble.position.copy(kiosk.position); rubble.rotation.copy(kiosk.rotation); wreckWear.follow(rubble);
    const board = newsBoardSpot(gateOf(home), home);
    paper.visible = !!board && v.note.posted !== null;
    if (board) {
      paper.position.set(board.x, scablandsSurfaceHeightAt(board.x, board.z) + (shift?.(board.x, board.z) ?? 0), board.z);
      paper.rotation.y = board.yaw;
    }
    note.visible = !v.land; letter.visible = !!v.land;
    notice.visible = vaneStanding(home) && !closed && !v.noBuying;
    const person = people?.find(row => row.id === 'mr-crisp'); crisp.visible = !!person;
    if (person) {
      crisp.position.set(person.position.x, person.position.y + (shift?.(person.position.x, person.position.z) ?? 0), person.position.z);
      crisp.rotation.y = person.yaw;
    }
    carried.visible = v.bottle === 'carried' && !!state.vaneBottleAt;
    if (carried.visible) {
      const p = state.vaneBottleAt;
      carried.position.set(p.x + .3, (p.y ?? scablandsSurfaceHeightAt(p.x, p.z)) + .9 + (shift?.(p.x, p.z) ?? 0), p.z + .3);
    }
  }, dispose() {
    instances.forEach(m => m.dispose());
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    // scrapNoise belongs to the shared tin/effects cache, not this look.
  }};
}
