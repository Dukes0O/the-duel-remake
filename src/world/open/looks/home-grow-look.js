import * as THREE from 'three';
import {growthPatches} from '../home-grow-rule.js';
import {growthStakes, outerLine} from '../content/home-bounds.js';
import {groundPoint} from '../home-rule.js';

// Read-only drawing of the saved marks and the seed's uncleared patches.
export function createHomeGrowLook() {
  const group = new THREE.Group(); group.name = 'home-growing-strip';
  const stone = new THREE.DodecahedronGeometry(.45, 0), tin = new THREE.BoxGeometry(1.1, .2, .7);
  const stake = new THREE.BoxGeometry(.1, 1.2, .1).translate(0, .6, 0);
  const earth = new THREE.MeshStandardMaterial({color: 0x716555, roughness: 1});
  const rust = new THREE.MeshStandardMaterial({color: 0x78533c, roughness: .92, metalness: .2});
  const wood = new THREE.MeshStandardMaterial({color: 0xa99566, roughness: 1});
  let signature = '';
  return {group, update(home, heightAt) {
    const key = JSON.stringify([home?.bounds, home?.growth, home?.pieces, heightAt(0, 0)]);
    if (key === signature) return;
    signature = key; group.clear();
    const job = home?.growth?.job;
    if (!job) return;
    const add = (geometry, material, x, z, y = 0) => {
      const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, heightAt(x, z) + y, z);
      mesh.castShadow = true; group.add(mesh); return mesh;
    };
    for (const patch of growthPatches(home).filter(p => !p.cleared)) {
      const mesh = add(patch.kind === 'wreckage' ? tin : stone, patch.kind === 'wreckage' ? rust : earth,
        patch.x, patch.z, patch.kind === 'scrub' ? .2 : .35);
      mesh.scale.set(patch.kind === 'scrub' ? .65 : 1, patch.kind === 'scrub' ? 1.5 : 1, 1);
      mesh.rotation.y = patch.n * 2.4;
      mesh.name = 'home-grow-' + patch.kind;
    }
    const [a, b] = outerLine(home), count = job.marked.length - 1;
    job.marked.forEach((yes, n) => {
      if (!yes) return;
      const at = groundPoint(a.i + (b.i - a.i) * n / count, a.j + (b.j - a.j) * n / count);
      add(stake, wood, at.x, at.z).name = 'home-grow-stake';
    });
    for (const p of growthStakes(home)) {
      const at = groundPoint(p.i + (p.axis === 'x' ? .5 : 0), p.j + (p.axis === 'z' ? .5 : 0));
      add(stake, wood, at.x, at.z).name = 'home-grow-weak-fence';
    }
  }, dispose() { group.clear(); for (const item of [stone, tin, stake, earth, rust, wood]) item.dispose(); }};
}
