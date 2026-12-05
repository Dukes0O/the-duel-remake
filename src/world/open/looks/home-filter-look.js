// The Filter House, its route and travelling loads. Drawing never works or saves anything.
import {filterStageVisible} from '../home-walk-stage.js';
import * as THREE from 'three';
import {FILTER_PLACES} from '../content/home-filter.js';
import {HOME_LOAD_STACK} from '../content/home-ground.js';
import {buildInLand, groundPoint} from '../home-rule.js';
import {filterBuild, filterPipeRoute, filterWater} from '../home-filter-rule.js';
import {scablandsSurfaceHeightAt} from '../../scablands-ground.js';
import {createGrainWear} from './dace-look-kit.js';
import {makeRng} from '../../../rng.js';

export function createHomeFilterLook() {
  const group = new THREE.Group(); group.name = 'home-filter';
  const shapes = [], keep = geometry => (shapes.push(geometry), geometry);
  const wear = createGrainWear({bleach: .12, blotch: .55, dusty: .35});
  const materials = {
    wood: wear.apply(new THREE.MeshStandardMaterial({color: 0x6e5840, roughness: .95})),
    concrete: wear.apply(new THREE.MeshStandardMaterial({color: 0x8b8575, roughness: 1})),
    sand: wear.apply(new THREE.MeshStandardMaterial({color: 0x777158, roughness: 1})),
    sack: wear.apply(new THREE.MeshStandardMaterial({color: 0xb1a38a, roughness: .98})),
    iron: new THREE.MeshStandardMaterial({color: 0x484b48, roughness: .75, metalness: .55}),
    tin: wear.apply(new THREE.MeshStandardMaterial({color: 0x85877d, roughness: .8, metalness: .45, side: THREE.DoubleSide})),
    water: new THREE.MeshStandardMaterial({color: 0x83673e, roughness: .3, metalness: .2, transparent: true, opacity: .8}),
    mark: new THREE.MeshBasicMaterial({color: 0xd5bd74, transparent: true, opacity: .65}),
    dark: new THREE.MeshStandardMaterial({color: 0x2b3022, roughness: 1}),
  };
  const cube = keep(new THREE.BoxGeometry(1, 1, 1));
  const cylinder = keep(new THREE.CylinderGeometry(1, 1, 1, 12));
  const root = new THREE.Group(); root.name = 'filter-house'; group.add(root);
  const stages = Array.from({length: 4}, (_, n) => { const s = new THREE.Group(); s.name = ['timber-frame', 'settling-tank', 'sand-box', 'tin-roof'][n]; root.add(s); return s; });
  const box = (parent, material, x, y, z, w, h, d) => {
    const mesh = new THREE.Mesh(cube, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const tube = (parent, material, x, y, z, radius, height) => {
    const mesh = new THREE.Mesh(cylinder, material); mesh.position.set(x, y, z); mesh.scale.set(radius, height, radius);
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  for (const x of [-1.85, 1.85]) for (const z of [-1.85, 1.85]) {
    box(stages[0], materials.wood, x, 1.25, z, .16, 2.5, .16);
    const brace = box(stages[0], materials.wood, x * .78, 2.05, z, .1, .9, .1); brace.rotation.z = x > 0 ? -.65 : .65;
    box(stages[0], materials.iron, x, 2.3, z + .09, .07, .07, .025);
  }
  for (const z of [-1.85, 1.85]) box(stages[0], materials.wood, 0, 2.5, z, 4, .16, .16);
  const basin = (parent, cx, cz, w, d, h) => {
    box(parent, materials.concrete, cx, .08, cz, w, .16, d);
    for (const x of [-1, 1]) box(parent, materials.concrete, cx + x * (w / 2 - .08), h / 2, cz, .16, h, d);
    for (const z of [-1, 1]) box(parent, materials.concrete, cx, h / 2, cz + z * (d / 2 - .08), w, h, .16);
  };
  basin(stages[1], .75, -.6, 1.75, 2.1, 1.25);
  const settlingWater = box(stages[1], materials.water, .75, .9, -.6, 1.4, .025, 1.75);
  settlingWater.name = 'filter-settlingWater';
  basin(stages[2], -1.05, -.3, 1.4, 1.65, 1.3);
  const sand = box(stages[2], materials.sand, -1.05, .62, -.3, 1, 1, 1);
  sand.name = 'filter-sand';
  const skin = box(stages[2], materials.dark, -1.05, 1.13, -.3, 1, .02, 1);
  skin.name = 'filter-skin';
  const rng = makeRng(1118);
  for (let n = 0; n < 26; n++) box(stages[1], materials.dark, rng.float() * 1.3 + .1, .2, rng.float() * 1.6 - 1.4, .025, .12, .035);
  for (let n = 0; n < 4; n++) {
    const geometry = new THREE.PlaneGeometry(1.08, 4.25, 40, 4).rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;
    for (let p = 0; p < positions.count; p++) positions.setY(p, .028 * Math.sin(positions.getX(p) * Math.PI * 20));
    geometry.computeVertexNormals();
    const sheet = new THREE.Mesh(keep(geometry), materials.tin);
    sheet.rotation.z = -.06;
    sheet.position.set((n - 1.5) * 1.02, 2.65 - n * .06, 0); sheet.castShadow = sheet.receiveShadow = true; stages[3].add(sheet);
  }
  const cell = new THREE.Group(); cell.name = 'salt-cell-and-crank'; root.add(cell);
  box(cell, materials.iron, 2.5, .8, 0, .55, .7, .55);
  const salt = box(cell, materials.sack, 2.5, .25, -.65, .35, .45, .22);
  salt.name = 'filter-salt';
  const handle = new THREE.Group(); handle.position.set(2.5, 1.05, .35); cell.add(handle);
  const arm = box(handle, materials.iron, 0, .15, 0, .045, .3, .045);
  box(arm, materials.wood, 0, .6, .4, 1.5, .18, .8);
  const tap = new THREE.Group(); tap.name = 'home-filter-tap'; group.add(tap);
  tube(tap, materials.iron, 0, .6, 0, .045, 1.2);
  const spout = tube(tap, materials.iron, 0, 1.15, .14, .045, .28); spout.rotation.x = Math.PI / 2;
  box(tap, materials.iron, 0, 1.32, 0, .25, .04, .05);
  box(tap, materials.concrete, 0, .04, .2, .8, .08, .8);
  const stream = tube(tap, materials.water, 0, .58, .28, .025, 1.05);
  stream.name = 'filter-stream';
  const routeGroup = new THREE.Group(); routeGroup.name = 'filter-pipe-route'; group.add(routeGroup);
  const routeDraws = [];
  for (let n = 0; n < 9; n++) {
    const mark = box(routeGroup, materials.mark, 0, 0, 0, .3, .025, .3);
    const pipe = tube(routeGroup, materials.iron, 0, 0, 0, .055, 1);
    routeDraws.push({mark, pipe});
  }
  const bag = parent => {
    const root = new THREE.Group(); root.name = 'four-hundred-kilo-bulk-bag'; parent.add(root);
    box(root, materials.sack, 0, .45, 0, .85, .9, .85);
    for (const x of [-.32, .32]) {
      const loop = new THREE.Mesh(keep(new THREE.TorusGeometry(.16, .025, 4, 12)), materials.sack);
      loop.position.set(x, .98, 0); root.add(loop);
      box(root, materials.dark, x, .45, -.43, .025, .85, .015);
    }
    return root;
  };
  const cargo = new THREE.Group(); cargo.name = 'filter-flatbed-cargo'; group.add(cargo);
  const bags = [bag(cargo), bag(cargo)]; bags.forEach((b, n) => b.position.x = (n - .5) * 1.1);
  const cans = Array.from({length: 10}, (_, n) => {
    const can = box(cargo, materials.iron, (n % 5 - 2) * .32, .3, 1 + Math.floor(n / 5) * .4, .26, .6, .35);
    return can;
  });
  const load = new THREE.Group(); load.name = 'filter-building-materials'; group.add(load);
  for (let n = 0; n < 6; n++) box(load, materials.tin, 0, .05 + n * .035, 0, 1.8, .025, 1.25);
  for (const x of [-.6, .6]) box(load, materials.wood, x, .4, 0, .35, .5, 1.6);
  const sources = new THREE.Group(); sources.name = 'filter-supply-stops'; group.add(sources);
  const sourceRoots = [];
  for (const [name, point] of Object.entries(FILTER_PLACES).filter(([name]) => name !== 'auntie')) {
    const stop = new THREE.Group(); stop.name = 'filter-' + name; sources.add(stop); sourceRoots.push({root: stop, point});
    if (name === 'penny') {
      for (let n = 0; n < 6; n++) { const pipe = tube(stop, materials.iron, n % 3 * .18, .15 + Math.floor(n / 3) * .2, 0, .065, 3); pipe.rotation.x = Math.PI / 2; }
    } else {
      for (let n = 0; n < 4; n++) { const b = bag(stop); b.position.set((n % 2) * 1.1, 0, Math.floor(n / 2) * 1.1); }
      if (name === 'shore') box(stop, materials.iron, -5, .6, 0, .8, 1.2, .8);
    }
  }
  const height = (p, shift) => scablandsSurfaceHeightAt(p.x, p.z) + (shift?.(p.x, p.z) ?? 0);
  return {group,
    update(home, state, cast, seconds, shift) {
      group.visible = !!home?.filter?.plan;
      if (!group.visible) return;
      const f = home.filter, row = filterBuild(home), at = row && buildInLand(row), water = filterWater(home);
      root.visible = !!row;
      if (at) {
        root.position.set(at.x, height(at, shift), at.z);
        stages.forEach((stage, n) => { stage.visible = filterStageVisible(home,row,n); });
        sand.visible = f.bags > 0; sand.scale.y = Math.max(.01, f.bags / 4); sand.position.y = .12 + f.bags / 8;
        skin.visible = f.skin !== null; skin.position.y = .14 + f.bags / 4;
        settlingWater.visible = f.skin !== null;
        cell.visible = row.stage === 4; salt.visible = f.salt;
        const winding = state.filterWork?.action === 'crank' && state.filterWork.held > 0 || cast?.some(p =>
          Math.hypot(p.position.x - at.x - 2.5, p.position.z - at.z) < 1.2) && f.crank;
        handle.rotation.z = winding ? seconds * 3 : 0;
      }
      materials.water.color.setHex(water === 'clear' || water === 'trickle' ? 0x86bdc0 : 0x917044);
      const route = filterPipeRoute(home);
      routeDraws.forEach(({mark, pipe}, n) => {
        const p = route[n], to = route[n + 1] ?? p;
        mark.visible = !!p && f.pipe < 6;
        pipe.visible = !!p && n < Math.ceil(f.pipe * route.length / 6);
        if (!p) return;
        const a = groundPoint(p.i + .5, p.j + .5), b = groundPoint(to.i + .5, to.j + .5);
        mark.position.set(a.x, height(a, shift) + .05, a.z);
        const start = new THREE.Vector3(a.x, height(a, shift) + .08, a.z), end = new THREE.Vector3(b.x, height(b, shift) + .08, b.z);
        pipe.position.copy(start).add(end).multiplyScalar(.5); pipe.scale.y = Math.max(.15, start.distanceTo(end));
        pipe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize().lengthSq() ? end.normalize() : new THREE.Vector3(0, 1, 0));
      });
      tap.visible = route.length > 0 && f.pipe === 6;
      if (tap.visible) { const p = route.at(-1), at = groundPoint(p.i + .5, p.j + .5); tap.position.set(at.x, height(at, shift), at.z); }
      stream.visible = water !== 'dry'; stream.scale.x = stream.scale.z = water === 'trickle' ? .008 : .025;
      cargo.visible = !!(f.cargo.length || f.cans);
      cargo.position.set(home.flatbed.x, height(home.flatbed, shift) + 1.2, home.flatbed.z); cargo.rotation.y = home.flatbed.yaw;
      bags.forEach((bag, n) => { bag.visible = n < f.cargo.length; }); cans.forEach((can, n) => { can.visible = n < f.cans; });
      load.visible = f.load !== 'used';
      const loadAt = f.load === 'stack' || f.load === 'used' ? HOME_LOAD_STACK : f.load === 'bed' ? home.flatbed : groundPoint(f.load.i, f.load.j);
      load.position.set(loadAt.x, height(loadAt, shift) + (f.load === 'bed' ? 1.2 : 0), loadAt.z);
      load.rotation.y = f.load === 'bed' ? home.flatbed.yaw : 0;
      sourceRoots.forEach(({root, point}) => root.position.set(point.x, height(point, shift), point.z));
    },
    dispose() { group.removeFromParent(); shapes.forEach(g => g.dispose()); Object.values(materials).forEach(m => m.dispose()); },
  };
}
