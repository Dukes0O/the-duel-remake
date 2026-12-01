// Bake the actual presentation pose for a Blender review away from the GPU.
// Run node tools/art/story-people-poses.mjs <evidence-dir>, then the render recipe.
import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createStoryPeopleView} from '../../src/world/story-people-view.js';
import {STORY_FIGURES, createStoryPeople, walkerGroupAt, setStoryPersonAction} from '../../src/world/jobs/story-people.js';
import {createOnFootFigures} from '../../src/onfoot-figures.js';
import {createHandcartView} from '../../src/world/handcart-view.js';
import {createLoosePot} from '../../src/world/ember-pot.js';
import {createTinTownGate} from '../../src/world/tin-town-gate.js';

const out = path.resolve(process.argv[2]);
await fs.mkdir(out, {recursive:true});
async function loadAsset(url) {
  const buffer = await fs.readFile(new URL('../../public' + url, import.meta.url));
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength));
  const images = await Promise.all(json.images.map(async (img, i) => {
    const view = json.bufferViews[img.bufferView], offset = 28 + jsonLength + (view.byteOffset || 0);
    const name = path.basename(url, '.glb') + '-' + i + (img.mimeType === 'image/png' ? '.png' : '.jpg');
    await fs.writeFile(path.join(out, name), buffer.subarray(offset, offset + view.byteLength));
    return name;
  }));
  const loader = new GLTFLoader();
  loader.register(() => ({name:'REVIEW_EMBEDDED_TEXTURE', loadTexture(index) {
    const map = new THREE.Texture();
    map.userData.imageFile = images[json.textures[index].source];
    return Promise.resolve(map);
  }}));
  return loader.parseAsync(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength), '');
}

const point = new THREE.Vector3(), matrix = new THREE.Matrix4(), shade = new THREE.Color();
const normal = new THREE.Vector3(), worldNormal = new THREE.Matrix3(), direction = new THREE.Matrix3();
const skinned = new THREE.Vector3(), weighted = new THREE.Vector3(), joint = new THREE.Matrix4();
function posedNormal(mesh, index, result) {
  result.fromBufferAttribute(mesh.geometry.attributes.normal, index);
  if (!mesh.isSkinnedMesh) return result;
  // Same weighted joint matrix as Three's skinnormal_vertex, with w=0.
  skinned.copy(result).applyMatrix3(direction.setFromMatrix4(mesh.bindMatrix));
  result.set(0, 0, 0);
  const indices = mesh.geometry.attributes.skinIndex, weights = mesh.geometry.attributes.skinWeight;
  for (let n = 0; n < 4; n++) {
    const w = weights.getComponent(index, n);
    if (!w) continue;
    const i = indices.getComponent(index, n);
    joint.multiplyMatrices(mesh.skeleton.bones[i].matrixWorld, mesh.skeleton.boneInverses[i]);
    weighted.copy(skinned).applyMatrix3(direction.setFromMatrix4(joint));
    result.addScaledVector(weighted, w);
  }
  return result.applyMatrix3(direction.setFromMatrix4(mesh.bindMatrixInverse));
}
const round = n => Math.round(n * 100000) / 100000;
function bake(group) {
  group.updateMatrixWorld(true);
  const objects = [];
  group.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry, positions = geometry.attributes.position, uv = geometry.attributes.uv;
    for (let instance = 0; instance < (mesh.isInstancedMesh ? mesh.count : 1); instance++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(instance, matrix);
        matrix.premultiply(mesh.matrixWorld);
        mesh.getColorAt(instance, shade);
      } else {
        matrix.copy(mesh.matrixWorld);
        shade.setScalar(1);
      }
      const material = mesh.material;
      worldNormal.getNormalMatrix(matrix);
      const row = {name:mesh.name, position:[], normal:[], uv:[], index:Array.from(
        geometry.index?.array ?? Array.from({length:positions.count}, (_, i) => i)),
        texture:material.map?.userData?.imageFile, colour:shade.clone().multiply(material.color).toArray(),
        emissive:material.emissive?.toArray(), emissiveIntensity:material.emissiveIntensity,
        opacity:material.opacity, rough:material.roughness ?? .85, metal:material.metalness ?? 0};
      for (let i = 0; i < positions.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(matrix);
        row.position.push([round(point.x), round(-point.z), round(point.y)]);
        if (geometry.attributes.normal && !material.flatShading) {
          posedNormal(mesh, i, normal).applyNormalMatrix(worldNormal);
          row.normal.push([round(normal.x), round(-normal.z), round(normal.y)]);
        }
        if (uv) row.uv.push([round(uv.getX(i)), round(1 - uv.getY(i))]);
      }
      objects.push(row);
    }
  });
  return objects;
}

