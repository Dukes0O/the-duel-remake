// The Iron Line is a view of the shared layout. It never writes a job or a save.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {IRON_LINE, ironLineLength, sampleIronLine} from './iron-line.js';
import {IRON_SEGMENTS, IRON_BRIDGE, IRON_DAM, IRON_CREST_PARTS, IRON_PORTAL_PARTS, IRON_GROUND_PATCHES, MULE_DIMENSIONS, ironGateParts} from './iron-line-layout.js';
import {createScrapWear, scrapNoise} from './scrap-look.js';

export const IRON_ASSETS = Object.freeze({mule: '/assets/models/wasteland/scablands/mule.glb',
  dam: '/assets/models/wasteland/scablands/dam.glb'});
const plain = name => name.replaceAll('_', ' ');
function named(root, name) {
  let found;
  root.traverse(node => { if (plain(node.name) === name) found = node; });
  if (!found) throw Error(`Iron Line art is missing ${name}.`);
  return found;
}

// Parts in the family file stand beside each other. Bring their authored rail
// origin to zero, keeping their local body and moving-part transforms intact.
function piece(source, name, x = 0, z = 0) {
  const group = new THREE.Group(), model = named(source, name).clone(true);
  model.position.x -= x; model.position.z -= z;
  group.add(model); group.name = name;
  return group;
}

function railTiles(source) {
  const root = new THREE.Group(); root.name = 'Iron Line rails and sleepers';
  const tile = piece(source, 'mule-rail', -4, 9);
  tile.updateMatrixWorld(true);
  const surfaces = [];
  tile.traverse(node => {
    if (node.isMesh) surfaces.push({geometry: node.geometry.clone().applyMatrix4(node.matrixWorld), material: node.material});
  });
  const buckets = new Map();
  for (const row of IRON_SEGMENTS) {
    const intervals = [[row.from, row.to]];
    if (row.route === 0) {
      const low = IRON_BRIDGE.metres - 12, high = IRON_BRIDGE.metres + 12;
      if (row.to > low && row.from < high) {
        intervals.length = 0;
        if (row.from < low) intervals.push([row.from, low]);
        if (row.to > high) intervals.push([high, row.to]);
      }
    }
    for (const [from, to] of intervals) {
      const t0 = (from - row.from) / (row.to - row.from), t1 = (to - row.from) / (row.to - row.from);
      const start = new THREE.Vector3(row.a.x, row.a.y, row.a.z).lerp(new THREE.Vector3(row.b.x, row.b.y, row.b.z), t0);
      const end = new THREE.Vector3(row.a.x, row.a.y, row.a.z).lerp(new THREE.Vector3(row.b.x, row.b.y, row.b.z), t1);
      const centre = start.clone().add(end).multiplyScalar(.5), direction = end.clone().sub(start), length = direction.length();
      direction.normalize();
      const across = new THREE.Vector3(-direction.z, 0, direction.x).normalize();
      const up = across.clone().cross(direction).normalize();
      const matrix = new THREE.Matrix4().makeBasis(direction, up, across)
        .scale(new THREE.Vector3(length / 8, 1, 1)).setPosition(centre);
      const key = `${Math.floor(centre.x / 128)}:${Math.floor(centre.z / 128)}`;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(matrix);
    }
  }
  for (const [key, matrices] of buckets) for (const surface of surfaces) {
    const mesh = new THREE.InstancedMesh(surface.geometry, surface.material, matrices.length);
    mesh.name = `Iron Line track ${key}`;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    mesh.receiveShadow = true; root.add(mesh);
  }
  return root;
}

