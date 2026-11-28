import * as THREE from 'three';

const SIDE = 32;
export const GROUND_UV = 1 / 11;

/** Soft, wide patches of colour; freshly turned earth is darker. Same answer for every ground mesh. */
export function groundColour(x, z, turned = 0) {
  const patch = Math.sin(x * .031 + 1.3) * Math.sin(z * .027 + .4) * .5 + Math.sin(x * .083 + z * .061) * .3 + Math.sin(x * .19 - z * .17) * .2;
  return new THREE.Color(0xbcb5a6).multiplyScalar((.9 + patch * .12) * (1 - turned * .42));
}

function makeChunk(row, heightAt, holes = []) {
  // `made` is how far each corner stands above (filled) or below (cut) the ground as it was, in metres, smoothed over its
  // neighbours. The land's drawing uses it to draw spoil and fresh cuts (src/world/scablands-ground-look.js, GROUND_MADE).
  // `moved` is how much ground was moved there at all, in metres, smoothed the same way. It tells the drawing that ground was
  // worked even where a cut and its own spoil lie side by side and `made` sums to nothing (a trencher's ditch and its ridge).
  // `soils` is 1 where that ground is topsoil or clay and 0 where it is gravel or rock, smoothed the same way.
  const positions = [], colours = [], uvs = [], indices = [], made = [], moved = [], soils = [], skirtSources = [];
  const x0 = row.x * SIDE, z0 = row.z * SIDE;
  for (let z = 0; z <= SIDE; z++) for (let x = 0; x <= SIDE; x++) {
    const wx = x0 + x, wz = z0 + z;
    // A sample's index is z * SIDE + x, as the ground edit layer stores it (src/world/ground-edit.js). Until 19 November 2026
    // the two were swapped here, so every chunk's spoil, darkening and soil were drawn mirrored across its diagonal: a heap
    // stood bare of them and was drawn as a scarp's rock, with the rock's pale scree as a ring round its foot (DIG-YARD-TOY).
    let turned=0, change=0, shifted=0, soil=0;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      const sx=Math.max(0,Math.min(SIDE-1,Math.min(SIDE-1,x)+dx));
      const sz=Math.max(0,Math.min(SIDE-1,Math.min(SIDE-1,z)+dz));
      const sample=sz*SIDE+sx;
      turned+=Math.min(1,Math.abs(row.delta[sample])*1.5)/9;
      change+=row.delta[sample]/9;
      shifted+=Math.abs(row.delta[sample])/9;
      // Topsoil and clay (the first two ground materials) are earth; gravel and rock are not.
      soil+=(row.material[sample]<=1?1:0)/9;
    }
    const colour = groundColour(wx, wz, turned);
    positions.push(wx, heightAt(wx, wz) + .035, wz);
    colours.push(colour.r, colour.g, colour.b);
    uvs.push(wx*GROUND_UV,wz*GROUND_UV);
    made.push(change);
    moved.push(shifted);
    soils.push(soil);
    if (x < SIDE && z < SIDE) {
      const a = z * (SIDE + 1) + x, b = a + 1, c = a + SIDE + 1, d = c + 1;
      // Home's two-metre cells have their own steep earth walls and floor. Keep the coarse triangles out
      // of that opening; all other edited ground, including the pond and the Rats' Nest, keeps its mesh.
      if (!holes.some(hole => wx+.5 > hole.x && wx+.5 < hole.x+hole.size && wz+.5 > hole.z && wz+.5 < hole.z+hole.size))
        indices.push(a, c, b, b, c, d);
    }
  }
  const topIndexCount = indices.length;
  // A shallow skirt hides the join between a cut chunk and the coarse terrain.
  for (let x = 0; x < SIDE; x++) {
    for (const [a, b] of [[x, x + 1], [SIDE * (SIDE + 1) + x + 1, SIDE * (SIDE + 1) + x],
      [x * (SIDE + 1), (x + 1) * (SIDE + 1)], [x * (SIDE + 1) + SIDE, (x + 1) * (SIDE + 1) + SIDE]]) {
      const base = positions.length / 3;
      for (const source of [a, b]) {
        positions.push(positions[source * 3], positions[source * 3 + 1] - 2, positions[source * 3 + 2]);
        colours.push(colours[source * 3], colours[source * 3 + 1], colours[source * 3 + 2]);
        uvs.push(uvs[source*2],uvs[source*2+1]);
        made.push(made[source]);
        moved.push(moved[source]);
        soils.push(soils[source]);
        skirtSources.push(source);
      }
      indices.push(a, base, b, b, base, base + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('aMade', new THREE.Float32BufferAttribute(made, 1));
  geometry.setAttribute('aMoved', new THREE.Float32BufferAttribute(moved, 1));
  geometry.setAttribute('aSoil', new THREE.Float32BufferAttribute(soils, 1));
  // The ground's directions come from its top faces alone. Worked out with the skirt's upright faces too, every corner along a
  // chunk's edge leaned half over (a slope of .55), and the land's drawing drew a pale band of rock and scree round the square.
  geometry.setIndex(indices.slice(0, topIndexCount));
  geometry.computeVertexNormals();
  geometry.setIndex(indices);
  // The skirt is lit and coloured as the ground at its top edge, not as a wall: where a chunk's edge shows as a lip above the
  // coarse ground it must not read as a pale kerb of rock. Each skirt corner takes its top corner's own direction.
  const normals = geometry.getAttribute('normal'), top = (SIDE + 1) * (SIDE + 1);
  for (let i = top; i < normals.count; i++) {
    const source = skirtSources[i - top];
    normals.setXYZ(i, normals.getX(source), normals.getY(source), normals.getZ(source));
  }
  return geometry;
}

/** Draws only edited 32 m chunks and replaces geometry only when their data changes. */
export function createGroundView({group, groundEdit, material = null} = {}) {
  if (!group?.isGroup || typeof groundEdit?.toSave !== 'function' || typeof groundEdit?.heightAt !== 'function')
    throw new TypeError('Ground view needs a Three.js group and ground edit layer.');
  const ownedMaterial = material || new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1});
  const meshes = new Map(), snapshots = new Map();
  let disposed = false, changedBounds = [];
  function update() {
    if (disposed) return 0;
    const rows = groundEdit.drawingChunks?.() ?? groundEdit.toSave().chunks, live = new Set();
    changedBounds = [];
    let changed = 0;
    // A corner can sample the neighbouring chunk. Rebuild only neighbours of
    // changed edge samples, so their shared vertices keep the same height.
    const refresh = new Set();
    for (const row of rows) {
      const previous = snapshots.get(`${row.x},${row.z}`);
      for (let i = 0; i < row.delta.length; i++) {
        if (row.delta[i] === (previous?.delta[i] ?? 0)) continue;
        const x = i % SIDE, z = Math.floor(i / SIDE);
        const xs = x <= 1 ? [-1, 0] : x >= SIDE - 1 ? [0, 1] : [0];
        const zs = z <= 1 ? [-1, 0] : z >= SIDE - 1 ? [0, 1] : [0];
        for (const dx of xs) for (const dz of zs) refresh.add(`${row.x + dx},${row.z + dz}`);
      }
    }
    for (const row of rows) {
      const key = `${row.x},${row.z}`;
      live.add(key);
      let mesh = meshes.get(key);
      const previous = snapshots.get(key);
      let minX = SIDE, minZ = SIDE, maxX = -1, maxZ = -1;
      for (let i = 0; i < row.delta.length; i++) {
        if (row.delta[i] === (previous?.delta[i] ?? 0)) continue;
        const x = i % SIDE, z = Math.floor(i / SIDE);
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
      }
      if (!mesh) changedBounds.push({minX:row.x * SIDE, maxX:(row.x + 1) * SIDE,
        minZ:row.z * SIDE, maxZ:(row.z + 1) * SIDE});
      else if (maxX >= 0) changedBounds.push({minX: row.x * SIDE + minX - 1, maxX: row.x * SIDE + maxX + 1,
        minZ: row.z * SIDE + minZ - 1, maxZ: row.z * SIDE + maxZ + 1});
      if (!mesh) {
        mesh = new THREE.Mesh(makeChunk(row, groundEdit.heightAt, groundEdit.siteGround?.homeDitches), ownedMaterial);
        mesh.name = `Scablands edited ground ${key}`; mesh.receiveShadow = true; mesh.userData.chunk = {x: row.x, z: row.z};
        meshes.set(key, mesh); group.add(mesh); changed++;
      } else if (refresh.has(key) || !same(row, snapshots.get(key))) {
        const geometry = makeChunk(row, groundEdit.heightAt, groundEdit.siteGround?.homeDitches), old = mesh.geometry;
        mesh.geometry = geometry; old.dispose(); changed++;
      }
      snapshots.set(key, {delta: new Float32Array(row.delta), material: new Uint8Array(row.material)});
    }
    for (const [key, mesh] of meshes) if (!live.has(key)) {
      const [x, z] = key.split(",").map(Number);
      changedBounds.push({minX:x * SIDE - 1, maxX:(x + 1) * SIDE + 1, minZ:z * SIDE - 1, maxZ:(z + 1) * SIDE + 1});
      group.remove(mesh); mesh.geometry.dispose(); meshes.delete(key); snapshots.delete(key); changed++;
    }
    return changed;
  }
  function same(row, previous) {
    if (!previous) return false;
    for (let i = 0; i < row.delta.length; i++)
      if (row.delta[i] !== previous.delta[i] || row.material[i] !== previous.material[i]) return false;
    return true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const mesh of meshes.values()) { group.remove(mesh); mesh.geometry.dispose(); }
    meshes.clear(); snapshots.clear(); if (!material) ownedMaterial.dispose();
  }
  return Object.freeze({update, dispose, get changedBounds() { return changedBounds; }, get chunkCount() { return meshes.size; }});
}
