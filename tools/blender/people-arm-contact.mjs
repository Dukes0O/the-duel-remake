// Measure each fingertip against the mounted item's own triangles, in the posed mesh.
// Usage: node tools/blender/people-arm-contact.mjs trial/arms-rook
import {readFile} from 'node:fs/promises';
import {AnimationMixer, Box3, PerspectiveCamera, Quaternion, Texture, Triangle, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadFootTool} from '../../src/first-person-gear.js';
import {SIGNATURE_GEAR} from '../../src/crew-gear/gear.js';

const base = new URL('../../public/assets/models/wasteland/', import.meta.url);
async function model(path) {
  const bytes = await readFile(new URL(path + '.glb', base));
  const loader = new GLTFLoader();
  loader.register(() => ({name:'OFFLINE_COLOR',loadTexture:()=>Promise.resolve(new Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}
const source = process.argv[2] ?? 'first-person/hands/rook';
const asset = await model(source);
const skins = [];
asset.scene.traverse(node => {if (node.isSkinnedMesh) skins.push(node);});
const digits = ['thumb','index','middle','ring','pinky'];
const origin = new Vector3();
const patches = {};
asset.scene.updateMatrixWorld(true);
for (const side of ['R','L']) for (const digit of digits) {
  const rows = [];
  for (const mesh of skins) {
    const index = mesh.skeleton.bones.findIndex(b => b.name === 'finger_'+digit+'_2_'+side);
    if (index < 0) continue;
    const bone = mesh.skeleton.bones[index];
    bone.getWorldPosition(origin);
    const {skinIndex, skinWeight} = mesh.geometry.attributes;
    for (let i=0;i<skinIndex.count;i++) {
      let weight=0;
      for (let k=0;k<4;k++) if (skinIndex.getComponent(i,k)===index) weight+=skinWeight.getComponent(i,k);
      if (weight < .55) continue;
      const point = mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()));
      rows.push({mesh,i,fromLastJoint:point.distanceTo(origin)});
    }
  }
  if (!rows.length) throw Error('No vertices on '+digit+' '+side);
  // Use the end of the final phalanx, never the nearer knuckle or the whole finger.
  const reach = Math.max(...rows.map(row => row.fromLastJoint));
  patches[side+digit] = rows.filter(row=>row.fromLastJoint>=reach-.003);
}
const forearmSections = [];
const rightWrist = asset.scene.getObjectByName('wrist_R').getWorldPosition(new Vector3());
for (const span of [[.075,.105],[.16,.20]]) {
  const ring=[];
  for (const mesh of skins) {
    for(let i=0;i<mesh.geometry.attributes.position.count;i++) {
      const point=mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()));
      const depth=point.z-rightWrist.z;
      if(depth<span[0] || depth>span[1] || point.x<rightWrist.x) continue;
      ring.push({mesh,i});
    }
  }
  if(!ring.length) throw Error('No right forearm section at '+span);
  forearmSections.push(ring);
}
const round = v => Math.round(v*10)/10;
function forearmAngle(tool) {
  const camera=new PerspectiveCamera(72,1,.15,100);
  const centers=forearmSections.map(ring=>{
    const points=ring.map(({mesh,i})=>{
      const p=mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()));
      if(tool==='ember-pot') {p.y+=.20;p.z-=.16;}
      p.project(camera);
      return p;
    });
    const bounds=new Box3().setFromPoints(points);
    return bounds.getCenter(new Vector3());
  });
  const delta=centers[1].sub(centers[0]);
  return round(Math.atan2(-delta.y,delta.x)*180/Math.PI);
}
const tools = [...new Set(['ember-pot','ember-tongs','burning-brand','rpg','wrench','hammer','shock-charge',
  'hand-flamer', ...Object.values(SIGNATURE_GEAR).map(g=>g.id), 'belt-shock-charge','belt-hand-flamer'])];
