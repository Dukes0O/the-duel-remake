// Look-only handoff to WALL-TOWN-PEOPLE. The caller owns loading, feet, routine,
// gaze and animation. No person is added to the town and no dress rule is set here.
import * as THREE from 'three';
import {clone as cloneSkin} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGrainWear} from './dace-look-kit.js';

const OPEN = '/assets/models/wasteland/scablands/open-figures-2.glb';
const TIN = '/assets/models/wasteland/town/open-figures.glb';
const WALKERS = '/assets/models/wasteland/town/story-walkers.glb';
const look = (source, asset, height, width, dress, tell) => Object.freeze({source, asset, height, width, dress, tell});
export const WALL_TOWN_FIGURE_LOOKS = Object.freeze({
  rider: look(OPEN, 'road-rat-lookout', 1.78, 1, 'rider', 'goggles'),
  worker: look(TIN, 'odessa', 1.76, 1, 'works', 'spanner'),
  trader: look(WALKERS, 'walker-e', 1.72, 1, 'trader', 'tag'),
  child: look(TIN, 'tin-child', 1.2, 1, 'child', 'patch'),
  guard: look(OPEN, 'road-rat-lamp', 1.8, 1.05, 'guard', 'armband'),
  chain: look(OPEN, 'road-rat-lookout', 1.9, 1.13, 'guard', 'slate'),
  'ma-clutch': look(TIN, 'tin-cook', 1.65, 1.08, 'cook', 'flour-apron'),
  magpie: look(WALKERS, 'walker-b', 1.66, .98, 'trader', 'tags'),
  spanner: look(WALKERS, 'walker-kid-a', 1.49, .96, 'child', 'pencils'),
  dunk: look(OPEN, 'road-rat-lamp', 1.82, 1.08, 'guard', 'key'),
  tappet: look(TIN, 'odessa', 1.8, 1.08, 'works', 'spanner'),
  'bonnet-bill': look(WALKERS, 'walker-f', 1.74, 1, 'rider', 'beaters'),
  jinx: look(TIN, 'tin-child', 1.24, .94, 'child', 'cap'),
  'nan-sprocket': look(WALKERS, 'walker-b', 1.58, 1.04, 'shawl', 'ladle'),
  lug: look(OPEN, 'road-rat-lookout', 1.88, 1.1, 'rider', 'goggles'),
  sump: look(OPEN, 'sump', 1.81, 1.24, 'coat', 'existing-coat'),
});

/** Clone an already-loaded GLTF. Return its body and bones for the usual poses.
 * Shared geometry/textures stay owned by the loader; dispose only this instance's
 * added garments/materials and cloned skeletons. All dimensions here are metres.
 */
