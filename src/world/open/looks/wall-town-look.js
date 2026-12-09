import {missingTownThings} from '../wall-town-missing.js';
import {townPenChair} from '../wall-town-bell-rule.js';
// Ratchet round 3. All supports and openings still come from the ground slice.
// The walking cutter samples the same placed pieces before they are batched.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createFlameMaterial, createGroundGlowMaterial, createScrapWear} from '../../scrap-look.js';
import {createGrainWear} from './dace-look-kit.js';
import {corrugatedSurface} from './home-hens-look.js';
import {dressTown, isTownBus, townWreck} from './wall-town-detail.js';
import {createKeptCarry} from './wall-town-kept-look.js';
import {roomCamera} from '../building-view.js';
import {townBandPlaying} from '../wall-town-people-rule.js';
import {WALL_TOWN_PEOPLE} from '../content/wall-town-people.js';
import {STORY_FIGURES} from '../../jobs/story-people.js';

const COLORS = {tin: 0x817767, steel: 0x58646a, block: 0x8b8677, wood: 0x735238,
  rust: 0x92543b, rock: 0x675347, black: 0x282a27, glass: 0x213532, cloth: 0x8d8560, wreck: 0xffffff, sign: 0xffffff};

export function buildWallTown(town, inspectWalkingPart) {
  const group = new THREE.Group(); group.name = 'Ratchet';
  const batches = Object.fromEntries(Object.keys(COLORS).map(id => [id, []]));
  const {origin, floor} = town;
  // Keep each material in one draw. Authored room parts retain their ranges in
  // the merged geometry; entering a room changes only its drawing index.
  const cutawaySets = new Map(town.rooms.map(row => [row.id, {row, parts: []}]));
  const cutawayBatches = [];
  let roomPart = null, thing = null, support = null, fitting = null;
  const roomThings = new Map();
  const setThing = (row, name) => {
    thing = row && name ? row.id + '/' + name : null;
    if (thing && !roomThings.has(thing)) roomThings.set(thing, {id: thing, room: row.id, parts: [], bounds: new THREE.Box3()});
  };
  const setRoom = (row, side, height) => { roomPart = row?.room ? {row, side, height} : null; };
  const add = (kind, geometry) => {
    if (thing) {
      geometry.computeBoundingBox();
      roomThings.get(thing).bounds.union(geometry.boundingBox);
      geometry.userData.thing = thing;
    }
    if (roomPart) {
      const {row, height} = roomPart;
      let side = roomPart.side;
      if (!side) {
        // Dress is scoped to its authored building, never a nearby room.
        // High pieces belong to the roof; face-mounted pieces follow that wall.
        geometry.computeBoundingBox();
        const bounds = geometry.boundingBox, centre = bounds.getCenter(new THREE.Vector3());
        const [x, z] = row.at, [w, d, h] = row.size;
        if (bounds.min.y >= row.floor + h - .65) side = 'roof';
        else if (centre.z >= z + d / 2 - .35) side = 'south';
        else if (centre.z <= z - d / 2 + .35) side = 'north';
        else if (centre.x >= x + w / 2 - .35) side = 'east';
        else if (centre.x <= x - w / 2 + .35) side = 'west';
      }
      if (side) geometry.userData.cutaway = {room: row.id, side, height};
    }
    inspectWalkingPart?.(geometry, thing ?? fitting, support ?? geometry.userData.walkThrough);
    batches[kind].push(geometry);
    return geometry;
  };
  const box = (kind, x, y, z, w, h, d) => add(kind, new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  const beam = (kind, a, b, wide = .07) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), direction = end.clone().sub(start);
    const geo = new THREE.CylinderGeometry(wide, wide, direction.length(), 6);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    geo.translate(...start.add(end).multiplyScalar(.5).toArray()); add(kind, geo);
  };
  const local = p => [p.x - origin.x, p.y, p.z - origin.z];
  const plate = row => {
    const x = row.x - origin.x, z = row.z - origin.z;
    const xs = [x - row.halfX, x + row.halfX], zs = [z - row.halfZ, z + row.halfZ];
    for (const hole of row.holes ?? []) {
      xs.push(hole.x - origin.x - hole.halfX, hole.x - origin.x + hole.halfX);
      zs.push(hole.z - origin.z - hole.halfZ, hole.z - origin.z + hole.halfZ);
    }
    xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
      const mx = (xs[i - 1] + xs[i]) / 2, mz = (zs[j - 1] + zs[j]) / 2;
      if (row.holes?.some(hole => Math.abs(mx + origin.x - hole.x) < hole.halfX && Math.abs(mz + origin.z - hole.z) < hole.halfZ)) continue;
      const concrete = !row.roof && ['buggy-line', 'tyre-shop', 'armoury', 'show-night-box', 'wash-house'].some(id => row.id === 'ratchet/' + id + '/floor');
      box(row.roof ? 'tin' : concrete ? 'block' : 'wood', mx, row.y - .06, mz, xs[i] - xs[i - 1], .12, zs[j] - zs[j - 1]);
    }
  };
  for (const row of town.platforms) {
    // This shed has a single pitched skin; its walking support stays untouched.
    if (row.id === 'ratchet/buggy-line/roof') continue;
    const owner = town.rooms.find(room => row.id.startsWith(room.id + '/'));
    // The Flat Tyre's loft (and ground floor when below it) is also a ceiling.
    const roomDeck = owner && ['floor', 'loft', 'cellar'].some(name => row.id === owner.id + '/' + name);
    setRoom(row.roof || roomDeck ? owner : null, row.roof ? 'roof' : 'ceiling', row.y);
    // The loft balcony crosses the tyre-shop camera, outside that room's shell.
    // Hide its drawing with the near wall; its walking plate stays in the town.
    if (row.id === 'ratchet/flat-tyre/loft-window/balcony')
      setRoom(town.rooms.find(room => room.id === 'ratchet/tyre-shop'), 'south');
    support = 'walkable support plate';
    plate(row);
    support = null;
  }
  setRoom(null);
  for (const row of town.solids) {
    const x = row.x - origin.x, z = row.z - origin.z;
    if (row.kind === 'wreck') {
      add('wreck', townWreck(x, row.base, z, row.halfX * 2, row.height, row.halfZ * 2, Math.round(z + row.base)));
      continue;
    }
    const owner = town.buildings.find(building => row.id === building.id || row.id.startsWith(building.id + '/'));
    const kind = row.kind === 'rock' ? 'rock' : owner && isTownBus(owner) ? 'steel' : row.id.includes('armoury') ? 'block'
      : row.id.includes('show-night') ? 'steel' : row.id.includes('house-of-doors') ? 'wood' : 'tin';
    setRoom(owner, row.side);
    box(kind, x, row.base + row.height / 2, z, row.halfX * 2, row.height, row.halfZ * 2);
  }
  setRoom(null);
  // A sloping walking plane under treads keeps the existing foot mover smooth.
  for (const row of town.ramps) {
    setRoom(row.id === 'loft-road' ? town.rooms.find(room => room.id === 'ratchet/tyre-shop') : null, 'south');
    const a = local(row.from), b = local(row.to), dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz);
    const nx = dz / length * row.width / 2, nz = -dx / length * row.width / 2;
    const points = [[a[0] - nx, a[1], a[2] - nz], [a[0] + nx, a[1], a[2] + nz],
      [b[0] - nx, b[1], b[2] - nz], [b[0] + nx, b[1], b[2] + nz]];
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    support = 'walkable ramp and treads';
    geometry.setIndex([0, 2, 1, 1, 2, 3]); geometry.computeVertexNormals(); add('wood', geometry);
    if (row.kind === 'steps') for (let metre = .3; metre < length; metre += .6) {
      const t = metre / length, x = a[0] + dx * t, z = a[2] + dz * t, y = a[1] + (b[1] - a[1]) * t;
      beam('wood', [x - nx, y + .025, z - nz], [x + nx, y + .025, z + nz], .04);
    }
    support = null;
    if (row.id.startsWith('ledge-stair')) for (const side of [-1, 1]) {
      beam('rust', [a[0] + side * nx, a[1] + 1, a[2] + side * nz], [b[0] + side * nx, b[1] + 1, b[2] + side * nz], .04);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, x = a[0] + dx * t + side * nx, z = a[2] + dz * t + side * nz, y = a[1] + (b[1] - a[1]) * t;
        beam('rust', [x, y, z], [x, y + 1.05, z], .04);
      }
    }
    setRoom(null);
  }
  support = 'F ladder, hatch and rope handholds';
  for (const row of town.climbs) {
    const a = local(row.from), b = local(row.to);
    if (row.kind === 'rope') {
      // A taut hauling rope between the loft and the south shelf.
      beam('wood', [a[0], a[1] + 1.6, a[2]], [b[0], b[1] + 1.6, b[2]], .055);
      for (const p of [a, b]) beam('wood', p, [p[0], p[1] + 2.2, p[2]], .1);
    } else {
      for (const side of [-1, 1]) beam('wood', [a[0] + side * .45, a[1], a[2]], [b[0] + side * .45, b[1] + .7, b[2]], .06);
      const count = Math.ceil(Math.abs(b[1] - a[1]) / .3);
      for (let i = 0; i <= count; i++) {
        const t = i / Math.max(1, count), p = a.map((v, axis) => v + (b[axis] - v) * t);
        beam('wood', [p[0] - .45, p[1], p[2]], [p[0] + .45, p[1], p[2]], .045);
      }
    }
  }
  support = null;
  // Pipes use the same radii, floors and centres as the terrain's bore shader.
  for (const pipe of town.pipes) {
    if (pipe.visualOnly) continue;
    const a = local({...pipe.from, y: pipe.floor + pipe.inner}), b = local({...pipe.to, y: pipe.floor + pipe.inner});
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b), delta = end.clone().sub(start);
    const tube = new THREE.CylinderGeometry(pipe.inner, pipe.inner, delta.length(), 16, 1, true);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()));
    tube.userData.walkThrough = 'bore uses the terrain interior and its own clearance';
    tube.translate(...start.add(end).multiplyScalar(.5).toArray()); add('block', tube);
  }
  for (const way of town.ways) {
    const [x, y, z] = local(way.at);
    if (['roof', 'cellar'].includes(way.side)) {
      box('rust', x + 1.1, y + .2, z, .14, .4, 1.9);
      continue;
    }
    if (['board', 'sheet', 'bars'].includes(way.kind)) {
      const p = local(way.outside), side = way.normal;
      box(way.kind === 'board' ? 'wood' : 'rust', p[0] + (side.z ? 1 : 0), y + .8, p[2] + (side.x ? 1 : 0), .16, 1.6, .28);
    }
  }
  // Distinct silhouettes without a new art asset: bus windows, patched roofs,
  // tin market awnings, open door frames and the forty-one reused front doors.
  for (const row of town.buildings) {
    if (row.existing) continue;
    const [x, z] = row.at, [w, d, h] = row.size, y = row.floor;
    // Bus glazing, including the two additional bus homes, is dressed once in
    // wall-town-detail so its frames and panes cannot drift apart.
    if (row.style === 'stalls') for (let i = 0; i < 8; i++) {
      const sx = x - w / 2 + 3 + i * 6;
      box('tin', sx, y + 2.9, z - 4, 5.7, .1, 3.2);
      box('wood', sx, y + .8, z - 4, 5.5, 1.6, 1);
      for (const side of [-1, 1]) beam('wood', [sx + side * 2.75, y, z - 5.3], [sx + side * 2.75, y + 3, z - 5.3]);
    }
  }
  // Bell post, empty trader pitches, hen run, the scrap heap and Hook crane.
  fitting = 'ratchet/bell';
  beam('wood', [103, floor, -10], [103, floor + 6, -10], .16);
  for (let i = 0; i < 3; i++) box('steel', 103 + (i - 1) * .5, floor + 5.4, -10, .3, .6, .3);
  add('rust', new THREE.CylinderGeometry(.65, .65, .3, 12).rotateX(Math.PI / 2).translate(103, floor + 4, -10));
  fitting = null;
  for (const x of [38, 49, 60]) for (const side of [-1, 1]) box('wood', x + side * 3, floor + .04, -7, .1, .08, 5);
  for (let x = 60; x <= 69; x += 3) for (const z of [-67, -58]) beam('wood', [x, floor, z], [x, floor + 1.5, z], .05);
  for (const z of [-67, -58]) for (const y of [.5, 1, 1.5]) beam('rust', [60, floor + y, z], [69, floor + y, z], .015);
  fitting = 'ratchet/scrap-heap';
  for (let i = 0; i < 9; i++) box(i % 2 ? 'rust' : 'steel', 99 + i % 3 * 1.5, floor + .5 + Math.floor(i / 3) * .6, -54 + i % 2, 2, .6, 1.5);
  fitting = 'ratchet/hook-crane';
  beam('rust', [167, floor, -59], [167, floor + 12, -59], .3);
  beam('rust', [167, floor + 12, -59], [157, floor + 11, -59], .2);
  beam('black', [158, floor + 11, -59], [158, floor + 4, -59], .05);
  add('wreck', townWreck(158, floor + 2.6, -59, 2, 1.4, 4.4, 7));
  fitting = null;
  // The back doorway is an opening in rock, with a steel frame at the old rim.
  for (const z of [-18, -14]) box('steel', 24, floor + 1.6, z, .25, 3.2, .25);
  box('steel', 24, floor + 3.2, -16, .3, .3, 4.25);

  const details = dressTown(town, {add, box, beam, setRoom, setThing});
  // The room cutaway owns the indices. Keep the short latch at the tail of
  // the steel positions; it folds into its post without another draw.
  const {anchor, shortLinks} = details.gateLatch;
  const latchVertices = shortLinks.reduce((n, link) => n + link.index.count, 0);
  for (const link of shortLinks) inspectWalkingPart?.(link, 'gate-latch');
  batches.steel.push(...shortLinks);
  let setGateClosed;
  const wear = createScrapWear({paint: .45, dustTop: 1.1});
  const grain = createGrainWear({bleach: .22, blotch: .5, dusty: .25});
  const wearFloor = new THREE.Object3D(); wearFloor.position.y = floor; group.add(wearFloor);
  const tin = corrugatedSurface();
  const wreckMap = typeof document === 'undefined' ? null : new THREE.TextureLoader().load('/assets/textures/rats-nest-wrecks.jpg');
  if (wreckMap) {wreckMap.flipY = false; wreckMap.colorSpace = THREE.SRGBColorSpace;}
  const rockMap = typeof document === 'undefined' ? null : new THREE.TextureLoader().load('/assets/textures/granite-cliff.png');
  if (rockMap) {rockMap.colorSpace = THREE.SRGBColorSpace; rockMap.wrapS = rockMap.wrapT = THREE.RepeatWrapping;}
  const bounce = {value: 0};
  for (const [kind, parts] of Object.entries(batches)) if (parts.length) {
    // Rock needs one projection per fracture face. Smoothed vertex normals
    // switch UV axes inside a triangle and stretch the shelf into grey stripes.
    if (kind === 'rock') parts.forEach((part, i) => {
      if (!part.index) return;
      const flat = part.toNonIndexed(); flat.computeVertexNormals();
      part.dispose(); parts[i] = flat;
    });
    // All geometry has the same attributes before merging. UVs on tin are in metres.
    for (const part of parts) {
      const positions = part.attributes.position, normals = part.attributes.normal;
      if (!normals) part.computeVertexNormals();
      if (!part.attributes.uv) part.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(positions.count * 2), 2));
      if (!part.attributes.color) {
        const colors = new Float32Array(positions.count * 3); colors.fill(1);
        part.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      }
      if (kind === 'rock') for (let i = 0; i < positions.count; i++) {
        const n = part.attributes.normal;
        const horizontal = Math.abs(n.getY(i)) > .65;
        part.attributes.uv.setXY(i, (!horizontal && Math.abs(n.getX(i)) > .5 ? positions.getZ(i) : positions.getX(i)) / 4.7,
          (horizontal ? positions.getZ(i) : positions.getY(i) - floor) / 4.7);
      }
      if (kind === 'tin') for (let i = 0; i < positions.count; i++) {
        const n = part.attributes.normal, x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
        part.attributes.uv.setXY(i, (Math.abs(n.getX(i)) > .5 ? z : x) / .912,
          (Math.abs(n.getY(i)) > .5 ? z : y - floor) / 3);
      }
    }
    const converted = parts.map(part => part.index ? part.toNonIndexed() : part);
    const geometry = mergeGeometries(converted);
    let start = 0;
    const ranges = converted.map((part, i) => {
      const count = part.attributes.position.count;
      const owner = parts[i].userData.thing;
      const range = {kind, start, count, owner, ...parts[i].userData.cutaway};
      if (owner) roomThings.get(owner).parts.push(range);
      start += count;
      if (range.room) cutawaySets.get(range.room).parts.push(range);
      return range;
    });
    const indices = new Uint32Array(start);
    for (let i = 0; i < start; i++) indices[i] = i;
    geometry.setIndex(new THREE.BufferAttribute(indices, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setDrawRange(0, start);
    if (kind === 'steel') {
      const position = geometry.attributes.position;
      const first = position.count - latchVertices;
      const closed = position.array.slice(first * 3);
      let previous;
      setGateClosed = show => {
        if (previous === show) return;
        previous = anchor.visible = show;
        if (show) position.array.set(closed, first * 3);
        else for (let i = first; i < position.count; i++) position.setXYZ(i, closed[0], closed[1], closed[2]);
        position.addUpdateRange(first * 3, closed.length);
        position.needsUpdate = true;
      };
      setGateClosed(false);
    }
    cutawayBatches.push({geometry, ranges});
    for (let i = 0; i < converted.length; i++) if (converted[i] !== parts[i]) converted[i].dispose();
    const material = new THREE.MeshStandardMaterial({color: COLORS[kind], vertexColors: true, roughness: .94, side: THREE.DoubleSide});
    if (kind === 'rock') {material.flatShading = true; material.color.set(0xffffff); material.map = rockMap; material.bumpMap = rockMap; material.bumpScale = .16;}
    if (kind === 'tin') {Object.assign(material, tin); material.color.set(0xffffff);}
    else if (kind === 'wreck') {material.map = wreckMap; material.color.set(0xffffff);}
    else if (kind === 'sign') {material.map = details.signs; material.color.set(0xffffff);}
    else if (['steel', 'rust'].includes(kind)) wear.apply(material);
    else grain.apply(material);
    // Cheap reflected town light preserves painted/rock detail between the
    // actual warm pools. It is local to these materials, never a world light.
    const finish = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.onBeforeCompile = shader => {
      finish(shader); shader.uniforms.uTownBounce = bounce;
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTownBounce;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.6,.72,1.0) * uTownBounce;');

    };
    material.customProgramCacheKey = () => key + '/ratchet-3/' + kind;
    const mesh = new THREE.Mesh(geometry, material); mesh.name = 'Ratchet/' + kind;
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    for (const part of parts) part.dispose();
  }
  // One draw for all lit panes, one for both fire plumes, one for their pools.
  // Point lights have no shadow maps. The day phase disables this whole group.
  const lit = new THREE.Group(); lit.name = 'Ratchet/town light'; lit.visible = false; group.add(lit);
  // Dark panes first: drawRange extinguishes dusk-only panes without another
  // material, draw or hidden bright rectangle. Lights follow the same schedule.
  const rank = pane => pane.dark ? 2 : pane.band ? 1 : 0;
  const windows = [...details.windows].sort((a, b) => rank(b) - rank(a));
  const darkPaneCount = windows.filter(pane => pane.dark).length;
  const bandPaneCount = windows.filter(pane => pane.band).length;
  const panes = windows.map(pane => new THREE.PlaneGeometry(pane.w ?? 1.03, pane.h ?? .86).rotateY(pane.yaw)
    .translate(pane.x + Math.sin(pane.yaw) * .035, pane.y, pane.z + Math.cos(pane.yaw) * .035));
  const paneGeometry = mergeGeometries(panes); panes.forEach(g => g.dispose());
  const paneMaterial = new THREE.MeshBasicMaterial({color: 0xffb65c, side: THREE.DoubleSide});
  const paneMesh = new THREE.Mesh(paneGeometry, paneMaterial); paneMesh.name = 'Ratchet/warm windows'; lit.add(paneMesh);
  const flameMaterial = createFlameMaterial();
  // Keep scrap-look's flame fragment, with an explicit foot for each billboard.
  flameMaterial.vertexShader = `attribute vec3 aFoot; varying vec2 vUv;
    void main(){vUv=uv;vec3 foot=(modelMatrix*vec4(aFoot,1.0)).xyz;
    vec3 right=normalize(vec3(viewMatrix[0][0],0.0,viewMatrix[2][0]));
    gl_Position=projectionMatrix*viewMatrix*vec4(foot+right*position.x+vec3(0.0,position.y,0.0),1.0);}`;
  const flameParts = details.fires.map(fire => {
    const g = new THREE.PlaneGeometry(.9, 1.5).translate(0, .75, 0);
    g.setAttribute('aFoot', new THREE.Float32BufferAttribute(Array.from({length: 4}, () => [fire.x, fire.y + .87, fire.z]).flat(), 3));
    return g;
  });
  const flameGeometry = mergeGeometries(flameParts); flameParts.forEach(g => g.dispose());
  const flames = new THREE.Mesh(flameGeometry, flameMaterial); flames.name = 'Ratchet/barrel flames';
  flames.frustumCulled = false; lit.add(flames);
  const poolParts = details.fires.map(fire => new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2).translate(fire.x, fire.y + .08, fire.z));
  const poolGeometry = mergeGeometries(poolParts); poolParts.forEach(g => g.dispose());
  const poolMaterial = createGroundGlowMaterial();
  const pools = new THREE.Mesh(poolGeometry, poolMaterial); pools.name = 'Ratchet/barrel light pools'; lit.add(pools);
  const fireLights = details.fires.map(fire => {
    const light = new THREE.PointLight(0xff9c48, 85, 22, 2);
    light.position.set(fire.x, fire.y + 1.2, fire.z); lit.add(light); return light;
  });
  const windowLights = windows.map(pane => {
    const light = new THREE.PointLight(0xffba73, pane.lamp ? 55 : 30, pane.lamp ? 16 : 13, 2);
    light.position.set(pane.x + Math.sin(pane.yaw) * .5, pane.y, pane.z + Math.cos(pane.yaw) * .5); lit.add(light);
    return light;
  });
  group.userData.update = (seconds = 0, night = false, phase = night ? 'dusk' : 'day', darkSeconds = 0, extraSong = 0) => {
    placeDunkChair(phase);
    setGateClosed(phase === 'dusk' || phase === 'dark' || bellRinging);
    lit.visible = night; group.userData.night = night; bounce.value = night ? .085 : 0;
    const playing = townBandPlaying(phase, darkSeconds, extraSong);
    paneGeometry.setDrawRange(0, (phase === 'dark' ? darkPaneCount + (playing ? bandPaneCount : 0) : windows.length) * 6);
    windowLights.forEach((light, i) => {light.visible = phase !== 'dark' || !!windows[i].dark || !!windows[i].band && playing;});
    flameMaterial.uniforms.uTime.value = seconds;
    poolMaterial.uniforms.uTime.value = seconds;
    fireLights.forEach((light, i) => {light.intensity = 85 * (.91 + .06 * Math.sin(seconds * 9 + i) + .04 * Math.sin(seconds * 17 + i));});
  };
  group.position.set(origin.x, .015, origin.z);
  // The post's lit glass is the town's only displayed measure. Reading this
  // projection never creates a record or advances a rule.
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(.28, .46, .46),
    new THREE.MeshBasicMaterial({color: 0xffc05a}), 3);
  lamps.name = 'Ratchet/lit-lamps'; lamps.count = 1;
  for (let i = 0; i < 3; i++) lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(103 + (i - 1) * .5, floor + 5.4, -10));
  group.add(lamps);
  let bellRinging = false;
  const chair = new THREE.Group();
  chair.name = 'Ratchet/Sump-chair';
  const at = townPenChair(town);
  chair.position.set(at.x - origin.x, at.y, at.z - origin.z);
  // WALL-ASKS-LOOK: the six boards are the pen chair's walking outline and keep their places and sizes. The wood is worn
  // and grained like the town's; the rungs and the lower back rail are walked through.
  const chairWood = new THREE.MeshStandardMaterial({color: 0x4f3b2c, roughness: .95});
  grain.apply(chairWood);
  for (const [x, y, z, w, h, d] of [
    [0, .45, 0, .53, .07, .48], [0, .83, -.22, .53, .25, .06],
    [-.22, .24, .18, .06, .48, .06], [.22, .24, .18, .06, .48, .06],
    [-.22, .48, -.2, .06, .96, .06], [.22, .48, -.2, .06, .96, .06],
  ]) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), chairWood);
    part.position.set(x, y, z);
    chair.add(part);
  }
  const chairDress = new THREE.Mesh(mergeGeometries([
    ...[-.22, .22].map(x => new THREE.BoxGeometry(.035, .035, .36).translate(x, .14, -.01)),
    new THREE.BoxGeometry(.44, .035, .035).translate(0, .19, .18),
    new THREE.BoxGeometry(.44, .05, .03).translate(0, .6, -.22),
  ]), chairWood);
  chairDress.userData.walkThrough = 'the pen chair\'s rungs and lower back rail';
  chair.add(chairDress);
  // Dunk's chair stands at his post and faces the way he sits there (WALL-PEOPLE-POSTS gives the post no heading, so
  // he faces north, to the armoury door). Anyone seated with no seat of their own sits on the people drawing's
  // folding stool, which stays inside this chair's seat. When the town is dark he sleeps on that spot, and the chair
  // stands against the armoury wall beside him. Not a walking outline: walked through.
  const dunkPost = WALL_TOWN_PEOPLE.find(row => row.id === 'dunk').routine.day.at;
  const dunkStature = STORY_FIGURES[WALL_TOWN_PEOPLE.find(row => row.id === 'dunk').figure].height;
  // In its own group, as the pen chair is: the town's twelve batches stay twelve.
  const dunkChair = new THREE.Group(), dunkSeat = new THREE.Mesh(woodenChair(dunkStature * .263 + .012), chairWood);
  dunkChair.name = 'Ratchet/Dunk-chair';
  dunkSeat.userData.walkThrough = 'Dunk\'s chair';
  dunkSeat.castShadow = dunkSeat.receiveShadow = true;
  dunkChair.add(dunkSeat);
  const placeDunkChair = phase => {
    if (phase === 'dark') { dunkChair.position.set(dunkPost[0] - 2.5, floor, 40.62); dunkChair.rotation.y = Math.PI; }
    else { dunkChair.position.set(dunkPost[0], floor, dunkPost[1] - .033); dunkChair.rotation.y = 0; }
  };
  placeDunkChair('day');
  group.add(dunkChair);
  const penLamp = new THREE.PointLight(0xffc27d, 36, 10, 2);
  penLamp.position.set(at.x - origin.x - 2, at.y + 2.4, at.z - origin.z + 2);
  chair.visible = penLamp.visible = false;
  group.add(anchor, chair, penLamp);
  group.userData.updateLamps = (record, bell) => {
    lamps.count = Math.max(1, Math.min(3, record?.lamps ?? 1));
    bellRinging = bell?.remaining > 0;
    chair.visible = penLamp.visible = !!bell?.inPen;
  };
  wear.follow(wearFloor); grain.follow(wearFloor);
  for (const set of cutawaySets.values()) set.ceilings = [...new Set(set.parts.filter(p => p.side === 'ceiling').map(p => p.height))];
  let lastCutaway = '', lastRoom = null, lastMissing = '';
  const fixtures = new THREE.Group();
  fixtures.name = 'Ratchet/Kept fittings';
  group.add(fixtures);
  const panels = new Map();
  const sheet = new THREE.MeshStandardMaterial({color: COLORS.steel, roughness: .84});
  for (const frame of town.keptFrames ?? []) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(frame.halfX * 2, frame.height, frame.halfZ * 2), sheet);
    panel.name = frame.id + '/panel';
    panel.position.set(frame.x - origin.x, frame.base + frame.height / 2, frame.z - origin.z);
    panel.visible = false;
    panels.set(frame.id, panel);
    fixtures.add(panel);
  }
  for (const way of town.ways.filter(way => way.climb?.endsWith('/inside') &&
    ['ratchet/armoury', 'ratchet/show-night-box'].includes(way.building))) {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.8, .09, 1.8), sheet);
    lid.name = way.id + '/panel';
    lid.position.set(way.at.x - origin.x, way.at.y + .06, way.at.z - origin.z);
    lid.visible = false;
    panels.set(way.id, lid);
    fixtures.add(lid);
  }

  // What he wears and carries, drawn on his figure (wall-town-kept-look.js, WALL-KEPT-LOOK).
  const carry = createKeptCarry();
  fixtures.add(carry.group);
  group.userData.updateKeptDriver = (kept, worn, here, drawnShift, asks) => {
    const yaw = here.wallTownYaw;
    if (!Number.isFinite(yaw)) return carry.hide();
    let lift = null;
    // His figure stands on the drawn ground; the town's own group is lifted a little above it.
    const at = {x: here.x - origin.x, z: here.z - origin.z, yaw,
      get y() { lift ??= drawnShift?.(here.x, here.z, here.y, undefined, group) ?? 0; return here.y + lift - group.position.y; }};
    carry.update({kept, worn, asks, at, world: here});
  };
  group.userData.cutawaySets = cutawaySets;
  group.userData.roomThings = roomThings;
  for (const data of roomThings.values()) {
    const marker = new THREE.Object3D(); marker.name = data.id;
    marker.position.copy(data.bounds.getCenter(new THREE.Vector3()));
    marker.userData.lookOnly = true; marker.userData.parts = data.parts;
    group.add(marker);
  }
  // A door held open for a town person passing through it is drawn open (townDoorHeld, RATCHET-WALKS-OUTLINES).
  group.userData.updateRoom = (id, feet, kept, asks, held) => {
    const missing = missingTownThings(kept, asks);
    for (const [way, panel] of panels) panel.visible = !!kept && !kept.openings[way] && !held?.includes(way) &&
      !(id && way.startsWith(id + '/'));
    const missingKey = [...missing].join('/');
    const missingChanged = missingKey !== lastMissing;
    lastMissing = missingKey;
    const room = cutawaySets.get(id)?.row;
    const side = room && roomCamera(room, feet ?? room.floor).side;
    const hidden = range => missing.has(range.owner) || room && range.room === room.id && (range.side === 'roof' || range.side === side ||
      range.side === 'ceiling' && range.height > (feet ?? room.floor) + .6);
    // A floor crossing matters only where there is a loft or cellar ceiling.
    const key = room ? room.id + '/' + side + '/' + cutawaySets.get(id).ceilings.map(y => y > (feet ?? room.floor) + .6).join(',') : '';
    if (key === lastCutaway && !missingChanged) return;
    lastCutaway = key;
    const previousRoom = lastRoom;
    lastRoom = room?.id ?? null;
    for (const {geometry, ranges} of cutawayBatches) {
      if (!missingChanged && !ranges.some(range => range.room && (range.room === lastRoom || range.room === previousRoom))) continue;
      const indices = geometry.index.array;
      let count = 0;
      for (const range of ranges) if (!hidden(range)) {
        for (let i = range.start; i < range.start + range.count; i++) indices[count++] = i;
      }
      geometry.index.needsUpdate = true;
      geometry.setDrawRange(0, count);
    }
  };
  group.userData.draws = group.children.filter(child => child.isMesh).length;
  group.userData.dispose = () => { wreckMap?.dispose(); rockMap?.dispose(); details.signs?.dispose();
    group.traverse(node => { node.geometry?.dispose(); node.material?.dispose(); }); };
  return group;
}

// WALL-ASKS-LOOK: a plain wooden chair with a slatted back, its seat's top at `seat` and its front toward +z, in one
// geometry. Its centre is the middle of the seat on the ground.
function woodenChair(seat) {
  const parts = [], wide = .56, deep = .48, back = -.22, front = .2, side = .25;
  const piece = (w, h, d, x, y, z) => parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  piece(wide, .045, deep, 0, seat - .0225, -.01);
  for (const x of [-side, side]) {
    piece(.045, seat - .045, .045, x, (seat - .045) / 2, front);
    piece(.05, seat + .5, .05, x, (seat + .5) / 2, back);
    piece(.035, .035, front - back, x, .15, (front + back) / 2);
    piece(.035, .06, front - back - .04, x, seat - .08, (front + back) / 2);
  }
  piece(2 * side, .035, .035, 0, .21, front);
  piece(2 * side, .06, .03, 0, seat - .08, front);
  piece(2 * side + .05, .08, .04, 0, seat + .46, back);
  piece(2 * side, .05, .03, 0, seat + .1, back);
  for (const x of [-.12, 0, .12]) piece(.055, .3, .02, x, seat + .27, back);
  const chair = mergeGeometries(parts);
  for (const geometry of parts) geometry.dispose();
  return chair;
}
