// HOME-GROUND-5B: weathered timber, dusty glass and plants. This view only reads the saved growth.
import * as THREE from 'three';
import {HOME_CROPS} from '../content/home-ground.js';
import {cropInLand} from '../home-rule.js';
import {createGrainWear} from './dace-look-kit.js';

export function createHomeGardenLook(group, ground) {
  const geometries = [], keep = geometry => (geometries.push(geometry), geometry);
  const material = (color, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: .96, ...extra});
  const materials = {
    wood: material(0x625748), soil: material(0x30291f), stone: material(0x736a55), iron: material(0x595a4f, {metalness: .45}),
    rust: material(0x73513b), pot: material(0x563626), stem: material(0x344125), leaf: material(0x27431a, {side: THREE.DoubleSide}),
    pepper: material(0xa91e0e, {roughness:.48, emissive:0x591105, emissiveIntensity:.28}), bean: material(0x526c24),
    glass: material(0x9bafa1, {roughness: .5, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide}),
  };
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), cylinder = keep(new THREE.CylinderGeometry(1, 1, 1, 7));
  const potShape = keep(new THREE.CylinderGeometry(.36, .25, .45, 9));
  const stone = keep(new THREE.IcosahedronGeometry(1, 0));
  const wear = createGrainWear({bleach:.15,blotch:.25,dusty:.05});
  for (const name of ['pot','soil','leaf']) wear.apply(materials[name]);
  const pepperShape = keep(new THREE.SphereGeometry(1, 16, 12));
  const fruitPoints = pepperShape.attributes.position;
  for (let n=0;n<fruitPoints.count;n++) {
    const x=fruitPoints.getX(n), y=fruitPoints.getY(n), z=fruitPoints.getZ(n);
    const lobe=1+.13*Math.cos(Math.atan2(z,x)*4), taper=.77+.23*(y+1)/2;
    fruitPoints.setXYZ(n,x*lobe*taper,y,z*lobe*taper);
  }
  pepperShape.computeVertexNormals();
  const glowPixels = new Uint8Array(64*64*4);
  for (let y=0;y<64;y++) for (let x=0;x<64;x++) {
    const d=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5);
    glowPixels.set([178,205,74,Math.round(90*Math.pow(Math.max(0,1-d),2))],(y*64+x)*4);
  }
  const glowMap=new THREE.DataTexture(glowPixels,64,64);glowMap.needsUpdate=true;
  materials.glow = new THREE.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,toneMapped:false});
  const leafShape = keep(new THREE.BufferGeometry());
  // A creased, slightly torn leaf silhouette rather than a flat oval or a bright plastic ball.
  leafShape.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, -.13, .035, .19, 0, .065, .24,
    -.13, .035, .19, -.085, .01, .37, 0, .065, .24,
    -.085, .01, .37, .01, 0, .52, 0, .065, .24,
    0, 0, 0, 0, .065, .24, .12, .025, .18,
    .12, .025, .18, 0, .065, .24, .08, .015, .36,
    .08, .015, .36, 0, .065, .24, .01, 0, .52,
  ], 3));
  leafShape.computeVertexNormals();
  function mesh(parent, geometry, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
    const item = new THREE.Mesh(geometry, mat); item.position.set(x, y, z); item.scale.set(sx, sy, sz);
    item.castShadow = item.receiveShadow = true; parent.add(item); return item;
  }
  function beam(parent, from, to, width, mat = materials.iron) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), v = b.sub(a);
    const item = mesh(parent, box, mat, ...a.addScaledVector(v, .5).toArray(), width, v.length(), width);
    item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); return item;
  }
  function greenhouse(stages, w, d) {
    for (const x of [-w / 2, w / 2]) mesh(stages[0], box, materials.wood, x, .08, 0, .18, .16, d);
    for (const z of [-d / 2, d / 2]) mesh(stages[0], box, materials.wood, 0, .08, z, w, .16, .18);
    for (let z = -d / 2; z <= d / 2; z += 1.5) {
      for (const side of [-1, 1]) {
        beam(stages[1], [side * w / 2, .1, z], [side * w / 2, 2.25, z], .07);
        beam(stages[1], [side * w / 2, 2.25, z], [0, 3.1, z], .07);
        mesh(stages[1], box, materials.rust, side * w / 2, .28, z, .082, .22, .082);
      }
    }
    for (const x of [-w / 2, 0, w / 2]) beam(stages[1], [x, x ? 2.25 : 3.1, -d / 2], [x, x ? 2.25 : 3.1, d / 2], .07);
    for (const side of [-1, 1]) {
      beam(stages[1], [side * w / 2, .2, -d / 2], [side * w / 2, 2.2, -d / 2 + 1.5], .045);
      for (let z = -d / 2 + .75; z < d / 2; z += 1.5) {
        mesh(stages[2], box, materials.glass, side * w / 2, 1.2, z, .025, 2.02, 1.4);
        const roof = mesh(stages[2], box, materials.glass, side * w / 4, 2.675, z, Math.hypot(w / 2, .85) - .08, .025, 1.4);
        roof.rotation.z = -side * Math.atan2(.85, w / 2);
      }
      // Two front panes leave a clear 1.4 m doorway. Its final door stands open along the side.
      mesh(stages[2], box, materials.glass, side * (w / 4 + .35), 1.18, d / 2, w / 2 - .75, 2.05, .025);
      const jamb = beam(stages[1], [side * .7, .1, d / 2], [side * .7, 2.2, d / 2], .07);
      jamb.name = side < 0 ? 'front-left-jamb' : 'front-right-jamb';
    }
    mesh(stages[2], box, materials.glass, 0, 1.18, -d / 2, w - .12, 2.05, .025);
    beam(stages[3], [-.7, 2.2, d / 2], [.7, 2.2, d / 2], .08);
    const door = new THREE.Group(); door.name = 'home-glass-door';
    door.position.set(.73, 0, d / 2); stages[3].add(door);
    for (const z of [0, -1.35]) beam(door, [0, .12, z], [0, 2.17, z], .06);
    for (const y of [.12, 2.17]) beam(door, [0, y, 0], [0, y, -1.35], .06);
    mesh(door, box, materials.glass, 0, 1.14, -.675, .025, 1.96, 1.25);
    mesh(door, box, materials.rust, .06, 1, -1.18, .09, .12, .035);
    const latch = mesh(stages[3], box, materials.iron, -.63, 1.05, d / 2 + .055, .36, .135, .11);
    latch.name = 'home-glass-latch'; latch.visible = false;
  }
  const draws = new Map();
  function planting(key, pot) {
    if (draws.has(key)) return draws.get(key);
    const root = new THREE.Group(); root.name = 'home-' + key; group.add(root);
    if (pot) {
      mesh(root, potShape, materials.pot, 0, .225, 0);
      mesh(root, cylinder, materials.soil, 0, .435, 0, .32, .035, .32);
    } else {
      mesh(root, box, materials.soil, 0, .08, 0, 1.72, .16, 3.72);
      for (const x of [-.94, .94]) {
        mesh(root, box, materials.wood, x, .16, 0, .12, .3, 4);
        for (const z of [-1.8, 1.8]) mesh(root, box, materials.iron, x, .2, z, .14, .06, .06);
      }
      for (const z of [-1.94, 1.94]) mesh(root, box, materials.wood, 0, .15, z, 1.8, .28, .12);
      for (let n = 0; n < 13; n++) mesh(root, stone, materials.stone, (n * .37 % 1.5) - .75, .18,
        (n * .61 % 3.5) - 1.75, .045 + n % 3 * .012, .035, .06);
    }
    const plants = new THREE.Group(); plants.name = 'living-plants'; root.add(plants);
    const leaves = [], fruits = [];
    const count = pot ? 1 : 6;
    for (let n = 0; n < count; n++) {
      const plant = new THREE.Group(); plant.position.set(pot ? 0 : (n % 2 ? .43 : -.43), pot ? .45 : .19,
        pot ? 0 : Math.floor(n / 2) * 1.1 - 1.1); plants.add(plant);
      const stalk = mesh(plant, cylinder, materials.stem, .025, .29, 0, .022, .58, .022); stalk.rotation.z = .07;
      for (let j = 0; j < 11; j++) {
        const leaf = mesh(plant, leafShape, materials.leaf, .015, .09 + j * .075, 0);
        leaf.rotation.set(-.18 + j % 3 * .13, j * 2.4 + n, .12);
        leaf.scale.setScalar(.65 + j % 3 * .1); leaves.push(leaf);
      }
      for (let j = 0; j < 4; j++) {
        const fruit = new THREE.Group(), angle=j*2.4;
        fruit.position.set(Math.sin(angle)*.31,.28+j*.10,Math.cos(angle)*.31);plant.add(fruit);
        const body=mesh(fruit,pepperShape,materials.pepper,0,-.08,0,.10,.16,.10);
        body.rotation.z=.15*Math.sin(angle);
        mesh(fruit,cylinder,materials.stem,0,.095,0,.012,.07,.012);
        for(let k=0;k<5;k++){
          const calyx=mesh(fruit,leafShape,materials.stem,0,.068,0,.2,.2,.16);
          calyx.rotation.set(.4,k*Math.PI*2/5,0);
        }
        fruit.userData.body=body;fruits.push(fruit);
      }
    }
    const glow=new THREE.Sprite(materials.glow);glow.name='ripe-pot-glow';glow.position.y=.92;glow.scale.set(1.65,1.65,1);root.add(glow);
    const result = {root, plants, leaves, fruits, glow}; draws.set(key, result); return result;
  }
  return {
    glassMaterial: materials.glass,
    greenhouse,
    update(record, shift, keptPots = []) {
      for (const item of draws.values()) item.root.visible = false;
      const spaces = [false, true].flatMap(pot => (record?.[pot ? 'pots' : 'beds'] ?? []).map(row =>
        ({row, pot, at: cropInLand(record, row, pot), key: `${pot ? 'pot' : 'bed'}/${row.i}/${row.j}/${row.slot ?? 0}`})));
      for (const {row, pot, at, key} of [...spaces, ...keptPots]) {
        if (!at) continue;
        const item = planting(key, pot);
        item.root.visible = true; item.root.position.set(at.x, at.y ?? ground(at.x, at.z, shift), at.z);
        item.root.rotation.y = pot ? 0 : row.turn * Math.PI / 2;
        item.plants.visible = !!row.crop;
        item.glow.visible = false;
        if (!row.crop) continue;
        const crop = HOME_CROPS[row.crop], ripe = row.grown >= crop.seconds, sprout = row.grown < crop.seconds / 3;
        item.plants.children.forEach(plant => plant.scale.set(1, sprout ? .34 : 1, 1));
        item.leaves.forEach((leaf, n) => { leaf.visible = !sprout || n % 11 < 2; });
        item.glow.visible=ripe&&pot;
        item.fruits.forEach(fruit => {
          fruit.visible=ripe&&pot;
          fruit.userData.body.material=row.crop==='firePeppers'?materials.pepper:materials.bean;
          fruit.userData.body.scale.set(row.crop==='firePeppers'?.10:.05,.16,row.crop==='firePeppers'?.10:.05);
        });
      }
    },
    dispose() { for (const item of draws.values()) group.remove(item.root); for (const geometry of geometries) geometry.dispose();
      for (const mat of Object.values(materials)) mat.dispose(); glowMap.dispose(); draws.clear(); },
  };
}