function terrainPatches(material, backingMaterials, heightAt) {
  const root = new THREE.Group(); root.name = 'Iron Line prepared ground';
  const restore = [];
  // This material already knows the land's world position. Give the detailed
  // terrain sole ownership of these rectangles, including the channel floor.
  for (const backing of backingMaterials) {
    const before = backing.onBeforeCompile, key = backing.customProgramCacheKey.bind(backing);
    restore.push(() => { backing.onBeforeCompile = before; backing.customProgramCacheKey = key; backing.needsUpdate = true; });
    backing.customProgramCacheKey = () => key() + '-iron-line-patches';
    backing.onBeforeCompile = (shader, renderer) => {
      before?.call(backing, shader, renderer);
      const holes = IRON_GROUND_PATCHES.map(p =>
        `if(abs(vGroundPos.x-(${p.x.toFixed(5)}))<${p.halfX.toFixed(1)}&&abs(vGroundPos.z-(${p.z.toFixed(5)}))<${p.halfZ.toFixed(1)})discard;`).join('\n');
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', `void main() {\n${holes}`);
    };
    backing.needsUpdate = true;
  }
  for (const p of IRON_GROUND_PATCHES) {
    const columns = p.halfX * 2 / p.cell, rows = p.halfZ * 2 / p.cell, vertices = [], indices = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
      const x = p.x - p.halfX + i * p.cell, z = p.z - p.halfZ + j * p.cell;
      vertices.push(x, heightAt(x, z) + .025, z);
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i, b = a + columns + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material); mesh.name = `Iron Line ${p.id} terrain`;
    mesh.receiveShadow = true; root.add(mesh);
  }
  root.userData.restore = () => restore.forEach(fn => fn());
  return root;
}