// Bake the exact in-game skinned vertices, tools and seats in each review cell.
if (process.argv.includes('--body-fix')) {
  const measurements = {};
  for (const id of [...Object.keys(STORY_FIGURES),'clinker-night-1','dot']) {
    const view = createStoryPeopleView(loadAsset);
    const profile = id === 'clinker-night-1' ? 'clinker' : id === 'dot' ? 'walker-2' : id;
    const job = {night1:id==='clinker-night-1',
      storyPeople:createStoryPeople([{id,figure:profile,position:{x:0,y:0,z:0}}])};
    const observer = {x:0,z:4};
    view.update(job, observer, 0);
    await view.group.userData.ready;
    if (view.group.userData.loadError) throw Error(view.group.userData.loadError);
    view.update(job, observer, 1 / 60);
    const actor = view.group.children.find(node => node.name.startsWith('story-person-'));
    actor.updateMatrixWorld(true);
    const meshes = [], bones = {}, regions = {};
    actor.traverseVisible(node => {
      if (node.isBone) bones[node.name] = node.getWorldPosition(new THREE.Vector3()).toArray();
      if (!node.isMesh) return;
      const box = new THREE.Box3().setFromObject(node,true);
      meshes.push({name:node.name, vertices:node.geometry.attributes.position.count,
        triangles:(node.geometry.index?.count ?? node.geometry.attributes.position.count)/3,
        min:box.min.toArray(),max:box.max.toArray()});
      if (!node.isSkinnedMesh) return;
      const {skinIndex,skinWeight,position} = node.geometry.attributes;
      for (let i=0;i<position.count;i++) {
        let slot = 0;
        for (let n=1;n<4;n++) if (skinWeight.getComponent(i,n)>skinWeight.getComponent(i,slot)) slot=n;
        const name = node.skeleton.bones[skinIndex.getComponent(i,slot)].name.replace(/_\d+$/, '').replace(/\./g,'');
        if (!['head','neck','footL','footR'].includes(name)) continue;
        const point = node.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(node.matrixWorld);
        (regions[name] ??= new THREE.Box3()).expandByPoint(point);
      }
    });
    measurements[id] = {meshes,bones,regions:Object.fromEntries(Object.entries(regions).map(([name,box])=>
      [name,{min:box.min.toArray(),max:box.max.toArray()}]))};
    await fs.writeFile(path.join(out,id+'.json'),JSON.stringify(bake(actor)));
    view.dispose();
  }
  await fs.writeFile(path.join(out,'measurements.json'),JSON.stringify(measurements,null,2));
  process.exit(0);
}
if (process.argv.includes('--open-figures')) {
  const town = ['cook','haul-sack','sit','sleep'];
  const rows = {odessa:['weld','inspect','carry'], moss:['scrub','carry-bucket','sit'],
    'tin-cook':town, 'tin-porter':town, 'tin-child':town};
  const view = createStoryPeopleView(loadAsset);
  for (const [id,tasks] of Object.entries(rows)) {
    const poses = ['scale','stand','walk',...tasks];
    const cast = createStoryPeople(['rell',id].map(id => ({id,position:{x:0,y:0,z:0}})));
    const job = {storyPeople:cast}, observer = {x:0,z:8};
    view.update(job, observer, 0);
    await view.group.userData.ready;
    if (view.group.userData.loadError) throw Error(view.group.userData.loadError);
    const objects = [];
    let clock = 0;
    for (const [column,action] of poses.entries()) {
      const person = action === 'scale' ? cast[0] : cast[1];
      person.position.x = (column-3)*1.28;
      person.yaw = -.31;
      setStoryPersonAction(person,action === 'scale' ? 'stand' : action,[{x:10,z:0}]);
      person.distance = .27;
      for (let j=0;j<12;j++) view.update(job,observer,clock+=.18);
      objects.push(...bake(view.group.getObjectByName('story-person-'+person.id)));
    }
    await fs.writeFile(path.join(out,id+'.json'),JSON.stringify(objects));
  }
  view.dispose();
  process.exit(0);
}
const view = createStoryPeopleView(loadAsset);
async function savePose(name, specs, speaker, viewer, beforeDraw = () => {}, frames = 120) {
  const people = createStoryPeople(specs), world = {storyPeople:people, storySpeaker:speaker};
  beforeDraw(people);
  view.update(world, viewer, 0);
  await view.group.userData.ready;
  if (view.group.userData.loadError) throw Error(view.group.userData.loadError);
  for (let i = 0; i <= frames; i++) view.update(world, viewer, i / 60);
  await fs.writeFile(path.join(out, name + '.json'), JSON.stringify(bake(view.group)));
}
if (process.argv.includes('--open-figures-4')) {
  await openFiguresRound4();
  view.dispose();
  process.exit(0);
}