function isGripMesh(tool, mesh) {
  if (tool==='ember-pot') return mesh.name==='Iron pot';
  if (tool==='ember-tongs') return mesh.material.metalness>.6;
  if (tool==='burning-brand') return mesh.geometry.type==='CylinderGeometry' && mesh.geometry.parameters.height>.5;
  if (tool==='hammer') return ['hammer handle','hammer grip'].includes(mesh.material.name);
  if (tool.endsWith('hand-flamer')) return mesh.name==='Flamer grip';
  if (tool==='shock-charge') return mesh.geometry.type==='TorusGeometry';
  if (tool==='rpg' || tool==='wrench') return !/rocket/i.test(mesh.name);
  return mesh.name==='Leather grip';
}
function triangles(tool, item, mount, side) {
  const shapes = [];
  item.scene.traverse(mesh => {
    if (!mesh.isMesh || !isGripMesh(tool,mesh)) return;
    const geom=mesh.geometry, indices=geom.index, total=indices?.count??geom.attributes.position.count;
    const points=Array.from({length:geom.attributes.position.count},(_,i)=>
      mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))));
    for(let i=0;i<total;i+=3) {
      const tri=new Triangle(...[i,i+1,i+2].map(k=>points[indices?indices.getX(k):k]));
      const p=tri.getMidpoint(new Vector3());
      if(tool==='ember-pot' && p.y<-.1) continue;
      if(tool==='ember-tongs' && p.y>.07) continue;
      if(tool==='rpg' && (Math.abs(p.z-(side==='R'?0:-.34))>.04 || p.y>.08 || p.y<-.095)) continue;
      if(tool==='wrench' && (p.y>.065 || p.y<-.10)) continue;
      if(tri.getArea()>1e-12) shapes.push(tri);
    }
  });
  if(!shapes.length) throw Error('No grip triangles on '+tool);
  return shapes;
}
// Solve in the posed rig. The original joints supply the lengths. Each rotation moves
// the already-skinned end along a circular arc about a real joint.
const fit = process.argv.includes('--fit');
const stored = process.argv.includes('--stored');
if (fit && stored) throw Error('Choose fitting or measuring stored rotations, not both');
const grips = {};
function jointOffsets(tool, mount, side, shapes) {
  const result={};
  const inverse=new Quaternion(), turned=new Quaternion();
  for(const digit of digits) {
    const patch=patches[side+digit];
    const bones=[0,1,2].map(i=>asset.scene.getObjectByName('finger_'+digit+'_'+i+'_'+side));
    const initial=bones.map(b=>b.quaternion.clone());
    function nearestTip() {
      let best=null;
      for(const vertex of patch) {
        const p=mount.worldToLocal(vertex.mesh.localToWorld(vertex.mesh.getVertexPosition(vertex.i,new Vector3())));
        for(const face of shapes) {
          const t=face.closestPointToPoint(p,new Vector3()), distance=t.distanceToSquared(p);
          if(!best || distance<best.distance) best={distance,p,t,face};
        }
      }
      return best;
    }
    for(let pass=0;pass<18;pass++) {
      const hit=nearestTip();
      if(hit.distance<.0003**2) break;
      for(const i of [2,1,0]) {
        const {p,t}=nearestTip(), joint=bones[i];
        if(p.distanceTo(t)<.0003) break;
        const at=joint.getWorldPosition(new Vector3());
        const from=mount.localToWorld(p).sub(at).normalize(), toward=mount.localToWorld(t).sub(at).normalize();
        const change=new Quaternion().setFromUnitVectors(from,toward);
        const original=joint.quaternion.clone();
        joint.getWorldQuaternion(turned).premultiply(change);
        joint.parent.getWorldQuaternion(inverse).invert();
        joint.quaternion.copy(original).slerp(turned.premultiply(inverse),.75);
        const angle=initial[i].angleTo(joint.quaternion);
        if(angle>1.3) joint.quaternion.slerp(initial[i],1-1.3/angle);
        asset.scene.updateMatrixWorld(true);
      }
    }
    for(let i=0;i<3;i++) {
      const q=initial[i].clone().invert().multiply(bones[i].quaternion).normalize();
      if(q.angleTo(new Quaternion())>.0001) result[bones[i].name]=q.toArray().map(v=>+v.toFixed(7));
    }
  }
  return result;
}

const mixer = new AnimationMixer(asset.scene), measurements = {};
for (const tool of tools) {
  const item = await loadFootTool(tool, id=>model('first-person/'+id));
  const mount = asset.scene.getObjectByName((tool==='rpg'?'rpg':'wrench')+'-mount');
  const clip = tool==='rpg'||tool==='shock-charge'?'idle':'wrench-idle';
  for (const mesh of skins) mesh.skeleton.pose();
  const action=mixer.clipAction(asset.animations.find(c=>c.name===clip));
  mount.add(item.scene);
  action.play(); mixer.setTime(.25); asset.scene.updateMatrixWorld(true);
  if(stored) {
    const authored=skins[0].userData.itemGrips;
    if(!authored) throw Error('No per-item finger rotations on this hand');
    for(const [bone,rotation] of Object.entries(authored[tool]??{}))
      asset.scene.getObjectByName(bone).quaternion.multiply(new Quaternion().fromArray(rotation));
    asset.scene.updateMatrixWorld(true);
  }
  const sides=tool==='rpg'?['L','R']:['R'];
  const result={forearmDegrees:forearmAngle(tool)};
  for(const side of sides) {
    const faces=triangles(tool,item,mount,side);
    if(fit) Object.assign(grips[tool]??={}, jointOffsets(tool,mount,side,faces));
    for(const digit of digits) {
      let gap=Infinity;
      for(const {mesh,i} of patches[side+digit]) {
        const tip=mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
        for(const face of faces) gap=Math.min(gap,face.closestPointToPoint(tip,new Vector3()).distanceTo(tip));
      }
      result[side+' '+digit]=Math.round(gap*10000)/10;
    }
  }
  measurements[tool]=result; item.scene.removeFromParent(); action.stop();
}
console.log(JSON.stringify({source,mode:fit?'fit':stored?'stored item rotations':'native animation',units:'mm',tipBand:3,measurements,...(fit?{grips}:{})},null,2));
