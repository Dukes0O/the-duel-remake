import * as THREE from 'three';
import {applyNightWash} from './night-wash.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { renderedGroundHeight } from './rendered-ground.js';
import {COMBAT_TUNING} from './wasteland-tuning.js';

export const VEGETATION_CELL_SIZE = 200;
// Far-band firs (ARDENNES-FAR-FOREST-LIGHT) are drawn in bigger cells: they are small and many, so fewer, larger draws.
export const FAR_PINE_CELL_SIZE = 400;

// Keep source indices stable: cactus shape, height and tint must not change
// when a cell boundary splits the original feature list.
export function vegetationCells(features, size = VEGETATION_CELL_SIZE) {
  const cells = new Map();
  features.forEach((feature, index) => {
    const key = `${Math.floor(feature.x / size)}:${Math.floor(feature.z / size)}`;
    if (!cells.has(key)) cells.set(key, { key, entries: [] });
    cells.get(key).entries.push({ feature, index });
  });
  return [...cells.values()];
}

export function finishVegetationCell(mesh, key, entries) {
  mesh.castShadow = mesh.receiveShadow = true;
  // Bounds include the full transformed crown/arms, not just feature centers.
  // The small padding avoids clipping foliage on a numerical frustum boundary.
  mesh.computeBoundingBox(); mesh.boundingBox.expandByScalar(.02);
  mesh.computeBoundingSphere(); mesh.boundingSphere.radius += .02;
  mesh.userData.vegetationCell = { key, size: VEGETATION_CELL_SIZE, entries };
  return mesh;
}

// The courses whose forest mixes in beeches (`beech` on the course): the beech kit is shared.
const BEECH_COURSES = new Set(['ardennes-forest', 'eifel-crown', 'skylark-downs']);
export const usesBeeches = course => BEECH_COURSES.has(course?.def?.id) && !!course.def.beech;

// Presentation-only replacement of existing Ardennes trees; never draws simulation RNG. The kit's young beeches, as
// track-kit rows; the old beeches drawn as domes are `oldBeeches` below.
export function beechTreePlacements(course) { return beechTrees(course).kit; }
// The beeches drawn as a beech's dome (WHEEL-COURSES round 5), each `{tree, crown, light, scale}` in the course's
// tree order: a mature tree the circuit gave a `crown`, and on a course of domed beeches (`beech.domes`, Skylark
// Downs) every grove's beech, which the kit's young beech drew with a flat umbrella's crown at any size. A grove's
// beech keeps the scale the kit's would have had and its crown comes low (`low`); one in the far groves (60 m and more
// from every road, 9 to 22 m tall on Skylark Downs) is drawn in the light build, one nearer the road in the full
// build. On Ardennes and Eifel there are none.
export function oldBeeches(course) { return beechTrees(course).old; }
function beechTrees(course) {
  const spec=usesBeeches(course) ? course.def.beech : null;
  if (!spec) return {kit:[], old:[]};
  if (!Array.isArray(spec.groves) || !spec.groves.length || spec.groves.some(grove =>
      ![grove.s,grove.reach].every(Number.isFinite) || grove.s<0 || grove.s>=course.length || grove.reach<=0) ||
      !Array.isArray(spec.scales) || spec.scales.length!==3 || spec.scales.some(scale=>!Number.isFinite(scale)||scale<=0))
    throw Error('Ardennes beech needs finite authored groves and three scale variants.');
  if (spec.setback!==undefined && !(Number.isFinite(spec.setback)&&spec.setback>=0))
    throw Error('Ardennes beech setback must be a finite distance beyond the road edge.');
  if (spec.domes!==undefined && typeof spec.domes!=='boolean') throw Error('A course\'s domed beeches are on or off.');
  const rows=[], old=[];
  for (const tree of course.features.trees) {
    // Far-band trees (ARDENNES-FAR-FOREST) are never beeches, so the Ardennes and Eifel beech sets stay the accepted
    // ones. A course whose own hills are beech woods (`beech.farForest`, Skylark Downs) lets its far groves turn too.
    if (tree.farForest && spec.farForest!==true) continue;
    // On such a course a mature tree the circuit placed (`scenery.mature`, track-script-course.js) is a beech wherever
    // it stands, at its own scale; one with a `crown` is drawn as an old beech's dome below, not by the kit.
    if (tree.crown) { old.push(Object.freeze({tree, crown:tree.crown, light:false, scale:tree.scale})); continue; }
    if (!tree.mature && !spec.groves.some(grove=>Math.abs(tree.s-grove.s)<=grove.reach) ||
        Math.abs(tree.off)<course.roadHalfWidthAt(tree.s)+Math.max(course.def.scenery.forest?.from??0,spec.setback??0)) continue;
    let hash=2166136261;
    for (let i=0;i<tree.id.length;i++) hash=Math.imul(hash^tree.id.charCodeAt(i),16777619)>>>0;
    if (!tree.mature && hash%3===0) continue; // Keep actual firs interleaved inside each group.
    const scale=tree.mature?tree.scale:tree.scale*spec.scales[Math.floor(hash/3)%3];
    if (spec.domes===true && !tree.mature) {
      old.push(Object.freeze({tree, crown:'low', light:!!tree.farForest, scale}));
      continue;
    }
    rows.push(Object.freeze({id:'ardennes-beech',s:tree.s,lateral:tree.off,
      heading:tree.heading-course.at(tree.s).heading,scale,
      scenery:Object.freeze({kind:'tree',id:tree.id})}));
  }
  return {kit:rows, old};
}

