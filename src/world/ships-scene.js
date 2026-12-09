// The approved ship family, fitted to the open-land plates. Drawing never writes story state.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SHIPS, SHIPS_PLATES, SHIPS_LADDERS, SHIPS_LIGHTHOUSE, SHIPS_BOAT_START,
  SHIPS_BOAT_HOME, SHIPS_LOCKUP, LOCKUP_PARTS} from './ships-layout.js';
import {createScrapWear, scrapNoise} from './scrap-look.js';

export const SHIPS_ASSET = '/assets/models/wasteland/scablands/ships.glb';
const vector = p => new THREE.Vector3(p.x, p.y ?? 0, p.z);
const plain = name => name.replaceAll('_', ' ');
function find(root, name) {
  let found;
  root.traverse(node => { if (plain(node.name) === name) found = node; });
  if (!found) throw Error(`Deck Town art is missing ${name}`);
  return found;
}

// Flatten a family's nested transforms into its own metres before fitting it.
// Keep every photo material. Each instance owns its geometry and its materials.
function model(source, name, fit = () => {}, omit = () => false, removeTriangle = () => false) {
  const original = find(source, name), group = new THREE.Group(); group.name = name;
  source.updateMatrixWorld(true);
  const inverse = original.matrixWorld.clone().invert();
  original.traverse(node => {
    if (!node.isMesh || omit(node)) return;
    const geometry = node.geometry.clone().applyMatrix4(inverse.clone().multiply(node.matrixWorld));
    const positions = geometry.attributes.position;
    const index = geometry.index, indices = [];
    for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
      const ids = [0, 1, 2].map(j => index ? index.getX(i + j) : i + j);
      if (!removeTriangle(ids.map(j => new THREE.Vector3().fromBufferAttribute(positions, j)), node)) indices.push(...ids);
    }
    geometry.setIndex(indices);
    for (let i = 0; i < positions.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(positions, i);
      fit(p, node); positions.setXYZ(i, p.x, p.y, p.z);
    }
    geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, Array.isArray(node.material) ? node.material.map(m => m.clone()) : node.material.clone());
    mesh.name = node.name; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  });
  return group;
}
const hasAncestor = (node, text) => {
  const key = THREE.PropertyBinding.sanitizeNodeName(text);
  for (let p = node; p; p = p.parent) if (p.name.includes(key)) return true;
  return false;
};
const materialName = node => [].concat(node.material).map(m => m.name).join(' ');

function plateMesh(plate, material) {
  const [first] = plate.outline, shape = new THREE.Shape();
  plate.outline.forEach((p, i) => shape[i ? 'lineTo' : 'moveTo'](p.x - first.x, first.z - p.z));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {depth: .12, bevelEnabled: false});
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'Deck plate ' + plate.id;
  mesh.position.set(first.x, plate.y - .12, first.z); mesh.receiveShadow = true;
  mesh.userData.plate = plate.id;
  return mesh;
}

function ladderMesh(row, material) {
  const level = id => SHIPS_PLATES.find(p => p.id === id)?.y ?? (row.structure.endsWith('lighthouse') ? -.5 : -2);
  const from = vector(row.flightFoot ?? {...row.foot, y: level(row.from)}), to = vector({...row.top, y: level(row.to)});
  const group = new THREE.Group(); group.name = 'Deck ladder ' + row.id;
  const delta = to.clone().sub(from), length = delta.length();
  group.position.copy(from).lerp(to, .5);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  for (const x of [-.38, .38]) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, length, 8), material);
    mesh.position.x = x; group.add(mesh);
  }
  for (let y = .2; y < length; y += .3) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .84, 8), material);
    rung.rotation.z = Math.PI / 2; rung.position.y = y - length / 2; group.add(rung);
  }
  // Ladders are reached and climbed through the existing F interaction.
  group.userData.noSolid = true;
  if (!row.flightFoot) return group;

  // The first flight begins inside the lighthouse. Follow the stone entrance
  // step with a low handrail, so its grip can be reached from the sand.
  const entry = new THREE.Group();
  entry.name = group.name; entry.userData.noSolid = true;
  group.name += ' inner flight'; entry.add(group);
  const railX = row.foot.x + .45;
  const stations = [[row.foot.z, -.5], [row.foot.z - 2.55, -.025], [row.flightFoot.z, -.025]];
  let previous;
  function rail(a, b) {
    const axis = b.clone().sub(a);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(.042, .042, axis.length(), 8), material);
    mesh.name = 'Lighthouse stair handrail';
    mesh.position.copy(a).lerp(b, .5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    entry.add(mesh);
  }
  for (const [z, y] of stations) {
    const base = new THREE.Vector3(railX, y, z), grip = new THREE.Vector3(railX, y + .92, z);
    rail(base, grip);
    if (previous) rail(previous, grip);
    previous = grip;
  }
  return entry;
}

