// Model-derived collision for SHIPS-SCENE. Run with --write after changing its fit or GLB.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createShipsArt, SHIPS_ASSET} from '../src/world/ships-scene.js';

export async function loadShipsArt() {
  globalThis.self ??= globalThis;
  const loader = new GLTFLoader();
  loader.register(() => ({name: 'headless-geometry', loadTexture: () => Promise.resolve(null)}));
  const bytes = readFileSync(new URL('../public' + SHIPS_ASSET, import.meta.url));
  const asset = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  return createShipsArt(asset.scene);
}

function clip(points, axis, value, above) {
  const output = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const ai = above ? a[axis] >= value : a[axis] <= value, bi = above ? b[axis] >= value : b[axis] <= value;
    if (ai) output.push(a);
    if (ai !== bi) {
      const t = (value - a[axis]) / (b[axis] - a[axis]);
      output.push(a.map((v, j) => v + (b[j] - v) * t));
    }
  }
  return output;
}

// Clip the actual skin into one-metre cells. A long hull or a hollow tower is
// never replaced with one large invisible box. Thin faces keep their thickness.
export function shipsOutline(art) {
  art.group.updateMatrixWorld(true);
  const rows = [];
  for (const root of art.group.children) {
    if (root.userData.noSolid || root.userData.plate) continue;
    const cells = new Map(), origin = root.position, cell = root.name === 'lighthouse' ? .5 : 1;
    let part = 0;
    root.traverse(mesh => {
      if (!mesh.isMesh || mesh.material?.transparent || mesh.material?.opacity < .5) return;
      part++;
      const geometry = mesh.geometry, position = geometry.attributes.position, index = geometry.index;
      const count = index?.count ?? position.count;
      for (let k = 0; k < count; k += 3) {
        const triangle = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(position,
          index ? index.getX(k + j) : k + j).applyMatrix4(mesh.matrixWorld).sub(origin).toArray());
        const low = [0, 1, 2].map(a => Math.min(...triangle.map(p => p[a])));
        const high = [0, 1, 2].map(a => Math.max(...triangle.map(p => p[a])));
        // A floor sharing a cell with a thin rail must not fill the space from
        // that rail to the cell edge. Floors are supplied by the plate table.
        if (high[1] - low[1] < .015) continue;
        for (let x = Math.floor(low[0] / cell); x <= Math.floor(high[0] / cell); x++)
          for (let y = Math.floor(low[1] / cell); y <= Math.floor(high[1] / cell); y++)
            for (let z = Math.floor(low[2] / cell); z <= Math.floor(high[2] / cell); z++) {
              let points = triangle;
              for (const [axis, n] of [x, y, z].entries()) {
                points = clip(clip(points, axis, n * cell, true), axis, (n + 1) * cell, false);
                if (!points.length) break;
              }
              if (!points.length) continue;
              const key = `${part}/${x},${y},${z}`;
              if (!cells.has(key)) cells.set(key, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
              const box = cells.get(key);
              for (const p of points) for (let axis = 0; axis < 3; axis++) {
                box[axis] = Math.min(box[axis], p[axis]); box[axis + 3] = Math.max(box[axis + 3], p[axis]);
              }
            }
      }
    });
    for (const [key, b] of [...cells].sort(([a], [b]) => a.localeCompare(b))) {
      if (b[4] - b[1] < .015) continue; // Horizontal deck skins are floors, not walls.
      rows.push([root.name, key, ...b.map((v, i) => (i < 3 ? Math.floor(v * 1000) : Math.ceil(v * 1000)) / 1000 || 0)]);
    }
  }
  return rows;
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--write')) {
  const rows = shipsOutline(await loadShipsArt());
  writeFileSync(new URL('../src/world/ships-outlines.js', import.meta.url),
    '// Collision skin from ships.glb and ships-scene.js. Rebuild: node tools/ships-outlines.mjs --write\n' +
    '// [root, cell, west, bottom, north, east, top, south], relative to the placed root.\n' +
    'export const SHIPS_OUTLINES = Object.freeze([\n' + rows.map(r => '  ' + JSON.stringify(r) + ',').join('\n') + '\n]);\n');
  console.log(`Deck Town: ${rows.length} model-derived collision cells.`);
}