export function addPineTrees(group, trees, course, {kits} = {}) {
  if (!trees.length) return;
  const selected=beechTreePlacements(course), ids=new Set(selected.map(row=>row.scenery.id));
  // Old beeches (WHEEL-COURSES round 5): drawn as domes from the beech kit's own leaves.
  const drawn=new Set(trees), domes=usesBeeches(course)?oldBeeches(course).filter(item=>drawn.has(item.tree)):[];
  if ((selected.length || domes.length) && kits?.status!=='ready') throw Error('Ardennes beech needs its prepared original track-kit owner.');
  const domed=new Set(domes.map(item=>item.tree.id));
  const allPines=selected.length||domes.length?trees.filter(tree=>!ids.has(tree.id)&&!domed.has(tree.id)):trees;
  // Far-band firs (60 m and more from every road) are drawn by their own light meshes below; the first band's cells
  // are exactly what they were before the far band existed.
  const farPines=allPines.filter(tree=>tree.farForest), pines=farPines.length?allPines.filter(tree=>!tree.farForest):allPines;
  const baseAssets = allPines.length?pineTreeAssets():null;
  let assets = baseAssets;
  if (assets && course?.def.scenery?.lampWash) {
    assets = {...assets, bark: assets.bark.clone(), needles: assets.needles.clone()};
    for (const [material, original] of [[assets.bark, baseAssets.bark], [assets.needles, baseAssets.needles]]) {
      material.onBeforeCompile = original.onBeforeCompile;
      material.customProgramCacheKey = original.customProgramCacheKey.bind(original);
      material.userData.sharedAsset = false;
      applyNightWash(material, course.def.scenery.lampWash);
    }
    // Texture objects remain owned by the live clones. Retire unused sources.
    baseAssets.bark.dispose();
    if (!farPines.length) baseAssets.needles.dispose();
  }
  const object = new THREE.Object3D();
  const instances = new Map(), active = new Set(), seen = new Set(), changed = new Set();
  const axis = new THREE.Vector3(), fall = new THREE.Quaternion(), yaw = new THREE.Quaternion(),
    rotation = new THREE.Quaternion(), matrix = new THREE.Matrix4();
  for (const { key, entries } of vegetationCells(pines)) {
    const trunks = new THREE.InstancedMesh(assets.trunk, assets.bark, entries.length);
    const leaves = new THREE.InstancedMesh(assets.crown, assets.needles, entries.length);
    trunks.name = `Pine trunks ${key}`; leaves.name = `Pine crowns ${key}`;
    // A tree with a `tint` (autumn colours, track-script-course.js) has its crown
    // coloured by it; the others in the cell stay white, which the shader reads as none.
    if (entries.some(({ feature }) => feature.tint)) {
      leaves.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(entries.length * 3).fill(1), 3);
      entries.forEach(({ feature }, i) => { if (feature.tint) leaves.instanceColor.setXYZ(i, ...feature.tint); });
    }
    entries.forEach(({ feature: tree }, i) => {
      const groundY=course?.def.expansion||course?.def.ridgeLandform?renderedGroundHeight(course,tree):tree.y;
      object.position.set(tree.x, groundY - .24, tree.z); object.rotation.set(0, tree.heading, 0); object.scale.setScalar(tree.scale); object.updateMatrix();
      trunks.setMatrixAt(i, object.matrix); leaves.setMatrixAt(i, object.matrix);
      instances.set(tree.id, {tree, index:i, meshes:[trunks,leaves], root:object.position.clone(), upright:object.matrix.clone(), progress:null});
    });
    group.add(finishVegetationCell(trunks, key, entries), finishVegetationCell(leaves, key, entries));
  }
  if (farPines.length) {
    const crown = farPineCrown();
    for (const { key, entries } of vegetationCells(farPines, FAR_PINE_CELL_SIZE)) {
      const crowns = new THREE.InstancedMesh(crown, baseAssets.needles, entries.length);
      crowns.name = `Far pine crowns ${key}`;
      if (entries.some(({ feature }) => feature.tint)) {
        crowns.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(entries.length * 3).fill(1), 3);
        entries.forEach(({ feature }, i) => { if (feature.tint) crowns.instanceColor.setXYZ(i, ...feature.tint); });
      }
      entries.forEach(({ feature: tree }, i) => {
        object.position.set(tree.x, tree.y - .24, tree.z); object.rotation.set(0, tree.heading, 0); object.scale.setScalar(tree.scale); object.updateMatrix();
        crowns.setMatrixAt(i, object.matrix);
        instances.set(tree.id, {tree, index:i, meshes:[crowns], root:object.position.clone(), upright:object.matrix.clone(), progress:null});
      });
      finishVegetationCell(crowns, key, entries);
      // Nothing out here is inside the sun's shadow box (45 m round the car), so the far firs neither cast a shadow
      // nor need the shadow-map draw; the material and its shadow lookups stay the near firs' own program.
      crowns.castShadow = false; crowns.userData.vegetationCell.size = FAR_PINE_CELL_SIZE;
      group.add(crowns);
    }
  }
  if (domes.length) {
    const parts=kits.beechParts?.();
    if (!parts) throw Error('Old beeches need the beech kit\'s leaves and bark.');
    // Two draws a cell: the dark body (trunk and heart) and the leaves (tops and undersides, all on the kit's own leaf
    // sprays), each part's colour carried on its vertices.
    const body=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}), leaves=parts.leaves.clone();
    leaves.color.setRGB(1,1,1); leaves.vertexColors=true; leaves.userData={...leaves.userData,sharedAsset:false};
    for (const crown of MATURE_BEECH_CROWNS) for (const light of [false, true]) {
      const own=domes.filter(item=>item.crown===crown&&item.light===light);
      if (!own.length) continue;
      const shape=matureBeechCrown(crown, {light}), build=`${crown}${light?' light':''}`;
      const looks=[[oldBeechBody(shape,parts.bark.color),body],[oldBeechLeaves(shape),leaves]];
      for (const geometry of Object.values(shape)) geometry.dispose();
      const scales=new Map(own.map(item=>[item.tree,item.scale]));
      for (const { key, entries } of vegetationCells(own.map(item=>item.tree), FAR_PINE_CELL_SIZE)) {
        const meshes=looks.map(([geometry,material])=>new THREE.InstancedMesh(geometry,material,entries.length));
        meshes.forEach((mesh,part)=>{mesh.name=`Old beech ${['body','leaves'][part]} ${build} ${key}`;});
        entries.forEach(({ feature: tree }, i) => {
          object.position.set(tree.x, tree.y - .24, tree.z); object.rotation.set(0, tree.heading, 0); object.scale.setScalar(scales.get(tree)); object.updateMatrix();
          for (const mesh of meshes) mesh.setMatrixAt(i, object.matrix);
          instances.set(tree.id, {tree, index:i, meshes, root:object.position.clone(), upright:object.matrix.clone(), progress:null});
        });
        for (const mesh of meshes) {
          finishVegetationCell(mesh, key, entries);
          // The full build includes the groves' beeches near the road, so it casts its shadow as the near firs do; the
          // light build stands in the far groves, beyond the sun's shadow box (45 m round the car).
          mesh.castShadow = !light; mesh.userData.vegetationCell.size = FAR_PINE_CELL_SIZE;
          group.add(mesh);
        }
      }
    }
  }
  if (selected.length) {
    const byId=new Map(trees.map(tree=>[tree.id,tree]));
    for (const [index,row] of kits.placements.entries()) if (row.id==='ardennes-beech' && ids.has(row.scenery?.id)) {
      const tree=byId.get(row.scenery.id), upright=kits.getPlacementPose(index);
      if (!tree || !upright || instances.has(tree.id)) throw Error('Ardennes beech binding is absent or duplicated.');
      instances.set(tree.id,{tree,index,kit:true,meshes:[],root:new THREE.Vector3().setFromMatrixPosition(upright),
        upright,drawScale:row.scale[0],progress:null});
    }
    if (selected.some(row=>!instances.has(row.scenery.id))) throw Error('Ardennes beech binding is incomplete.');
  }
  return state => {
    let changedKits=false;
    seen.clear(); changed.clear();
    const now = Number.isFinite(state?.stageTimeSec) ? state.stageTimeSec : 0;
    const events = state?.status === 'menu' ? [] : state?.brokenScenery || [];
    for (const event of events) {
      if (event.kind !== 'tree' || seen.has(event.id)) continue;
      const item = instances.get(event.id), length = Math.hypot(event.directionX, event.directionZ);
      if (!item || !Number.isFinite(event.atTime) || !Number.isFinite(length) || length < 1e-6) continue;
      seen.add(event.id); active.add(item);
      const progress = THREE.MathUtils.clamp((now - event.atTime) / .72, 0, 1);
      const hidden = event.outcome === 'obliterate' &&
        now - event.atTime >= COMBAT_TUNING.roadside.sceneryVisibleSeconds;
      const key = `${progress}:${event.outcome || ''}:${hidden}`;
      if (key === item.progress) continue;
      item.progress = key;
      const eased = progress * progress * (3 - 2 * progress);
      axis.set(event.directionZ / length, 0, -event.directionX / length);
      fall.setFromAxisAngle(axis, eased * 1.38);
      yaw.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, item.tree.heading);
      rotation.multiplyQuaternions(fall, yaw);
      const distance = event.outcome === 'knock' ?
        COMBAT_TUNING.roadside.sceneryKnockDistance * eased : 0;
      object.position.copy(item.root);
      object.position.x += (event.directionX || 0) * distance;
      object.position.z += (event.directionZ || 0) * distance;
      matrix.compose(object.position, rotation, object.scale.setScalar(hidden ? 0 : item.drawScale ?? item.tree.scale));
      for (const mesh of item.meshes) { mesh.setMatrixAt(item.index, matrix); changed.add(mesh); }
      if (item.kit) {kits.setPlacementPose(item.index,matrix,false);changedKits=true;}
    }
    for (const item of active) if (!seen.has(item.tree.id)) {
      for (const mesh of item.meshes) { mesh.setMatrixAt(item.index, item.upright); changed.add(mesh); }
      if (item.kit) {kits.setPlacementPose(item.index,item.upright,false);changedKits=true;}
      item.progress = null; active.delete(item);
    }
    for (const mesh of changed) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox(); mesh.boundingBox.expandByScalar(.02);
      mesh.computeBoundingSphere(); mesh.boundingSphere.radius += .02;
    }
    if (changedKits) kits.refresh();
  };
}