function piece(parent, geometry, material, position, name) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position); mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
  return mesh;
}

function ring(parent, radius, tube, material, position, name, horizontal = false) {
  const mesh = piece(parent, new THREE.TorusGeometry(radius, tube, 6, 48), material, position, name);
  if (horizontal) mesh.rotation.x = Math.PI / 2;
  return mesh;
}

// Glass steps and their brass cage remain separate from the tiny luminous bulb.
// The lens revolves with the shaft; the room's glazing and rail stay still.
function lampRoom(beam) {
  const room = new THREE.Group(); room.name = 'Deck Town lamp room fittings';
  room.position.set(SHIPS_LIGHTHOUSE.x, 26, SHIPS_LIGHTHOUSE.z);
  const wear = createScrapWear({paint: .55, dustTop: .5});
  const brass = wear.apply(new THREE.MeshStandardMaterial({color: 0x967544, metalness: .75, roughness: .43}));
  const dark = wear.apply(new THREE.MeshStandardMaterial({color: 0x333c39, metalness: .6, roughness: .72}));
  const glass = new THREE.MeshStandardMaterial({color: 0xa5c5b7, metalness: .15, roughness: .22,
    transparent: true, opacity: .27, side: THREE.DoubleSide, depthWrite: false,
    emissive: 0x9c6428, emissiveIntensity: .08});
  // One stepped circular optic points down local +X, where the beam begins.
  const lens = new THREE.Group(); lens.name = 'Fresnel lens and brass carriage'; beam.add(lens);
  for (let i = 1; i <= 11; i++) {
    const radius = i * .073;
    const profile = [[radius - .035, -.025], [radius + .035, -.025],
      [radius + .035, .035], [radius - .035, -.025]].map(([r, y]) => new THREE.Vector2(r, y));
    const prism = piece(lens, new THREE.LatheGeometry(profile, 64), glass,
      [.62 - i * .018, 0, 0], 'Stepped glass prism ' + i);
    prism.rotation.z = -Math.PI / 2;
  }
  for (const x of [-.5, .42]) {
    const rim = ring(lens, .87, .045, brass, [x, 0, 0], 'Brass lens rim'); rim.rotation.y = Math.PI / 2;
  }
  for (const y of [-.9, .9]) piece(lens, new THREE.BoxGeometry(1.1, .07, .12), brass, [0, y, 0], 'Lens yoke');
  piece(lens, new THREE.CylinderGeometry(.17, .26, .55, 16), brass, [0, -.99, 0], 'Turning bearing');
  piece(lens, new THREE.SphereGeometry(.18, 24, 16), new THREE.MeshBasicMaterial({color: 0xffd4a0,
    toneMapped: false, fog: false}), [0, 0, 0], 'Deck Town lighthouse lamp');
  piece(lens, new THREE.CylinderGeometry(.08, .12, .48, 12), brass, [0, -.38, 0], 'Bulb socket');
  // A dim glass drum lets the bulb show between the ribs without becoming a white disc.
  piece(lens, new THREE.CylinderGeometry(.64, .64, 1.35, 48, 1, true), glass, [0, 0, 0], 'Lens glass drum');
  for (let y = -.65; y <= .66; y += .13) ring(lens, .65, .025, glass, [0, y, 0], 'Horizontal glass prism', true);
  const dust = new THREE.MeshStandardMaterial({color: 0xc0af83, map: scrapNoise(), alphaMap: scrapNoise(),
    transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide, roughness: 1});
  const radius = 3.15;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, mid = a + Math.PI / 12;
    piece(room, new THREE.CylinderGeometry(.035, .035, 2, 8), dark,
      [Math.cos(a) * radius, -.05, Math.sin(a) * radius], 'Lamp room glazing bar');
    const pane = piece(room, new THREE.PlaneGeometry(1.59, 1.95), dust,
      [Math.cos(mid) * radius * .966, -.05, Math.sin(mid) * radius * .966], 'Dust on glazing');
    pane.rotation.y = Math.PI / 2 - mid;
  }
  for (const y of [-1, -.5]) ring(room, 3.17, .045, brass, [0, y, 0], 'Brass gallery rail', true);
  // The optic stands beyond the stair landing, inside a fixed solid guard.
  // Its rotating glass stays optical; the drawn guard keeps bodies outside it.
  piece(room, new THREE.CylinderGeometry(.28, .4, 1.05, 24), brass, [0, -1.475, 1.2], 'Lamp pedestal');
  for (const y of [-1.4, -.65]) ring(room, 1, .045, brass, [0, y, 1.2], 'Lens safety rail', true);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    piece(room, new THREE.CylinderGeometry(.04, .04, 1.35, 8), brass,
      [Math.cos(a), -1.325, 1.2 + Math.sin(a)], 'Lens guard post');
  }
  wear.follow(room);
  return room;
}