// The dark rectangle beside the loop is the Salt Road's terminal ribbon, not
// the rail pad. Its old 12 m triangles follow the coarse land and cut through
// the newly graded shoulder. Re-lay only this crossing and fade its dead end.
// Listen for lazy road pieces and restore them when this switched scene leaves.
function joinLoopRoad(roads, heightAt) {
  if (!roads || !heightAt) return () => {};
  const patch = IRON_GROUND_PATCHES.find(p => p.id === 'deck-town-loop');
  const road = roads.pieces.find(p => p.road.id === 'salt-road')?.road;
  if (!road) return () => {};
  const changed = new Map();
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function prepare(mesh) {
    if (!mesh.name.startsWith(road.name + ',') || changed.has(mesh)) return;
    const original = mesh.geometry; original.computeBoundingBox();
    const box = original.boundingBox;
    if (box.max.x < patch.x - patch.halfX || box.min.x > patch.x + patch.halfX ||
      box.max.z < patch.z - patch.halfZ || box.min.z > patch.z + patch.halfZ) return;
    const positions = [], coordinates = [], source = original.attributes.position, uv = original.attributes.aRoad;
    const indices = original.index.array;
    const vertex = (a, b, c, u, v) => {
      const blend = get => get(a) * (1 - u - v) + get(b) * u + get(c) * v;
      const x = blend(i => source.getX(i)), z = blend(i => source.getZ(i)), oldY = blend(i => source.getY(i));
      const edge = Math.max(Math.abs(x - patch.x) - patch.halfX + 24, Math.abs(z - patch.z) - patch.halfZ + 24);
      const weight = 1 - smooth(edge / 24);
      positions.push(x, oldY + (heightAt(x, z) + .065 - oldY) * weight, z);
      coordinates.push(blend(i => uv.getX(i)), blend(i => uv.getY(i)));
    };
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3);
      const xs = [a, b, c].map(k => source.getX(k)), zs = [a, b, c].map(k => source.getZ(k));
      const touches = Math.max(...xs) > patch.x - patch.halfX && Math.min(...xs) < patch.x + patch.halfX &&
        Math.max(...zs) > patch.z - patch.halfZ && Math.min(...zs) < patch.z + patch.halfZ;
      const steps = touches ? 8 : 1;
      for (let row = 0; row < steps; row++) for (let column = 0; column < steps - row; column++) {
        vertex(a, b, c, row / steps, column / steps);
        vertex(a, b, c, (row + 1) / steps, column / steps);
        vertex(a, b, c, row / steps, (column + 1) / steps);
        if (column + row + 1 < steps) {
          vertex(a, b, c, (row + 1) / steps, column / steps);
          vertex(a, b, c, (row + 1) / steps, (column + 1) / steps);
          vertex(a, b, c, row / steps, (column + 1) / steps);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aRoad', new THREE.Float32BufferAttribute(coordinates, 2));
    geometry.computeVertexNormals(); geometry.computeBoundingSphere();
    const before = mesh.material, material = before.clone();
    material.onBeforeCompile = (shader, renderer) => {
      before.onBeforeCompile.call(before, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `
        float loopBlend=1.-smoothstep(130.,185.,length(vRoadPos.xz-vec2(${patch.x.toFixed(5)},${patch.z.toFixed(5)})));
        float loopEdge=1.-smoothstep(.55,1.15,abs(vRoad.x)+rWide.g*.12);
        float loopEnd=smoothstep(0.,32.,${road.length.toFixed(5)}-vRoad.y);
        diffuseColor.a*=mix(1.,loopEdge*loopEnd,loopBlend);
        #include <alphatest_fragment>`);
    };
    material.customProgramCacheKey = () => before.customProgramCacheKey() + '-iron-loop-join';
    changed.set(mesh, {geometry: original, material: before}); mesh.geometry = geometry; mesh.material = material;
  }
  function restore(mesh) {
    const before = changed.get(mesh); if (!before) return;
    mesh.geometry.dispose(); mesh.material.dispose();
    mesh.geometry = before.geometry; mesh.material = before.material; changed.delete(mesh);
  }
  const added = event => prepare(event.child), removed = event => restore(event.child);
  roads.group.children.forEach(prepare);
  roads.group.addEventListener('childadded', added); roads.group.addEventListener('childremoved', removed);
  return () => {
    roads.group.removeEventListener('childadded', added); roads.group.removeEventListener('childremoved', removed);
    for (const mesh of changed.keys()) restore(mesh);
  };
}

// The lake camera sees the upstream shell, not the photographed downstream
// face. Give that shell metre-sized pours and crest runoff without
// projecting the downstream doors onto its back.
function lakeConcrete({portal = false} = {}) {
  // The portal faces the sun; its albedo must leave room for visible staining
  // after tone mapping, rather than clipping the entire pour to chalk white.
  const material = new THREE.MeshStandardMaterial({color: portal ? 0x58544b : 0xb4afa0, roughness: .97,
    // Closed portal pours need only their outward-facing surfaces.
    side: portal ? THREE.FrontSide : THREE.DoubleSide});
  material.onBeforeCompile = shader => {
    shader.uniforms.ironNoise = {value: scrapNoise()};
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 ironPosition;\nvarying vec3 ironNormal;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        ironNormal=normal;
        ironPosition=(modelMatrix*vec4(transformed,1.0)).xyz-vec3(${IRON_DAM.x.toFixed(5)},${IRON_DAM.y},${IRON_DAM.z.toFixed(5)});`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nuniform sampler2D ironNoise;\nvarying vec3 ironPosition;\nvarying vec3 ironNormal;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 concreteBase=diffuseColor.rgb;
        // The entrance turns with the railway. Its pours and runs need its
        // own face coordinates, including the return walls.
        ${portal ? `vec3 local=mat3(${Math.cos(IRON_DAM.gateHeading).toFixed(8)},0.,${Math.sin(IRON_DAM.gateHeading).toFixed(8)},
          0.,1.,0.,${(-Math.sin(IRON_DAM.gateHeading)).toFixed(8)},0.,${Math.cos(IRON_DAM.gateHeading).toFixed(8)})*ironPosition;
        vec2 p=vec2(abs(ironNormal.x)>.5 ? local.z : local.x,local.y);` : 'vec2 p=ironPosition.xy;'}
        float grain=texture2D(ironNoise,p*.42).g;
        float cloud=texture2D(ironNoise,p*.027).r;
        vec2 pour=floor((p+vec2(75.,0.))/vec2(11.,3.8));
        float tone=${portal ? 'cloud' : 'fract(sin(dot(pour,vec2(12.9898,78.233)))*43758.5453)'};
        vec2 joint=abs(fract((p+vec2(75.,0.))/vec2(11.,3.8))-.5);
        float seam=max(smoothstep(.488,.499,joint.x),smoothstep(.477,.499,joint.y));
        float run=texture2D(ironNoise,vec2(p.x*.063+cloud*.035,p.y*.014)).b;
        float fineRun=texture2D(ironNoise,vec2(p.x*.217,p.y*.023)).b;
        float wet=smoothstep(.44,.73,run*.7+fineRun*.3+grain*.055)*(.12+.88*smoothstep(9.,53.,p.y));
        float waterline=exp(-abs(p.y-35.+cloud*1.4)*1.3);
        float crack=1.-smoothstep(.025,.10,abs(mod(p.x+sin(p.y*.65)*.24+sin(p.y*2.1)*.07+12.,27.)-13.5));
        float overflow=(1.-smoothstep(4.5,8.5,abs(p.x-33.+(cloud-.5)*2.)))
          *smoothstep(2.,12.,p.y)*(1.-smoothstep(47.5,49.,p.y));
        wet=max(wet,overflow*(1.15+grain*.3));
        float repair=${portal ? 'smoothstep(.59,.74,cloud+grain*.06)' : 'step(.78,tone)*smoothstep(.42,.58,cloud+grain*.12)'};
        diffuseColor.rgb*=.72+grain*.35+cloud*.25+tone*.14;
        ${portal ? 'diffuseColor.rgb*=1.-wet*.65;' : 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.085,.068),wet*.48+waterline*.12);'}
        diffuseColor.rgb*=1.-seam*.22-crack*.3;
        ${portal ? 'diffuseColor.rgb*=1.-repair*.3;' : 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.32,.27),repair*.23);'}
        ${portal ? `
        // Runoff starts at the exposed pours and the gate's rusty fittings.
        float crownRun=smoothstep(.36,.64,run*.7+fineRun*.3)*(.6+.4*smoothstep(0.,12.,p.y));
        float footDamp=(1.-smoothstep(0.,2.5+cloud,p.y))*.28;
        float gateRust=exp(-abs(abs(local.x)-3.25)*2.4)*(1.-smoothstep(4.6,6.4,p.y));
        float rust=crownRun*.5+gateRust*.48*(.45+fineRun*.55);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.012,.005),rust);
        diffuseColor.rgb*=1.-footDamp;
        // The shallow upper pours are exposed, bleached concrete. Strong
        // metre-wide runs alias into tiles across their narrow risers.
        diffuseColor.rgb=mix(diffuseColor.rgb,concreteBase*(.88+cloud*.2+grain*.1),
          smoothstep(10.8,16.,local.y)*.92);
        ` : ''}`);
  };
  material.customProgramCacheKey = () => `iron-lake-concrete-4-${portal ? 'portal' : 'wall'}`;
  return material;
}