const gate = createTinTownGate();
gate.position.set(0, 0, -5.1);
gate.rotation.y = 0;
await fs.writeFile(path.join(out, 'gate.json'), JSON.stringify(bake(gate)));
const placements = walkerGroupAt({x:0, y:0, z:0}, 0);
const source = createOnFootFigures({capacity:11});
source.update(placements.map(({position, yaw}) => ({...position, yaw})), {active:true});
for (const person of createStoryPeople(placements)) {
  if (!person.cart) continue;
  const view = createHandcartView();
  view.update(person.cart, 0);
  source.group.add(view.root);
}
await fs.writeFile(path.join(out, 'current.json'), JSON.stringify(bake(source.group)));
source.dispose();
await savePose('gate-walkers', placements, 'rell', {x:0,z:6});
await savePose('speaking', placements, 'rell', {x:.3,z:3.9}, undefined, 192);
const leads = [{id:'rell', x:-1}, {id:'dace', x:0}, {id:'wim', x:1}]
  .map(({id,x}) => ({id, position:{x, y:0, z:0}, yaw:.04}));
await savePose('leads', leads, null, {x:0,z:3});
const cast = [{id:'dace', x:-2.7, yaw:.93}, {id:'walker-h', x:-1.1, yaw:.75},
  {id:'rell', x:.7, yaw:-.3}, {id:'wim', x:2.1, yaw:-.3}, {id:'auntie-solder', x:2.9, yaw:-.48}]
  .map(({id,x,yaw}) => ({id:id === 'walker-h' ? 'walker-8' : id, position:{x,y:0,z:0},yaw}));
await savePose('actions', cast, null, {x:1,z:6}, ([dace, carter, rell, wim]) => {
  setStoryPersonAction(dace, 'run', [{x:3,z:4}]);
  dace.distance = .25;
  setStoryPersonAction(carter, 'push-cart', [{x:4,z:3}]);
  carter.distance = .23;
  setStoryPersonAction(rell, 'sit');
  setStoryPersonAction(wim, 'sleep');
});
const resting = [
  {id:'rell',position:{x:-1.1,y:0,z:.15},yaw:-.27,action:'sit'},
  {id:'wim',position:{x:.84,y:0,z:.10},yaw:.18,action:'sleep'},
  {id:'auntie-solder',position:{x:.46,y:0,z:-.17},yaw:-.32,action:'sit'},
];
await savePose('at-rest', resting, null, {x:0,z:3.3});
const fence = createTinTownGate().getObjectByName('Gate fence right');
fence.removeFromParent();
fence.position.set(-12,0,-.45);
const camp = new THREE.Group();
camp.add(fence);
const pot = createLoosePot();
pot.position.set(-1.81,0,.46);
const coals = pot.getObjectByName('Ember coals');
// Blender does not run the game's animated coal shader. Give the real disc
// the ember colour for a parked firelight shot.
coals.material = new THREE.MeshStandardMaterial({color:0xb54215,emissive:0xb7470c,roughness:1});
camp.add(pot);
await fs.writeFile(path.join(out,'camp.json'),JSON.stringify(bake(camp)));
view.dispose();

