// Cast-iron garden pump, measured by the barrel/handle/pad proportions of the photograph in fix-c's note.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createGrainWear} from './dace-look-kit.js';

export function createHomePump() {
  const group = new THREE.Group(); group.name = 'home-hand-pump';
  const ironParts = [], stoneParts = [];
  const add = (parts, geometry, x = 0, y = 0, z = 0) => {
    geometry.translate(x, y, z); parts.push(geometry); return geometry;
  };
  const cylinder = (r, h, x, y, z, sides = 16) => add(ironParts, new THREE.CylinderGeometry(r, r, h, sides), x, y, z);
  const body = [[.22, .13], [.22, .18], [.15, .20], [.13, .29], [.13, .59], [.17, .62],
    [.17, .91], [.15, .98], [.20, 1.0], [.20, 1.04], [0, 1.04]].map(([r, y]) => new THREE.Vector2(r, y));
  add(ironParts, new THREE.LatheGeometry(body, 24));
  // Raised casting ribs, cap bolts and flange bolts catch light without painting the iron yellow.
  for (let n = 0; n < 6; n++) {
    const a = n * Math.PI / 3;
    cylinder(.012, .31, Math.sin(a) * .13, .43, Math.cos(a) * .13, 6);
    cylinder(.027, .035, Math.sin(a) * .18, .198, Math.cos(a) * .18, 6);
  }
  const pipe = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.12, .79, 0), new THREE.Vector3(-.35, .78, 0),
    new THREE.Vector3(-.58, .76, 0), new THREE.Vector3(-.64, .65, 0),
  ]);
  add(ironParts, new THREE.TubeGeometry(pipe, 16, .063, 12, false));
  // The long arched lever rises above the piston rod, then falls beside the body.
  const lever = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.53, 0), new THREE.Vector3(.21, 1.52, 0), new THREE.Vector3(.32, 1.36, 0),
    new THREE.Vector3(.28, 1.13, 0), new THREE.Vector3(.30, .79, 0), new THREE.Vector3(.42, .34, 0),
  ]);
  const handle = new THREE.TubeGeometry(lever, 24, .033, 8, false);
  handle.scale(1, 1, .65); add(ironParts, handle);
  cylinder(.016, .5, 0, 1.28, 0);
  const pivot = new THREE.CylinderGeometry(.058, .058, .13, 12).rotateX(Math.PI / 2);
  add(ironParts, pivot, .29, 1.29, 0);
  // A thick slab with chipped corners; no continuous round plinth.
  const outline = new THREE.Shape();
  [[-.61,-.42],[-.52,-.54],[.45,-.55],[.59,-.42],[.56,.42],[.43,.54],[-.54,.49],[-.62,.34]]
    .forEach(([x,z],n) => n ? outline.lineTo(x,z) : outline.moveTo(x,z));
  outline.closePath();
  add(stoneParts, new THREE.ExtrudeGeometry(outline,{depth:.13,bevelEnabled:false}).rotateX(-Math.PI/2));
  const wear = createGrainWear({bleach:.18,blotch:.65,dusty:.08});
  const iron = wear.apply(new THREE.MeshStandardMaterial({name:'worn cast iron',color:0x292d29,roughness:.87,metalness:.15}));
  const concrete = wear.apply(new THREE.MeshStandardMaterial({name:'pump concrete',color:0x646159,roughness:1}));
  const geometries = [];
  for (const [parts,material,name] of [[ironParts,iron,'pump casting and lever'],[stoneParts,concrete,'pump concrete pad']]) {
    const flat = parts.map(part => part.index ? part.toNonIndexed() : part);
    const geometry = mergeGeometries(flat); geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry,material); mesh.name=name; mesh.castShadow=mesh.receiveShadow=true; group.add(mesh);
    for (const part of new Set([...parts,...flat])) part.dispose();
  }
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(.047,12), new THREE.MeshStandardMaterial({color:0x0d100c,roughness:1}));
  mouth.name='pump open spout';mouth.rotation.x=Math.PI/2;mouth.position.set(-.64,.647,0);group.add(mouth);
  return {group, update:()=>wear.follow(group), dispose() {
    group.removeFromParent();geometries.forEach(g=>g.dispose());iron.dispose();concrete.dispose();mouth.geometry.dispose();mouth.material.dispose();
  }};
}