function makeGate(plate) {
  const root = new THREE.Group(); root.name = 'Iron Line rail gate';
  root.position.set(IRON_DAM.x, IRON_DAM.y, IRON_DAM.z); root.rotation.y = IRON_DAM.gateHeading;
  const wear = createScrapWear({paint: .4, dustTop: .7});
  const steel = wear.apply(plate.clone());
  steel.color.setHex(0x888780); steel.metalness = .2; steel.roughness = .73;
  const iron = wear.apply(new THREE.MeshStandardMaterial({color: 0x414747, metalness: .2, roughness: .76}));
  const states = [false, true].map(broken => {
    const group = new THREE.Group(); group.name = broken ? 'Rail gate broken' : 'Rail gate whole';
    for (const part of ironGateParts(broken)) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(part.width, part.height, part.depth), part.leaf ? steel : iron);
      mesh.name = part.id; mesh.position.set(part.x, part.y + part.height / 2, part.z);
      mesh.rotation.order = 'YXZ'; mesh.rotation.y = part.heading;
      mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
      if (!part.leaf) {
        // Recess the web between broad flanges: a steel portal, not square
        // concrete posts. Everything stays inside the layout's solid bounds.
        const header = part.id === 'rail-gate-header';
        mesh.geometry.dispose();
        mesh.geometry = new THREE.BoxGeometry(header ? part.width : .18,
          header ? .18 : part.height, part.depth);
        for (const side of [-1, 1]) {
          const flange = new THREE.Mesh(new THREE.BoxGeometry(part.width, part.height, .09), iron);
          flange.position.z = side * (part.depth / 2 - .045); mesh.add(flange);
          const count = header ? 10 : 7;
          for (let i = 0; i < count; i++) {
            const bolt = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .045, 6), steel);
            bolt.rotation.x = Math.PI / 2;
            bolt.position.set(header ? (i / (count - 1) - .5) * (part.width - .3) : 0,
              header ? 0 : (i / (count - 1) - .5) * (part.height - .3), side * (part.depth / 2 - .02));
            mesh.add(bolt);
          }
        }
        continue;
      }
      // Both poses carry the very same plate, ribs and bolts. Only the rigid
      // pose changes; the shared layout gives collision its rotated bounds.
      mesh.geometry.dispose();
      mesh.geometry = new THREE.BoxGeometry(3, 5.1, .3);
      if (part.fallen) mesh.rotation.x = -Math.PI / 2;
      // Riveted rails on both faces give the plate its thickness and fabrication.
      for (const sign of [-1, 1]) for (const band of [-.32, .32]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(2.94, .16, .11), iron);
        rib.position.set(0, band * 5.1, sign * .205);
        mesh.add(rib);
      }
      for (const face of [-1, 1]) for (const sign of [-1, 1]) {
        const brace = new THREE.Mesh(new THREE.BoxGeometry(.13, 4.8, .1), iron);
        brace.rotation.z = sign * .48; brace.position.z = face * .2; mesh.add(brace);
      }
      for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .035, 6), steel);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(side * 1.32, (i - 1.5) * 1.35, .175);
        mesh.add(bolt);
      }
    }
    root.add(group); return group;
  });
  wear.follow(root);
  return {root, setBroken(value) { states[0].visible = !value; states[1].visible = value; }};
}