function lockupArt(steel) {
  const lockup = new THREE.Group(); lockup.name = 'Dome lockup'; lockup.position.copy(vector(SHIPS_LOCKUP));
  const wear = createScrapWear({paint: 1, dustTop: .65});
  const plate = wear.apply(new THREE.MeshStandardMaterial({color: 0x626c65, metalness: .2, roughness: .84}));
  const rust = wear.apply(new THREE.MeshStandardMaterial({color: 0x78523b, metalness: .15, roughness: .94}));
  for (const p of LOCKUP_PARTS) {
    piece(lockup, new THREE.BoxGeometry(p.w, p.h, p.d), p.steel ? steel : plate, [p.x, p.y, p.z], 'Lockup ' + p.id);
  }
  // Cut ship frames, with exposed flanges and closely spaced rivets.
  for (const x of [-1.8, -1.18, 1.18, 1.8]) {
    piece(lockup, new THREE.BoxGeometry(.12, 3.08, .13), rust, [x, 1.54, -.16], 'Bulkhead flange');
    for (let y = .16; y < 3; y += .24) piece(lockup, new THREE.SphereGeometry(.037, 8, 6), steel, [x, y, -.24], 'Rivet');
  }
  for (const z of [.5, 1.35, 2.15]) {
    piece(lockup, new THREE.BoxGeometry(3.85, .12, .12), rust, [0, 3.12, z], 'Cut deck frame');
    for (const x of [-1.86, 1.86]) piece(lockup, new THREE.BoxGeometry(.12, 3.1, .12), rust, [x, 1.55, z], 'Ship frame return');
  }
  for (const y of [.55, 2.25]) piece(lockup, new THREE.CylinderGeometry(.09, .09, .3, 12), rust, [-1.12, y, -.15], 'Hatch hinge');
  for (let i = 0; i < 13; i++) {
    const t = i / 12, x = -.48 + t * 1.3, y = 1.35 - .23 * Math.sin(t * Math.PI);
    const link = ring(lockup, .085, .024, steel, [x, y, -.27], 'Heavy chain link');
    link.scale.y = .7; link.rotation.y = i % 2 ? 1 : -.25;
  }
  ring(lockup, .13, .035, steel, [.33, 1.14, -.36], 'Padlock shackle');
  piece(lockup, new THREE.BoxGeometry(.31, .32, .14), rust, [.33, .94, -.36], 'Heavy padlock');
  piece(lockup, new THREE.CylinderGeometry(.025, .025, .012, 8), steel, [.33, .95, -.437], 'Keyhole').rotation.x = Math.PI / 2;
  // Salvage rests against the steel, with real matching collision from this same geometry.
  for (let i = 0; i < 4; i++) {
    const offcut = piece(lockup, new THREE.BoxGeometry(.55, 1.15 + i * .18, .065), i % 2 ? rust : plate,
      [-2.12 - i * .13, .6 + i * .06, .35 + i * .32], 'Leaning salvage plate'); offcut.rotation.z = -.35 - i * .06;
  }
  for (let i = 0; i < 3; i++) {
    const pipe = piece(lockup, new THREE.CylinderGeometry(.13, .13, 1.3, 12, 1, true), rust,
      [-2.4 - i * .2, .14, -.2], 'Salvaged pipe'); pipe.rotation.x = Math.PI / 2;
  }
  // Merge the repeated fittings by finish; the collision extractor sees exactly these surfaces.
  lockup.updateMatrixWorld(true);
  const batches = new Map();
  for (const mesh of [...lockup.children]) {
    mesh.updateMatrix();
    const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrix);
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(geometry); mesh.geometry.dispose(); lockup.remove(mesh);
  }
  for (const [material, geometries] of batches) {
    piece(lockup, mergeGeometries(geometries), material, [0, 0, 0], 'Bulkhead finish ' + material.color.getHexString());
    geometries.forEach(g => g.dispose());
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#d2c6a1'; ctx.font = 'bold 65px monospace';
    ctx.textAlign = 'center'; ctx.fillText('DOME / 04', 256, 86);
    // Stencil bridges and missing flakes, fixed rather than random every load.
    ctx.globalCompositeOperation = 'destination-out';
    for (let x = 8; x < 512; x += 29) ctx.fillRect(x, 15, 3, 100);
    for (let i = 0; i < 240; i++) ctx.fillRect((i * 83) % 512, (i * 47) % 128, 3, 2);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    piece(lockup, new THREE.PlaneGeometry(2.5, .5), new THREE.MeshStandardMaterial({map,
      transparent: true, depthWrite: false, roughness: .95}), [0, 2.85, -.225], 'Painted ship stencil').rotation.y = Math.PI;
  }
  wear.follow(lockup);
  return lockup;
}