// An old beech (WHEEL-COURSES round 5): the shape of a mature open-grown beech, not the kit's young tree scaled up.
// The crown is a tall, full, rounded dome as broad as two thirds of the tree's height, built as a beech's crown
// grows: rounded masses of leaves, one on top, a ring of four over the shoulders, five round the middle and five
// low down, so its outline billows. `low` brings the crown down to an eighth of the height, as on the outside of a
// clump where the light reaches the lower limbs; `high` starts it at a third, over a short grey trunk. A dark heart
// fills each mass, so the crown is dense, and cards of the kit's own leaf sprays cover them, each turned to face out
// of its mass, so the edge is ragged and leafy; each card is lit as part of its mass and of the whole dome, so the
// sun lights the crown as rounded masses on one rounded form. Built for the kit's height at scale 1 (7.477 m), so a
// tree's scale means the same height as the kit beech's. The light build (`light`), for the far groves, has the same
// masses and outline from fewer, larger cards over one dark core, within the kit beech's own triangles.
export const MATURE_BEECH_CROWNS = Object.freeze(['low', 'high']);
// An old beech's colours: a heart darker than its leaves; leaves a greyer green than the kit's bright, yellow summer
// tint, and darker beneath. With the heart behind them the crown reads deep and dark green.
export const OLD_BEECH_COLOURS = Object.freeze({heart: 0x2c4522, leaves: 0x7a9466, underside: 0x55703f});
const painted = (geometry, color, uv) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (!uv) g.deleteAttribute('uv');
  const colors = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) { colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b; }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
};
const mergedPainted = parts => { const merged = mergeGeometries(parts); parts.forEach(g => g.dispose()); return merged; };
// The trunk in the kit's bark colour and the heart in its own, as one geometry.
export function oldBeechBody(shape, bark) {
  return mergedPainted([painted(shape.trunk, bark), painted(shape.heart, new THREE.Color(OLD_BEECH_COLOURS.heart))]);
}
// The leaves and their undersides, as one geometry on the kit's leaf sprays.
export function oldBeechLeaves(shape) {
  return mergedPainted([painted(shape.leaves, new THREE.Color(OLD_BEECH_COLOURS.leaves), true),
    painted(shape.underside, new THREE.Color(OLD_BEECH_COLOURS.underside), true)]);
}
export const MATURE_BEECH_TALL = 7.477;
export function matureBeechLobes(crown) {
  if (!MATURE_BEECH_CROWNS.includes(crown)) throw Error('An old beech\'s crown is low or high.');
  const tall = MATURE_BEECH_TALL, base = (crown === 'low' ? .125 : .33) * tall, lobes = [];
  // [height of the ring's centres, its distance from the trunk, the masses' radius, how many, turn]: in tree heights.
  const rings = [[.755, 0, .19, 1, 0], [.655, .13, .17, 4, .4], [base / tall + (.96 - base / tall) * .41, .17, .15, 5, 1.1],
    [base / tall + .14, .155, .14, 5, .2]];
  for (const [height, out, radius, count, turn] of rings) for (let k = 0; k < count; k++) {
    const angle = turn + k / count * Math.PI * 2 + .25 * Math.sin(k * 2.3 + turn * 5);
    const wobble = 1 + .08 * Math.sin(k * 3.7 + turn * 3);
    lobes.push({x: Math.sin(angle) * out * tall * wobble, y: height * tall, z: Math.cos(angle) * out * tall * wobble,
      radius: radius * tall * (1 + .06 * Math.cos(k * 1.9 + turn))});
  }
  return {tall, base, lobes};
}
export function matureBeechCrown(crown, {light = false} = {}) {
  const {tall, base, lobes} = matureBeechLobes(crown), card = (light ? .2 : .12) * tall, cover = light ? 1.5 : 2.2;
  const centre = new THREE.Vector3(0, (tall + base) / 2, 0), half = tall / 3, reach = (tall - base) / 2;
  const inside = (p, own) => lobes.some((lobe, i) => i !== own && p.distanceTo(new THREE.Vector3(lobe.x, lobe.y, lobe.z)) < lobe.radius * .92);
  const heartParts = [], leafParts = [], undersideParts = [], p = new THREE.Vector3(), q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 0, 1);
  let n = 0;
  lobes.forEach((lobe, own) => {
    if (!light) {
      const heart = new THREE.IcosahedronGeometry(lobe.radius * .85, 0);
      heart.translate(lobe.x, lobe.y, lobe.z); heartParts.push(heart);
    }
    // Points spread evenly over the mass's surface, as many as its size holds.
    const count = Math.max(light ? 4 : 8, Math.round(4 * Math.PI * lobe.radius * lobe.radius / (card * card) * cover));
    for (let i = 0; i < count; i++, n++) {
      const y = 1 - 2 * (i + .5) / count, ring = Math.sqrt(1 - y * y), turn = i * 2.39996 + own;
      const local = new THREE.Vector3(Math.cos(turn) * ring, y, Math.sin(turn) * ring);
      p.set(lobe.x, lobe.y, lobe.z).addScaledVector(local, lobe.radius * ((light ? .86 : .96) + .08 * Math.sin(n * 4.3)));
      if (inside(p, own) || p.y < base - .02 * tall) continue;
      // Lit as part of its mass and of the whole dome.
      const whole = new THREE.Vector3(p.x / half, (p.y - centre.y) / reach * .8, p.z / half).normalize();
      const normal = local.clone().multiplyScalar(.6).addScaledVector(whole, .4).normalize();
      for (const lean of [-.45, .45]) {
        const g = new THREE.PlaneGeometry(card * (1 + .2 * Math.sin(n * 1.9 + lean)), card * .85);
        g.rotateZ(n * 1.3 + lean * 2);
        g.rotateX(lean); g.rotateY(lean * .7);
        q.setFromUnitVectors(up, local); g.applyQuaternion(q);
        g.translate(p.x, p.y, p.z);
        const normals = g.attributes.normal;
        for (let k = 0; k < normals.count; k++) normals.setXYZ(k, normal.x, normal.y, normal.z);
        (normal.y < -.3 ? undersideParts : leafParts).push(g);
      }
    }
  });
  // A core fills the dome between its masses' hearts, so no sky shows through the middle of the crown; it stays
  // inside the masses' leaves.
  // In the light build the core is all the heart there is: a little narrower, so the cards hold the outline, and
  // lumpy, so it reads as massed leaves and not as a ball.
  const coreFoot = base + .06 * tall, coreTop = .93 * tall, core = new THREE.IcosahedronGeometry(1, light ? 1 : 2);
  if (light) {
    const corner = core.attributes.position;
    for (let k = 0; k < corner.count; k++) {
      const x = corner.getX(k), y = corner.getY(k), z = corner.getZ(k), lump = 1 + .14 * Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 - y * 2.9);
      corner.setXYZ(k, x * lump, y * lump, z * lump);
    }
  }
  core.scale((light ? .22 : .25) * tall, (coreTop - coreFoot) / 2, (light ? .22 : .25) * tall); core.translate(0, (coreTop + coreFoot) / 2, 0);
  if (light) {
    // Its lumps lit smoothly, so no facet shows between the cards.
    const smooth = mergeVertices(core.deleteAttribute('normal').deleteAttribute('uv'));
    smooth.computeVertexNormals(); core.dispose(); heartParts.push(smooth.toNonIndexed()); smooth.dispose();
  } else heartParts.push(core);
  const heart = mergeGeometries(heartParts), leaves = mergeGeometries(leafParts), underside = mergeGeometries(undersideParts);
  [...heartParts, ...leafParts, ...undersideParts].forEach(g => g.dispose());
  // The heart is lit as the whole dome.
  const position = heart.attributes.position, normals = heart.attributes.normal;
  for (let k = 0; k < position.count; k++) {
    const whole = new THREE.Vector3(position.getX(k) / half, (position.getY(k) - centre.y) / reach * .8, position.getZ(k) / half).normalize();
    const own = new THREE.Vector3(normals.getX(k), normals.getY(k), normals.getZ(k));
    own.multiplyScalar(.5).addScaledVector(whole, .5).normalize(); normals.setXYZ(k, own.x, own.y, own.z);
  }
  // The trunk: smooth and grey, a fortieth of the height across at the foot, up into the crown.
  const trunk = new THREE.CylinderGeometry(.012 * tall, .02 * tall, base + .25 * tall, light ? 6 : 10, 1, true);
  trunk.translate(0, (base + .25 * tall) / 2, 0);
  return {trunk, heart, leaves, underside};
}