export function createIronLineScene({loadAsset = path => new GLTFLoader().loadAsync(path), heightAt,
  groundMaterial, backingMaterials = []} = {}) {
  const group = new THREE.Group(); group.name = 'The Iron Line';
  let retired = false, elapsed = 0, gate, train, ground, restoreRoads;
  const sources = [], cars = [];
  const ready = Promise.all(Object.values(IRON_ASSETS).map(loadAsset)).then(([mule, dam]) => {
    sources.push(mule.scene, dam.scene);
    if (retired) { dispose(); return false; }
    for (const source of sources) source.traverse(node => { if (node.isMesh) { node.castShadow = true; node.receiveShadow = true; } });
    const damModel = dam.scene.clone(true);
    const hidden = [];
    damModel.traverse(node => { if (/spillway-wreck/.test(node.name)) hidden.push(node); });
    for (const node of hidden) node.removeFromParent();
    damModel.name = 'Dry Dam'; damModel.position.set(IRON_DAM.x, IRON_DAM.y, IRON_DAM.z); group.add(damModel);
    let plate, concrete;
    dam.scene.traverse(node => {
      if (node.material?.name === 'Dam / old plated steel') plate = node.material;
      if (node.material?.name === 'Dam / cracked aggregate concrete') concrete = node.material;
    });
    if (!plate || !concrete) throw Error('Iron Line dam steel or concrete material is missing.');
    const upstream = lakeConcrete(), crestSteel = plate.clone();
    // The GLB pier normals point outwards. Its dark photo was multiplied
    // into a finish that the adjacent wall draws without a photo. Share the
    // wall material so equal-facing concrete gets the same albedo and light.
    const portalConcrete = lakeConcrete({portal: true});
    crestSteel.color.setHex(0x777975); crestSteel.metalness = .2; crestSteel.roughness = .78;
    damModel.traverse(node => {
      if (!node.isMesh) return;
      if (node.material?.name !== 'Dam / cracked aggregate concrete') return;
      if (/^(damface|dam-buttress-shell-\d+)$/.test(node.parent?.name ?? '')) node.material = upstream;
      if (node.name.startsWith('dam-buttress-lake-')) node.material = upstream;
    });
    for (const part of IRON_CREST_PARTS) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(part.width, part.height, part.depth), crestSteel);
      mesh.name = part.id; mesh.position.set(part.x, part.y + part.height / 2, part.z);
      mesh.castShadow = true; mesh.receiveShadow = true; damModel.add(mesh);
    }
    const portal = new THREE.Group(); portal.name = 'Dam foot rail portal';
    portal.position.set(IRON_DAM.x, IRON_DAM.y, IRON_DAM.z); portal.rotation.y = IRON_DAM.gateHeading;
    for (const part of IRON_PORTAL_PARTS) {
      const geometry = new THREE.BoxGeometry(part.width, part.height, part.depth);
      const mesh = new THREE.Mesh(geometry, portalConcrete);
      mesh.name = part.id; mesh.position.set(part.x, part.y + part.height / 2, part.z);
      mesh.castShadow = true; mesh.receiveShadow = true; portal.add(mesh);
    }
    group.add(portal);
    gate = makeGate(plate); gate.setBroken(false); group.add(gate.root);
    group.add(railTiles(mule.scene));
    const bridge = piece(mule.scene, 'mule-bridge-span', -30, 16);
    bridge.name = 'Iron Line bridge'; bridge.position.set(IRON_BRIDGE.x, IRON_BRIDGE.y, IRON_BRIDGE.z);
    // Two short approach boards join the rail bed to the inspection path between the sleepers.
    const run = 2.4, rise = .36;
    for (const end of [-1,1]) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(run,rise),.09,1.25),crestSteel);
      board.name = 'Bridge foot approach ' + end;
      board.userData.walkSupport = true;
      board.position.set(end*(IRON_BRIDGE.halfLength+run/2-.32),-.365,0);
      board.rotation.z = -end*Math.atan2(rise,run);
      bridge.add(board);
    }
    bridge.rotation.y = IRON_BRIDGE.heading - Math.PI / 2; group.add(bridge);
    train = new THREE.Group(); train.name = 'Iron Mule scenery'; train.visible = false; group.add(train);
    const rows = [['mule-cab', 6], ['cab-coupling', 12], ['mule-tank-wagon-1', MULE_DIMENSIONS.roofBehind['tank-wagon-1']],
      ['tank-wagon-1-coupling', 24.75], ['mule-tank-wagon-2', MULE_DIMENSIONS.roofBehind['tank-wagon-2']],
      ['tank-wagon-2-coupling', 37.75], ['mule-guard-wagon', 42.1], ['guard-wagon-coupling', 46.2],
      ['mule-box-wagon', 50.06]];
    for (const [name, behind] of rows) {
      const model = piece(mule.scene, name, -behind); train.add(model); cars.push({model, behind});
    }
    if (groundMaterial && heightAt) { ground = terrainPatches(groundMaterial, backingMaterials, heightAt); group.add(ground); }
    restoreRoads = joinLoopRoad(group.parent?.userData.roads, heightAt);
    group.userData.ready = true;
    return true;
  }).catch(error => { group.userData.error = String(error?.message ?? error); throw error; });

  function update(state, focus, dt = 0) {
    if (!group.userData.ready || retired) return;
    gate.setBroken(state?.gateBroken === true);
    train.visible = state?.owned === true;
    if (!train.visible) return;
    elapsed += Math.max(0, dt);
    const length = ironLineLength(IRON_LINE), travel = length - 140, cycle = elapsed * 8 % (2 * travel);
    const reverse = cycle > travel, front = 70 + (reverse ? 2 * travel - cycle : cycle);
    for (const {model, behind} of cars) {
      const p = sampleIronLine(IRON_LINE, front - behind);
      model.position.set(p.x, p.y, p.z); model.rotation.y = p.heading - Math.PI / 2;
    }
    const frontCar = cars[0].model.position;
    train.visible = !focus || Math.hypot(focus.x - frontCar.x, focus.z - frontCar.z) < 2200;
  }

  function dispose() {
    retired = true; ground?.userData.restore(); restoreRoads?.();
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const root of [group, ...sources]) root.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [].concat(node.material ?? [])) materials.add(material);
    });
    for (const material of materials) for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    geometries.forEach(value => value.dispose()); materials.forEach(value => value.dispose()); textures.forEach(value => value.dispose());
    group.clear(); sources.length = 0;
  }
  return {group, ready, update, dispose};
}