// The two OPEN cast reviews have independent lineups. Rell stands at the same scale in every panel.
async function openFiguresRound4() {
  const glasshouse = ['marigold', 'finch', 'grower-1', 'grower-2', 'grower-3'];
  const hillAndRats = ['hetty', 'bern', 'sump', 'road-rat-lamp', 'road-rat-lookout'];
  const panels = [];
  async function panel(title, rows) {
    const specs = [['rell','stand','Rell'], ...rows].map(([id,action,label,framePartner,yaw = .12], i) => ({
      id, action, label, framePartner, position:{x:(i-2.5)*1.28, y:0, z:0}, yaw,
      path:[{x:(i-2.5)*1.28, z:4}],
    }));
    const name = 'open-' + panels.length;
    await savePose(name, specs, null, {x:0,z:20}, people => {
      for (const [i, person] of people.entries()) person.distance = .78 + i*.21;
    });
    panels.push({name, title, labels:specs.map(s => ({text:s.label, x:s.position.x}))});
  }
  const names = {'sump':'Sump · front','road-rat-lamp':'Lamp carrier', 'road-rat-lookout':'Lookout'};
  const row = (id,action) => [id,action,names[id] ?? (id[0].toUpperCase()+id.slice(1)).replace('-', ' ')];
  const town = ['odessa','moss','tin-cook','tin-porter','tin-child'];
  await panel('Tin Town  /  Work clothes', town.map(id => row(id,'stand')));
  await panel('Glasshouse  /  Work clothes', glasshouse.map(id => row(id,'stand')));
  await panel('Radio Hill and Road Rats  /  Work clothes', hillAndRats.map(id => row(id,'stand')));
  await panel('Tin Town  /  At work', [
    ['odessa','weld','Welding'], ['moss','carry-bucket','Bucket'],
    ['tin-cook','cook','Ladle'], ['tin-porter','haul-sack','Shoulder load'], ['tin-child','sleep','Asleep',undefined,.98],
  ]);
  await panel('Glasshouse  /  Working the bean rows', [
    ['marigold','stand','Hands on hips'], ['grower-1','hoe','Hoeing'],
    ['grower-2','carry-frame','Frame','grower-3'], ['grower-3','carry-frame','Frame','grower-2'],
    ['finch','walk','Bean satchel'],
  ]);
  await panel('Rats’ Nest  /  Growers in the pen', [
    ['grower-1','sit','Seated'], ['grower-2','walk-tied','Bound walk'],
    ['sump','stand','Coat · side',undefined,Math.PI/2], ['road-rat-lamp','walk','Patrol'], ['road-rat-lookout','stand','On watch'],
  ]);
  // Tighter views use the same loaded meshes, poses and world scale as the lineups.
  async function detail(title, specs, camera) {
    const name = 'open-' + panels.length;
    await savePose(name, specs, null, {x:0,z:20});
    panels.push({name, title, camera, labels:specs.map(p => ({text:p.label, x:p.position.x}))});
  }
  await detail('Workshop details  /  Odessa and Hetty', [
    {id:'odessa', action:'stand', yaw:.28, position:{x:-.57,y:0,z:0}, label:'Odessa  /  split-hide gauntlets and tied apron'},
    {id:'hetty', action:'stand', yaw:-.26, position:{x:.57,y:0,z:0}, label:'Hetty  /  radio headphones'},
  ], {width:3.45, target:1.17, elevation:3});
  await detail('After dark  /  Sleeping on one side', [
    {id:'tin-cook', action:'sleep', yaw:0, position:{x:-1.57,y:0,z:0}, label:'Tin cook'},
    {id:'tin-porter', action:'sleep', yaw:-.45, position:{x:.04,y:0,z:0}, label:'Tin porter'},
    {id:'tin-child', action:'sleep', yaw:.33, position:{x:1.70,y:0,z:0}, label:'Tin child'},
  ], {width:5.05, target:.20, elevation:43});
  await fs.writeFile(path.join(out,'panels.json'), JSON.stringify(panels));
}