// Used by the game and by the headless outline check on the actual shipped GLB.
// `town: false` (DAY-3-LOOKS) draws the three ships alone, with their working-deck rails: none of Deck Town's own works
// (the lighthouse and its beam, the pilot boat, the lockup, the deck plates and the ladders).
export function createShipsArt(source, {town = true} = {}) {
  const group = new THREE.Group(); group.name = town ? 'Deck Town' : 'Ships in the Sand';
  const wear = createScrapWear({paint: .15});
  const steel = wear.apply(new THREE.MeshStandardMaterial({color: 0x58534a, metalness: .3, roughness: .85}));
  const mastPlate = SHIPS_PLATES.find(p => p.id === 'whites-patience-mast-top');
  for (const ship of SHIPS) {
    const angle = ship.heading - Math.PI / 2, c = Math.cos(angle), s = Math.sin(angle);
    const breadth = ship.id === 'patience' ? .75 : .65;
    const mastX = (mastPlate.outline.reduce((n, p) => n + p.x, 0) / mastPlate.outline.length - ship.x);
    const mastZ = (mastPlate.outline.reduce((n, p) => n + p.z, 0) / mastPlate.outline.length - ship.z);
    const fitted = model(source, 'ship-' + ship.id, (p, node) => {
      p.z *= breadth;
      if (node.name.includes('weather-deck')) p.y = 4;
      if (ship.id === 'patience' && hasAncestor(node, 'ship-patience:mast')) {
        // The boarding point is the platform's centre; the spar ends beneath
        // it rather than running through the fighter's feet and torso.
        if (Math.hypot(p.x + 15, p.z - 6 * breadth) < .5 && p.y > 18) p.y = 18;
        p.x += mastX * c - mastZ * s + 15;
        p.z += mastX * s + mastZ * c - 6 * breadth;
        p.y -= .13;
      }
    }, node => node.name.includes('drifts'), (points, node) => {
      if (ship.id !== 'patience') return false;
      if (hasAncestor(node, 'ship-patience:mast')) return points.every(p => p.y > 18.13);
      // Clear the small old vent beside the mast ladder. Its source is merged
      // with the other deck fittings; trim these faces in the art as well.
      if (!/rusted-steel/.test(materialName(node))) return false;
      const foot = SHIPS_LADDERS.find(p => p.id === 'whites-patience-mast').foot;
      const fx = (foot.x - ship.x) * c - (foot.z - ship.z) * s;
      const fz = (foot.x - ship.x) * s + (foot.z - ship.z) * c;
      return points.some(p => p.y > 4 && p.y < 6.6 && Math.hypot(p.x - fx, p.z * breadth - fz) < 1.2);
    });
    fitted.position.set(ship.x, 0, ship.z); fitted.rotation.y = angle;
    // The working rectangle has visible rails. The remaining weather deck is
    // machinery space, not an invisible edge that drops the player to the sand.
    const deck = SHIPS_PLATES.find(p => p.id === `whites-${ship.id}-deck`);
    const local = p => new THREE.Vector3((p.x - ship.x) * c - (p.z - ship.z) * s, 0,
      (p.x - ship.x) * s + (p.z - ship.z) * c);
    for (let edge = 0; edge < deck.outline.length; edge++) {
      const a = local(deck.outline[edge]), b = local(deck.outline[(edge + 1) % deck.outline.length]);
      const length = a.distanceTo(b), direction = b.clone().sub(a).normalize();
      for (const y of [4.55, 5.1]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, length, 8), steel);
        rail.name = `Working deck rail ${edge}/${y}`; rail.position.copy(a).lerp(b, .5); rail.position.y = y;
        rail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction); fitted.add(rail);
      }
      const count = Math.ceil(length / 2.5);
      for (let i = 0; i < count; i++) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, 1.1, 8), steel);
        post.name = `Working deck post ${edge}/${i}`; post.position.copy(a).lerp(b, i / count); post.position.y = 4.55; fitted.add(post);
      }
    }
    group.add(fitted);
  }
  if (!town) return {group, boat: null, beam: null};

  // The old art's small interior needs room for the approved 4.5 m landing plates.
  // Remap its authored landing/gallery heights, keeping the photographed masonry.
  const towerY = y => {
    const keys = [[-2, -.5], [.6, 2.1], [8.17, 8], [16, 16], [25.57, 24], [27, 26], [31, 30]];
    for (let i = 1; i < keys.length; i++) if (y <= keys[i][0]) {
      const [a, b] = [keys[i - 1], keys[i]], t = (y - a[0]) / (b[0] - a[0]);
      return a[1] + t * (b[1] - a[1]);
    }
    return y - 1;
  };
  const tower = model(source, 'lighthouse', (p, node) => {
    p.x *= 2; p.z *= 2; p.y = towerY(p.y);
  }, node => hasAncestor(node, 'lighthouse:beam') || hasAncestor(node, 'lighthouse:lamp') ||
    /weathered door paint|deep window shadow|weathered-plank|landing boards|board gaps/.test(materialName(node)),
  (points, node) => /iron-dark/.test(materialName(node)) && points.every(p => p.y < 24));
  // The capped glass drum encloses the occupied lamp room. Only its glass faces are material.
  for (const mesh of tower.children) if (materialName(mesh).includes('lantern glazing')) mesh.userData.walkShell = true;
  tower.position.set(SHIPS_LIGHTHOUSE.x, 0, SHIPS_LIGHTHOUSE.z); tower.rotation.y = Math.PI;
  group.add(tower);
  const beam = new THREE.Group(); beam.name = 'Deck Town lighthouse beam';
  beam.position.set(SHIPS_LIGHTHOUSE.x, 26, SHIPS_LIGHTHOUSE.z + 1.2);
  beam.userData.noSolid = true;
  // A widening shaft with four fading lengths. This glows and moves in the view.
  for (let i = 0; i < 4; i++) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1 + i * 4, 5 + i * 4, 70, 12, 1, true),
      new THREE.MeshBasicMaterial({color: 0xffd89a, transparent: true, opacity: .085 * (1 - i / 4),
        depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false}));
    shaft.rotation.z = Math.PI / 2; shaft.position.x = 35 + i * 70; beam.add(shaft);
  }
  // A real spotlight illuminates any airborne truck, fighter or debris that crosses
  // the drawn shaft. It needs no actor list, gameplay event or simulation write.
  const spotlight = new THREE.SpotLight(0xffd89a, 24, 280, Math.atan(17 / 280), .25, 0);
  spotlight.name = 'Deck Town airborne spotlight'; spotlight.position.x = .6;
  spotlight.target.position.set(280, 0, 0); beam.add(spotlight, spotlight.target);
  tower.attach(lampRoom(beam));
  group.add(beam);

  const boat = model(source, 'pilot-boat', p => { p.y += 1.2; });
  boat.position.copy(vector(SHIPS_BOAT_START)); group.add(boat);
  const lockup = lockupArt(steel);
  group.add(lockup);
  for (const plate of SHIPS_PLATES) group.add(plateMesh(plate, steel));
  for (const row of SHIPS_LADDERS) group.add(ladderMesh(row, steel));
  wear.follow(lockup);
  return {group, boat, beam};
}

export function createShipsScene({loadAsset = path => new GLTFLoader().loadAsync(path), town = true} = {}) {
  const group = new THREE.Group(); group.name = 'Deck Town scenery';
  let retired = false, art = null, source = null, elapsed = 0;
  const ready = Promise.resolve().then(() => loadAsset(SHIPS_ASSET)).then(asset => {
    source = asset.scene;
    if (retired) { dispose(); return false; }
    art = createShipsArt(source, {town}); group.add(art.group); group.userData.ready = true;
    return true;
  }).catch(error => { group.userData.error = String(error?.message ?? error); throw error; });
  function update(state, focus, dt = 0) {
    if (!art?.beam || retired) return;
    elapsed += Math.max(0, dt);
    art.beam.rotation.y = elapsed * .22;
    art.boat.position.copy(vector(state?.boatHome ? SHIPS_BOAT_HOME : SHIPS_BOAT_START));
  }
  function dispose() {
    retired = true;
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const root of [group, source]) root?.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const m of [].concat(node.material ?? [])) materials.add(m);
    });
    for (const m of materials) for (const value of Object.values(m)) if (value?.isTexture) textures.add(value);
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    group.clear(); source = null; art = null;
  }
  return {group, ready, update, dispose};
}