// A far fir (ARDENNES-FAR-FOREST-LIGHT): the near fir's crown built from 7 tiers of 7 arms with two cards each (98
// cards, 196 triangles) instead of 324 cards (648 triangles), same bough texture, same height and spread, no trunk
// (from 60 m its bare foot is a few pixels). Cards are cut larger so the crown fills the same outline.
export function farPineCrown() {
  const parts=[];
  for(let tier=0;tier<7;tier++){
    const mid=tier*1.7+.5;
    for(let arm=0;arm<7;arm++){
      const reach=(2.65-mid*.205)*(1+.19*Math.sin(arm*4.1+mid*1.7))*1.18,angle=arm*Math.PI*2/7+mid*.81+.17*Math.sin(arm*3.1+mid);
      for(const tilt of [.8,1.57]){
        const g=new THREE.PlaneGeometry(reach,reach*.68);
        g.translate(reach*.46,0,0);g.rotateX(-Math.PI/2+tilt);g.rotateZ(-.12);
        g.rotateY(angle);g.translate(0,.85+mid*.43+.09*Math.sin(arm*3+mid),0);parts.push(g);
      }
    }
  }
  const crown=mergeGeometries(parts);parts.forEach(g=>g.dispose());
  return crown;
}

// Image-generated needle sprays form a full radial crown; roots are placed by
// course.groundAt so the same terrain surface supports every tree.
export function pineTreeAssets() {
  const parts=[];
  for(let tier=0;tier<12;tier++)for(let arm=0;arm<9;arm++){
    const reach=(2.65-tier*.205)*(1+.19*Math.sin(arm*4.1+tier*1.7)),angle=arm*Math.PI*2/9+tier*.81+.17*Math.sin(arm*3.1+tier);
    for(const tilt of [0,1.57,.8]){
      const g=new THREE.PlaneGeometry(reach,reach*.68);
      g.translate(reach*.46,0,0);g.rotateX(-Math.PI/2+tilt);g.rotateZ(-.12);
      g.rotateY(angle);g.translate(0,1.05+tier*.43+.09*Math.sin(arm*3+tier),0);parts.push(g);
    }
  }
  const crown=mergeGeometries(parts);parts.forEach(g=>g.dispose());
  const map=new THREE.TextureLoader().load('/assets/textures/pine-bough.png');
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const barkMap=new THREE.TextureLoader().load('/assets/textures/pine-bark.png');
  barkMap.colorSpace=THREE.SRGBColorSpace;barkMap.wrapS=barkMap.wrapT=THREE.RepeatWrapping;barkMap.repeat.set(1,3);barkMap.anisotropy=8;
  const needles=new THREE.MeshStandardMaterial({map,color:0x91b69b,roughness:.95,alphaTest:.48,side:THREE.DoubleSide});
  needles.onBeforeCompile=shader=>{
    shader.uniforms.pineCrownBias={value:.82};shader.uniforms.pineLowerShade={value:.80};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float pineCrownBias;\nvarying float vPineHeight;')
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
vPineHeight=clamp(position.y/5.9,0.0,1.0);
vec3 pineCrownNormal=normalize(vec3(position.x*.55,.75+vPineHeight*.35,position.z*.55));
objectNormal=normalize(mix(objectNormal,pineCrownNormal,pineCrownBias));`);
    // Smooth radial foliage lighting retains the crown's volume. Three's
    // normal transform still handles each tree, and both card faces receive
    // the same lighting rather than flashing pale on their reverse side.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float pineLowerShade;\nvarying float vPineHeight;')
      .replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.rgb*=mix(pineLowerShade,1.0,smoothstep(.1,.8,vPineHeight));
#ifdef USE_INSTANCING_COLOR
// An autumn tree has an instance colour that is not white: its leaves keep their light and shade but take the tint.
float pineLeaf=dot(diffuseColor.rgb/max(vColor,vec3(.05)),vec3(.2126,.7152,.0722));
diffuseColor.rgb=mix(diffuseColor.rgb,vColor*(pineLeaf*10.0+.12),1.0-step(.999,min(vColor.r,min(vColor.g,vColor.b))));
#endif`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
#if defined(DOUBLE_SIDED) && !defined(FLAT_SHADED)
normal*=faceDirection;
nonPerturbedNormal=normal;
#endif`);
  };
  return {
    trunk:new THREE.CylinderGeometry(.06,.23,5.9,9).translate(0,2.95,0),
    crown,
    bark:new THREE.MeshStandardMaterial({map:barkMap,bumpMap:barkMap,bumpScale:.025,color:0xc8c5be,roughness:1}),
    needles,
  };
}