export function createWallTownFigureLook(id, asset) {
  const profile = WALL_TOWN_FIGURE_LOOKS[id];
  if (!profile) throw new RangeError('Unknown Ratchet figure look: ' + id);
  const model = cloneSkin(asset.scene), removed = [];
  let body;
  model.traverse(node => {
    if (node.isSkinnedMesh && node.name === 'skin-' + profile.asset) body = node;
    else if (node.isMesh) removed.push(node);
  });
  for (const node of removed) node.removeFromParent();
  if (!body) throw new Error('Ratchet look needs ' + profile.source + ': skin-' + profile.asset);
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(body, true), scale = profile.height / (bounds.max.y - bounds.min.y);
  const centre = bounds.getCenter(new THREE.Vector3());
  model.scale.multiplyScalar(scale); model.scale.x *= profile.width;
  model.position.set(-centre.x * scale * profile.width, -bounds.min.y * scale, -centre.z * scale);
  const group = new THREE.Group(); group.name = 'Ratchet figure / ' + id; group.add(model);
  group.updateMatrixWorld(true);
  const bones = Object.fromEntries(body.skeleton.bones.map(bone => [bone.name.replace(/_\d+$/, '').replace(/\./g, ''), bone]));
  const geometries = [], materials = [], additions = [];
  const grain = createGrainWear({bleach: .12, blotch: .28, dusty: .12});
  const material = (color, roughness = .95) => {
    const m = grain.apply(new THREE.MeshStandardMaterial({color, roughness, side: THREE.DoubleSide}));
    materials.push(m); return m;
  };
  const leather = material(0x3e352b), canvas = material(profile.dress === 'cook' ? 0xa79c82 : 0x66523b);
  const steel = material(0x6c7270, .64), dark = material(0x202825), cloth = material(0x716756), paper = material(0xb6a37c);
  const h = profile.height;
  const attach = (geometry, finish, joint, name) => {
    const mesh = new THREE.Mesh(geometry, finish); mesh.name = id + '/' + name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh); group.updateMatrixWorld(true);
    const bone = bones[joint];
    if (!bone) throw new Error('Ratchet clothing needs bone ' + joint);
    bone.attach(mesh); geometries.push(geometry); additions.push(mesh);
    return mesh;
  };
  const block = (m, joint, name, x, y, z, w, tall, d) => attach(new THREE.BoxGeometry(w, tall, d).translate(x, y, z), m, joint, name);
  const bar = (m, joint, name, a, b, radius = .012) => {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), delta = to.clone().sub(from);
    const geometry = new THREE.CylinderGeometry(radius, radius, delta.length(), 8);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()));
    geometry.translate(...from.add(to).multiplyScalar(.5).toArray()); return attach(geometry, m, joint, name);
  };
  const apron = () => {
    // Split at the belt so the lap follows the pelvis, rather than a rigid chest board.
    for (const [joint, y0, y1, width0, width1] of [['chest', .61, .79, .25, .18], ['pelvis', .36, .61, .29, .25]]) {
      const geometry = new THREE.PlaneGeometry(1, 1, 10, 10), p = geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) + .5, x = p.getX(i) * 2 * (width0 + (width1 - width0) * t);
        p.setXYZ(i, x, h * (y0 + (y1 - y0) * t), .17 + .02 * Math.cos(x * 45) - x * x * .6);
      }
      geometry.computeVertexNormals(); attach(geometry, canvas, joint, 'apron-' + joint);
    }
    for (const side of [-1, 1]) bar(canvas, 'chest', 'apron-strap', [side * .15, h * .78, .17], [side * .2, h * .83, .02], .022);
    block(leather, 'pelvis', 'belt', 0, h * .6, .12, .51, .045, .07);
    block(leather, 'pelvis', 'apron-pocket', .1, h * .52, .19, .16, .15, .015);
  };
  const goggles = () => {
    for (const side of [-1, 1]) {
      const rim = new THREE.TorusGeometry(.041, .009, 5, 12).scale(1.15, .84, 1).translate(side * .051, h * .925, .14);
      attach(rim, leather, 'head', 'goggle-rim');
      attach(new THREE.CircleGeometry(.034, 12).translate(side * .051, h * .925, .141), dark, 'head', 'goggle-lens');
      bar(leather, 'head', 'goggle-strap', [side * .095, h * .925, .12], [side * .105, h * .93, -.07], .012);
    }
    bar(steel, 'head', 'goggle-bridge', [-.012, h * .925, .14], [.012, h * .925, .14], .007);
  };
  const tag = (x, y, size = 1) => {
    bar(leather, 'chest', 'tag-string', [x - .08, h * .84, .12], [x, y, .2], .005);
    bar(leather, 'chest', 'tag-string', [x + .08, h * .84, .12], [x, y, .2], .005);
    block(paper, 'chest', 'trader-tag', x, y - .035, .205, .07 * size, .1 * size, .008);
    block(dark, 'chest', 'tag-stamp', x, y - .04, .211, .035, .018, .003);
  };
  if (['works', 'cook'].includes(profile.dress)) apron();
  if (profile.dress === 'rider' || profile.tell === 'goggles') goggles();
  if (profile.dress === 'trader') tag(0, h * .71);
  if (profile.dress === 'guard') {
    attach(new THREE.CylinderGeometry(.065, .065, .105, 12, 1, true).rotateZ(.2).translate(-.27, h * .73, 0),
      paper, 'upper_armL', 'guard-armband');
    block(dark, 'upper_armL', 'armband-mark', -.27, h * .73, .067, .04, .05, .003);
    // The hand bone carries the cage and its light. The caller still owns every
    // footstep and pose; this adds no patrol or independent lamp movement.
    const lx = .33, ly = h * .34, lz = .12;
    bar(steel, 'handR', 'lamp-handle', [lx, h * .43, lz], [lx, ly + .13, lz], .008);
    for (const side of [-1, 1]) bar(steel, 'handR', 'lamp-cage',
      [lx + side * .055, ly - .07, lz], [lx + side * .055, ly + .1, lz], .007);
    for (const dy of [-.08, .11]) attach(new THREE.CylinderGeometry(.07, .07, .025, 8)
      .translate(lx, ly + dy, lz), steel, 'handR', 'lamp-cap');
  }
  if (profile.dress === 'shawl') {
    const g = new THREE.ConeGeometry(.33, .46, 12, 1, true).translate(0, h * .74, 0);
    attach(g, cloth, 'chest', 'patched-shawl');
    block(canvas, 'chest', 'shawl-patch', .2, h * .7, .17, .09, .1, .006);
  }
  if (profile.tell === 'slate') {
    block(leather, 'handL', 'slate-frame', -.32, h * .43, .12, .23, .32, .028);
    block(dark, 'handL', 'slate', -.32, h * .43, .139, .2, .29, .008);
    for (let i = 0; i < 4; i++) bar(paper, 'handL', 'slate-tally', [-.39 + i * .025, h * .44, .146], [-.39 + i * .025, h * .49, .146], .003);
    bar(paper, 'handL', 'slate-tally-cross', [-.4, h * .46, .147], [-.3, h * .47, .147], .003);
  }
  if (profile.tell === 'pencils') for (const side of [-1, 1]) {
    bar(paper, 'head', 'pencil', [side * .112, h * .9, -.03], [side * .112, h * .99, -.05], .004);
    bar(dark, 'head', 'pencil-tip', [side * .112, h * .99, -.05], [side * .112, h * 1.005, -.053], .002);
  }
  if (profile.tell === 'spanner') {
    bar(steel, 'handR', 'spanner-shaft', [.33, h * .39, .06], [.33, h * .56, .06], .017);
    const head = new THREE.TorusGeometry(.044, .014, 5, 10, Math.PI * 1.55).translate(.33, h * .565, .06);
    attach(head, steel, 'handR', 'open-spanner-jaw');
  }
  if (profile.tell === 'key') {
    attach(new THREE.TorusGeometry(.028, .006, 5, 10).translate(-.18, h * .6, .15), steel, 'pelvis', 'key-ring');
    bar(steel, 'pelvis', 'key-shank', [-.18, h * .58, .15], [-.18, h * .53, .15], .007);
    block(steel, 'pelvis', 'key-tooth', -.165, h * .535, .15, .03, .02, .008);
  }
  if (profile.tell === 'beaters') for (const side of [-1, 1])
    bar(leather, side < 0 ? 'handL' : 'handR', 'bonnet-beater', [side * .33, h * .43, .05], [side * .33, h * .64, .08], .018);
  if (profile.tell === 'tags') for (let i = 0; i < 3; i++) tag(-.1 + i * .08, h * (.7 - i * .025), .65);
  if (profile.tell === 'ladle') {
    bar(steel, 'handR', 'ladle', [.3, h * .4, .07], [.3, h * .64, .07], .01);
    attach(new THREE.SphereGeometry(.065, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(.3, h * .4, .07), steel, 'handR', 'ladle-bowl');
  }
  if (['cap', 'patch'].includes(profile.tell)) {
    const hat = new THREE.SphereGeometry(.115, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .6, 1.1).translate(0, h * .975, 0);
    attach(hat, cloth, 'head', 'patched-cap');
    block(canvas, 'head', 'cap-patch', .055, h * .995, .065, .045, .03, .015);
  }
  // Every rigid piece follows one bone, but all pieces draw as one skinned batch.
  // Bind to the dressed pose so offsets and height changes remain in the recipe.
  group.updateMatrixWorld(true);
  const inverseGroup = group.matrixWorld.clone().invert(), pieces = [];
  for (const mesh of additions) {
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverseGroup, mesh.matrixWorld));
    const count = geometry.attributes.position.count, indices = new Uint16Array(count * 4);
    const weights = new Float32Array(count * 4), colors = new Float32Array(count * 3);
    const joint = body.skeleton.bones.indexOf(mesh.parent), color = mesh.material.color;
    for (let i = 0; i < count; i++) {
      indices[i * 4] = joint; weights[i * 4] = 1;
      colors.set([color.r, color.g, color.b], i * 3);
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    pieces.push(geometry); mesh.removeFromParent();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const m of materials) m.dispose();
  geometries.length = materials.length = additions.length = 0;
  let dressSkeleton;
  if (pieces.length) {
    const geometry = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    const finish = grain.apply(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .92, side: THREE.DoubleSide}));
    const dress = new THREE.SkinnedMesh(geometry, finish); dress.name = id + '/dress';
    group.add(dress); group.updateMatrixWorld(true);
    dressSkeleton = new THREE.Skeleton(body.skeleton.bones, body.skeleton.bones.map(bone => bone.matrixWorld.clone().invert()));
    dress.bind(dressSkeleton, group.matrixWorld); dress.frustumCulled = false;
    geometries.push(geometry); materials.push(finish); additions.push(dress);
  }
  group.traverse(node => {if (node.isMesh) {node.castShadow = node.receiveShadow = true;}});
  let lamp, bulb;
  if (profile.dress === 'guard') {
    const glow = new THREE.MeshBasicMaterial({color: 0xffc17c}); materials.push(glow);
    bulb = attach(new THREE.CylinderGeometry(.026, .033, .12, 8).translate(.33, h * .34, .12), glow, 'handR', 'lamp-flame');
    bulb.castShadow = bulb.receiveShadow = false; bulb.visible = false;
    lamp = new THREE.PointLight(0xffbb75, 12, 5, 2);
    lamp.position.set(.33, h * .34, .12); group.add(lamp); group.updateMatrixWorld(true);
    bones.handR.attach(lamp); lamp.visible = false;
  }
  grain.follow(group);
  return {
    group, model, body, bones, profile,
    update({night} = {}) {
      grain.follow(group);
      if (!lamp) return;
      // No new PEOPLE API is required: the installed town publishes drawing
      // phase. A stand can provide it explicitly when checking the handoff.
      if (night === undefined) group.traverseAncestors(parent => {
        if (parent.isScene) night = parent.getObjectByName('Ratchet')?.userData.night;
      });
      bulb.visible = lamp.visible = !!night;
    },
    dispose() {
      for (const mesh of additions) mesh.removeFromParent();
      for (const geometry of geometries) geometry.dispose();
      for (const m of materials) m.dispose();
      const skeletons = new Set(); model.traverse(n => {if (n.skeleton) skeletons.add(n.skeleton);});
      for (const skeleton of skeletons) skeleton.dispose();
      dressSkeleton?.dispose();
      lamp?.removeFromParent();
      group.removeFromParent();
    },
  };
}
