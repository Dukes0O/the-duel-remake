// Measure each fingertip against the mounted item's own triangles, in the posed mesh.
// Usage: node tools/blender/people-arm-contact.mjs first-person/hands/rook --stored --check
// Inspect a movement with --tool=rpg --movement=reload --progress=.4.
import {readFile, rename, unlink, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {CREW} from '../../src/crew.js';
import {AnimationMixer, Box3, Matrix3, PerspectiveCamera, Quaternion, Ray, Texture, Triangle, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {applyItemGrip, loadFootTool} from '../../src/first-person-gear.js';
import {measureContactFrame} from '../first-person-contact.mjs';
import {SIGNATURE_GEAR} from '../../src/crew-gear/gear.js';

const base = new URL('../../public/assets/models/wasteland/', import.meta.url);
async function model(path) {
  const bytes = await readFile(new URL(path + '.glb', base));
  const loader = new GLTFLoader();
  loader.register(() => ({name:'OFFLINE_COLOR',loadTexture:()=>Promise.resolve(new Texture())}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}
// Use the eight original GLBs from 6c23a2a69 when recording these references; stdout is the small checked-in reference.
if(process.argv.includes('--record-all-released')) {
  const roster=['rook',...Object.keys(CREW).filter(id=>id!=='rook').sort()];
  const all={units:'mm',poseSeconds:.25,toolPoses:{},people:{}};
  for(const id of roster) {
    const raw=execFileSync(process.execPath,[fileURLToPath(import.meta.url),'first-person/hands/'+id,'--record-released'],{encoding:'utf8'});
    const {restTips,holds}=JSON.parse(raw), poses={};
    for(const [item,tips] of Object.entries(holds)) {
      const key=Object.keys(poses).find(k=>JSON.stringify(poses[k])===JSON.stringify(tips))??item;
      if(all.toolPoses[item] && all.toolPoses[item]!==key) throw Error('Different native hold for '+id+' '+item);
      all.toolPoses[item]=key;poses[key]=tips;
    }
    const heelDepthMm={},digitSurfaceDepthMm={},fingerDepthMm={};
    for(const tool of ['taser','bop-gun']) {
      const measurement=execFileSync(process.execPath,[fileURLToPath(import.meta.url),'first-person/hands/'+id,'--tool='+tool],{encoding:'utf8'});
      const sample=JSON.parse(measurement).measurements[tool];
      heelDepthMm[tool]=sample['R heel'].depthMm;
      fingerDepthMm[tool]=Object.fromEntries(['thumb','index','middle','ring','pinky'].map(d=>[d,sample['R '+d+' depthMm']]));
      digitSurfaceDepthMm[tool]=Math.max(...Object.entries(sample).filter(([key])=>key.endsWith(' depthMm')).map(([,mm])=>mm));
    }
    all.people[id]={restTips,poses,heelDepthMm,digitSurfaceDepthMm,fingerDepthMm};
  }
  console.log(JSON.stringify(all,null,2).replace(/\[\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)\s*\]/g,'[$1, $2, $3]'));
  process.exit(0);
}
const source = process.argv[2] ?? 'first-person/hands/rook';
const asset = await model(source);
const sourcePose = asset.scene.clone();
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
const fingerSurface={}, fingerFaces={}, middlePads={}, hinges={};
const degrees=180/Math.PI;
for(const side of ['R','L']) for(const digit of digits) {
  const key=side+digit;
  const bones=[0,1,2].map(n=>asset.scene.getObjectByName('finger_'+digit+'_'+n+'_'+side));
  const joints=bones.map(bone=>bone.getWorldPosition(new Vector3()));
  const tip=new Vector3();
  for(const {mesh,i} of patches[key]) tip.add(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
  joints.push(tip.multiplyScalar(1/patches[key].length));
  const links=joints.slice(1).map((next,i)=>next.clone().sub(joints[i]).normalize());
  const axis=links[0].clone().cross(links[1]).normalize();
  hinges[key]=bones.map((bone,i)=>{
    const local=bone.getWorldQuaternion(new Quaternion()).invert();
    const incoming=i?links[i-1]:joints[0].clone().sub(asset.scene.getObjectByName('wrist_'+side).getWorldPosition(new Vector3())).normalize();
    const straight=Math.atan2(incoming.clone().cross(links[i]).dot(axis),incoming.dot(links[i]));
    return {bend:axis.clone().applyQuaternion(local),spread:links[i].clone().cross(axis).normalize().applyQuaternion(local),
      restFlex:Math.max(0,Math.min(1.7,straight))};
  });
  const all=[], middle=[];
  const inward=axis.clone().cross(links[1]).normalize();
  for(const mesh of skins) {
    const {skinIndex,skinWeight}=mesh.geometry.attributes;
    for(let i=0;i<skinIndex.count;i++) {
      let weight=0,mid=0;
      for(let k=0;k<4;k++) {
        const joint=mesh.skeleton.bones[skinIndex.getComponent(i,k)];
        if(bones.includes(joint)) weight+=skinWeight.getComponent(i,k);
        if(joint===bones[1]) mid+=skinWeight.getComponent(i,k);
      }
      if(weight>.5) all.push({mesh,i});
      if(mid>.55) {
        const point=mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()));
        middle.push({mesh,i,inside:point.sub(joints[1]).dot(inward)});
      }
    }
  }
  fingerSurface[key]=all;
  fingerFaces[key]=[];
  for(const [mesh,rows] of Map.groupBy(all,row=>row.mesh)) {
    const ids=new Set(rows.map(row=>row.i)), index=mesh.geometry.index;
    const count=index?.count ?? mesh.geometry.attributes.position.count;
    for(let j=0;j<count;j+=3) {
      const tri=[0,1,2].map(k=>index?index.getX(j+k):j+k);
      if(tri.some(i=>ids.has(i))) fingerFaces[key].push({mesh,tri});
    }
  }
  middle.sort((a,b)=>b.inside-a.inside);
  middlePads[key]=middle.slice(0,Math.max(1,Math.ceil(middle.length/3)));
}
const contactPatch=(tool,key)=>tool==='ember-pot' && !key.endsWith('thumb')?middlePads[key]:patches[key];
// The centre of the distal cap stays stable when the exporter splits a UV seam.
function patchCentre(key, mount) {
  const samples=new Map();
  const farthest=Math.max(...patches[key].map(row=>row.fromLastJoint));
  for(const {mesh,i,fromLastJoint} of patches[key]) {
    if(fromLastJoint<farthest-.00025) continue;
    const at=mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()));
    if(mount) mount.worldToLocal(at);
    samples.set(at.toArray().map(v=>Math.round(v*1e6)).join(','),at);
  }
  const sum=new Vector3();
  for(const at of samples.values()) sum.add(at);
  return sum.multiplyScalar(1/samples.size);
}
const mm=point=>point.toArray().map(v=>Math.round(v*100000)/100);
const referenceOnly=process.argv.includes('--record-released');
if(referenceOnly && skins.some(mesh=>mesh.userData.itemGrips)) throw Error('The released reference must come from the original hand files');
const restTips={};
for(const side of ['R','L']) for(const digit of digits) {
  const key=side+digit, tip=patchCentre(key);
  const joint=asset.scene.getObjectByName('finger_'+digit+'_2_'+side);
  restTips[key]={point:mm(tip),lengthMm:Math.round(tip.distanceTo(joint.getWorldPosition(new Vector3()))*100000)/100};
}
const releasedHolds={};
const reference=referenceOnly?null:JSON.parse(await readFile(new URL('./people-arm-released-holds.json',import.meta.url),'utf8'));
const owner=skins[0].userData.crewPhoto ?? source.split('/').at(-1).replace(/^arms-/,'');
const nativeCapLocal={},movingTargets={};
if(reference) for(const side of ['R','L']) for(const digit of digits) {
  const key=side+digit, joint=asset.scene.getObjectByName('finger_'+digit+'_2_'+side);
  nativeCapLocal[key]=joint.worldToLocal(new Vector3(...reference.people[owner].restTips[key].point).multiplyScalar(.001));
}
function targetTip(tool,key,faces,solids) {
  const pose=reference.people[owner].poses[reference.toolPoses[tool]];
  const original=movingTargets[key]?.clone()??new Vector3(...pose[key]).multiplyScalar(.001);
  if(solidDepth(original,solids)<=0) return original;
  let best=Infinity, target=original;
  for(const face of faces) {
    const point=face.closestPointToPoint(original,new Vector3()), distance=point.distanceToSquared(original);
    if(distance<best) {best=distance;target=point;}
  }
  return target;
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
// Sample the palm itself at three stations between the little and index knuckles.
const palmSamples={};
for(const side of ['R','L']) {
  const wrist=asset.scene.getObjectByName('wrist_'+side).getWorldPosition(new Vector3());
  const base=digits.slice(1).map(d=>asset.scene.getObjectByName('finger_'+d+'_0_'+side).getWorldPosition(new Vector3()));
  const centre=base.reduce((a,b)=>a.add(b),new Vector3()).multiplyScalar(.25);
  const ahead=centre.clone().sub(wrist), width=base[0].clone().sub(base[3]), palmNormal=ahead.clone().cross(width).normalize();
  if(palmNormal.dot(patchCentre(side+'middle').sub(centre))<0) palmNormal.negate();
  const bands=[[],[],[]];palmSamples[side]=bands;
  for(const mesh of skins) {
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes, ix=mesh.geometry.index;
    const world=Array.from({length:position.count},(_,i)=>mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
    const own=world.map((v,i)=>{let sum=0;for(let k=0;k<4;k++) if(mesh.skeleton.bones[skinIndex.getComponent(i,k)].name==='wrist_'+side) sum+=skinWeight.getComponent(i,k);return sum;});
    const count=ix?.count??position.count;
    for(let i=0;i<count;i+=3) {
      const ids=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);
      if(ids.every(k=>own[k]<.50)) continue;
      const tri=new Triangle(...ids.map(k=>world[k]));
      if(tri.getNormal(new Vector3()).dot(palmNormal)<.1) continue;
      for(let a=0;a<=4;a++) for(let b=0;b<=4-a;b++) {
        const weights=[a/4,b/4,(4-a-b)/4], at=new Vector3();
        if(weights.reduce((sum,w,j)=>sum+w*own[ids[j]],0)<.5) continue;
        ids.forEach((k,j)=>at.addScaledVector(world[k],weights[j]));
        const along=at.clone().sub(wrist).dot(ahead)/ahead.lengthSq();
        const across=at.clone().sub(base[3]).dot(width)/width.lengthSq();
        if(along<.45 || along>1.12 || across<0 || across>1) continue;
        bands[Math.min(2,Math.floor(across*3))].push({mesh,ids,weights});
      }
    }
  }
}
function palmGaps(side,mount,faces) {
  return palmSamples[side].map(band=>{
    let best=Infinity;
    for(const {mesh,ids,weights} of band) {
      const at=new Vector3();
      ids.forEach((id,k)=>at.addScaledVector(mesh.getVertexPosition(id,new Vector3()),weights[k]));
      mount.worldToLocal(mesh.localToWorld(at));
      for(const face of faces) best=Math.min(best,face.closestPointToPoint(at,new Vector3()).distanceToSquared(at));
    }
    return Math.sqrt(best)*1000;
  });
}
// Each front-photo measurement gives a row and its two visible cloth edges.
const registrations = JSON.parse(await readFile(new URL('./people-arm-colours.json',import.meta.url),'utf8')).people;
function photographedBreadth() {
  const bounds = registrations[owner]?.photoBreadth;
  if(!bounds || !skins[0].userData.crewPhoto) return null;
  const span = row => row[2]-row[1];
  const mesh=skins[0], {position,skinWeight,skinIndex,uv}=mesh.geometry.attributes;
  const bone=n=>asset.scene.getObjectByName(n).getWorldPosition(new Vector3());
  const across=bone('finger_index_0_R').sub(bone('finger_pinky_0_R')).normalize();
  const rings=forearmSections.map(r=>r.reduce((c,{mesh,i})=>c.add(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))),new Vector3()).multiplyScalar(1/r.length));
  const direction=rings[1].clone().sub(rings[0]).normalize(), arm=[],hand=[];
  for(let i=0;i<position.count;i++) {
    const p=mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()));
    for(let k=0;k<4;k++) {
      if(skinWeight.getComponent(i,k)<.5) continue;
      const joint=mesh.skeleton.bones[skinIndex.getComponent(i,k)].name;
      if(/^finger_(index|pinky)_0_R$/.test(joint)) hand.push(p.dot(across));
      if(joint==='wrist_R' && uv.getX(i)>=.75 && uv.getY(i)<.375) arm.push(p);
    }
  }
  let diameter=0;
  for(const [i,a] of arm.entries()) for(let j=i+1;j<arm.length;j++) {
    const delta=a.clone().sub(arm[j]),along=delta.dot(direction);
    if(Math.abs(along)<=.012) diameter=Math.max(diameter,Math.sqrt(Math.max(0,delta.lengthSq()-along*along)));
  }
  const breadth=Math.max(...hand)-Math.min(...hand), ratio=diameter/breadth;
  return {forearmMm:Math.round(diameter*1e5)/100,handMm:Math.round(breadth*1e5)/100,ratio,sourceRatio:span(bounds.forearm)/span(bounds.palm),photoRows:bounds};
}
const breadth=photographedBreadth();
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
  'hand-flamer','taser','bop-gun', ...Object.values(SIGNATURE_GEAR).map(g=>g.id), 'belt-shock-charge','belt-hand-flamer'])];
function isGripMesh(tool, mesh) {
  if (tool==='ember-pot') return mesh.name==='Iron pot';
  if (tool==='ember-tongs') return mesh.material.metalness>.6;
  if (tool==='burning-brand') return mesh.geometry.type==='CylinderGeometry' && mesh.geometry.parameters.height>.5;
  if (tool==='taser') return mesh.name==='Wrap grip';
  if (tool==='bop-gun') return mesh.parent?.name==='Bop gun' && mesh.geometry.type==='BoxGeometry';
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
    const whole=[];
    for(let i=0;i<total;i+=3) {
      const tri=new Triangle(...[i,i+1,i+2].map(k=>points[indices?indices.getX(k):k]));
      if(tri.getArea()>1e-12) whole.push(tri);
    }
    // The RPG and wrench combine many disconnected pieces in a single GLB mesh.
    // Keep the complete connected grip for inside/outside tests, including its caps.
    const withinGrip=face=>{
      const p=face.getMidpoint(new Vector3());
      if(tool==='ember-pot') return p.y>=-.1;
      if(tool==='ember-tongs') return p.y<=.07;
      if(tool==='rpg') return Math.abs(p.z-(side==='R'?0:-.34))<=.04 && p.y<=.08 && p.y>=-.095;
      if(tool==='wrench') return p.y<=.065 && p.y>=-.10;
      return true;
    };
    const portions=connectedParts(whole);
    for(const part of portions) {
      const target=part.filter(withinGrip);
      if(!target.length) continue;
      for(const face of target) {face.part=part;shapes.push(face);}
    }
  });
  if(!shapes.length) throw Error('No grip triangles on '+tool);
  return shapes;
}
function connectedParts(faces) {
  const vertices=new Map(), roots=faces.map((_,i)=>i);
  function root(i) {
    while(roots[i]!==i) {roots[i]=roots[roots[i]];i=roots[i];}
    return i;
  }
  for(const [i,face] of faces.entries()) for(const p of [face.a,face.b,face.c]) {
    const key=p.toArray().map(v=>Math.round(v*1e6)).join(',');
    if(vertices.has(key)) roots[root(i)]=root(vertices.get(key));
    else vertices.set(key,i);
  }
  return [...Map.groupBy(faces,(_,i)=>root(i)).values()];
}
// Test closure on each complete component. Convex components use planes; concave ones use the mesh.
function gripSolids(shapes) {
  const groups=new Set(shapes.map(f=>f.part)), solids=[];
  for(const group of groups) {
    const key=p=>p.toArray().map(v=>Math.round(v*1e6)).join(',');
    const edges=new Map(), vertices=new Map();
    for(const {a,b,c} of group) for(const [u,v] of [[a,b],[b,c],[c,a]]) {
      const k=[key(u),key(v)].sort().join('|');edges.set(k,(edges.get(k)??0)+1);vertices.set(key(u),u);
    }
    if([...edges.values()].some(n=>n!==2)) {
      solids.openParts=(solids.openParts??0)+1;
      continue;
    }
    const center=new Vector3();
    for(const v of vertices.values()) center.add(v);
    center.multiplyScalar(1/vertices.size);
    const planes=new Map();
    for(const face of group) {
      const normal=face.getNormal(new Vector3());
      if(normal.dot(center.clone().sub(face.a))>0) normal.negate();
      const offset=normal.dot(face.a);
      planes.set(key(normal)+':'+Math.round(offset*1e6),[normal,offset]);
    }
    const boundaries=[...planes.values()];
    const convex=boundaries.every(([n,d])=>[...vertices.values()].every(p=>n.dot(p)<=d+.00001));
    solids.push({planes:convex?boundaries:null,faces:group,bounds:new Box3().setFromPoints([...vertices.values()])});
  }
  return solids;
}
const rayDirection=new Vector3(.697,.329,.637).normalize();
const ray=new Ray(new Vector3(),rayDirection), nearest=new Vector3();
function solidDepth(point,solids) {
  let penetration=0;
  for(const {planes,faces,bounds} of solids) {
    if(!bounds.containsPoint(point)) continue;
    if(!planes) {
      // A torus and the tapered wrench cannot be represented by convex planes.
      // Odd ray crossings place the point inside the original, closed triangles.
      ray.origin.copy(point);
      const hits=new Set();
      for(const {a,b,c} of faces)
        if(ray.intersectTriangle(a,b,c,false,nearest)) hits.add(Math.round(nearest.distanceTo(point)*1e7));
      if(hits.size%2) {
        let distance=Infinity;
        for(const face of faces) distance=Math.min(distance,face.closestPointToPoint(point,nearest).distanceToSquared(point));
        penetration=Math.max(penetration,Math.sqrt(distance));
      }
      continue;
    }
    let depth=Infinity;
    for(const [normal,offset] of planes) {
      depth=Math.min(depth,offset-normal.dot(point));
      if(depth<=0) break;
    }
    penetration=Math.max(penetration,depth);
  }
  return penetration;
}
// The deepest point can lie between the GLB vertices. For a convex part,
// clip the actual skin triangle against all the inward-offset handle planes.
// A surviving polygon proves that some skin is at least that deep.
function convexTriangleDepth(corners,planes,known) {
  let high=Infinity;
  for(const [n,d] of planes) high=Math.min(high,Math.max(...corners.map(p=>d-n.dot(p))));
  let low=known;
  while(high-low>.00005) {
    const threshold=(high+low)/2;
    let polygon=corners;
    for(const [n,d] of planes) {
      const clipped=[];
      for(let i=0;i<polygon.length;i++) {
        const a=polygon[i],b=polygon[(i+1)%polygon.length];
        const da=d-threshold-n.dot(a), db=d-threshold-n.dot(b);
        if(da>=0) clipped.push(a);
        if((da>=0)!==(db>=0)) clipped.push(a.clone().lerp(b,da/(da-db)));
      }
      polygon=clipped;
      if(!polygon.length) break;
    }
    if(polygon.length) low=threshold;
    else high=threshold;
  }
  return low;
}
// Face weights are the mean of their three vertices. Any finger-owned vertex
// still has its own 2 mm penetration test, including on a mixed triangle.
function wristShare(mesh, tri, side) {
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  const wrist=mesh.skeleton.bones.findIndex(b=>b.name==='wrist_'+side);
  let sum=0;
  for(const i of tri) for(let k=0;k<4;k++)
    if(skinIndex.getComponent(i,k)===wrist) sum+=skinWeight.getComponent(i,k);
  return sum/tri.length;
}
function heelFaces(side) {
  const faces=[];
  for(const mesh of skins) {
    const geom=mesh.geometry, index=geom.index, count=index?.count??geom.attributes.position.count;
    for(let k=0;k<count;k+=3) {
      const tri=[k,k+1,k+2].map(i=>index?index.getX(i):i);
      if(wristShare(mesh,tri,side)>.5) faces.push({mesh,tri});
    }
  }
  return faces;
}
const deepFaces={};
function posedSurfaceDepth(key,mount,solids,known,faces=fingerFaces[key]) {
  delete deepFaces[key];
  if(!solids.length) return null;
  let deepest=known??0;
  const posed=new Map();
  for(const {mesh,tri} of faces) {
    if(!posed.has(mesh)) posed.set(mesh,new Map());
    const points=posed.get(mesh);
    const corners=tri.map(i=>{
      if(!points.has(i)) points.set(i,mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))));
      return points.get(i);
    });
    const box=new Box3().setFromPoints(corners);
    for(const part of solids) {
      if(!part.bounds.intersectsBox(box)) continue;
      if(part.planes) {
        const depth=convexTriangleDepth(corners,part.planes,deepest);
        if(depth>deepest && process.argv.includes('--trace-face')) {
          const a=mesh.geometry.attributes;
          let witness=corners[0],value=-1,escape=null;
          for(let x=0;x<=32;x++) for(let y=0;y<=32-x;y++) {
            const at=corners[0].clone().multiplyScalar(x/32).addScaledVector(corners[1],y/32).addScaledVector(corners[2],(32-x-y)/32);
            const distance=solidDepth(at,[part]);
            if(distance>value) {value=distance;witness=at;}
          }
          if(value>0) {
            const face=part.planes.reduce((best,p)=>p[1]-p[0].dot(witness)<best[1]-best[0].dot(witness)?p:best);
            escape=mm(face[0].clone().multiplyScalar(value));
          }
          deepFaces[key]={depthMm:round(depth*1000),points:corners.map(mm),inside:mm(witness),exitMm:escape,box:[mm(part.bounds.min),mm(part.bounds.max)],
            indices:tri, vertexDepthsMm:corners.map(c=>round(solidDepth(c,[part])*1000)),
            bones:tri.map(id=>mesh.skeleton.bones[a.skinIndex.getComponent(id,0)].name),
            wristWeights:tri.map(id=>wristShare(mesh,[id],key[0]))};
        }
        deepest=depth;continue;
      }
      // Distance to a closed surface varies by at most the distance travelled.
      // Stop once a subtriangle could improve the largest known depth by <0.15 mm.
      const pending=[corners];
      while(pending.length) {
        const [a,b,c]=pending.pop(), mid=a.clone().add(b).add(c).multiplyScalar(1/3);
        if(!part.bounds.intersectsBox(new Box3().setFromPoints([a,b,c]))) continue;
        const depth=solidDepth(mid,[part]);
        deepest=Math.max(deepest,depth);
        const radius=Math.max(mid.distanceTo(a),mid.distanceTo(b),mid.distanceTo(c));
        if(depth+radius<=deepest+.00015) continue;
        // When the centre is outside, its distance to the surface tightens the bound.
        if(depth===0) {
          let nearest=Infinity;
          for(const face of part.faces) nearest=Math.min(nearest,face.closestPointToPoint(mid,new Vector3()).distanceToSquared(mid));
          if(radius-Math.sqrt(nearest)<=deepest+.00015) continue;
        }
        const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);
        pending.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);
      }
    }
  }
  return deepest;
}
// Solve in the posed rig. The original joints supply the lengths. Each rotation moves
// the already-skinned end along a circular arc about a real joint.
const fit = process.argv.includes('--fit');
const verify = process.argv.includes('--check');
const failures=[];
if(breadth && Math.abs(breadth.ratio-breadth.sourceRatio)>.1) failures.push('Forearm/hand breadth '+breadth.ratio.toFixed(3)+' versus photo '+breadth.sourceRatio.toFixed(3));
const stored = process.argv.includes('--stored');
if (fit && stored) throw Error('Choose fitting or measuring stored rotations, not both');
const grips = {};
function jointOffsets(tool, mount, side, shapes, solids, bailPass = 0, spreadAxes = {}) {
  const result={};
  for(const digit of digits) {
    const key=side+digit, patch=contactPatch(tool,key);
    const bones=[0,1,2].map(i=>asset.scene.getObjectByName('finger_'+digit+'_'+i+'_'+side));
    const initial=bones.map(b=>b.quaternion.clone());
    const indices=new Map(), skinPoints=[], triangles=[], toMount=new Map();
    const unitPoint = new Vector3();
    function vertex(mesh,i) {
      if(!indices.has(mesh)) indices.set(mesh,new Map());
      const lookup=indices.get(mesh);
      if(!lookup.has(i)) {
        const attrs = mesh.geometry.attributes, influences = [];
        const original = new Vector3().fromBufferAttribute(attrs.position,i).applyMatrix4(mesh.bindMatrix);
        for (let j=0;j<4;j++) {
          const weight = attrs.skinWeight.getComponent(i,j);
          if (!weight) continue;
          const index = attrs.skinIndex.getComponent(i,j);
          const local = original.clone().applyMatrix4(mesh.skeleton.boneInverses[index]);
          influences.push({local,weight,bone:mesh.skeleton.bones[index]});
        }
        if (!toMount.has(mesh)) toMount.set(mesh,mount.matrixWorld.clone().invert().multiply(mesh.matrixWorld).multiply(mesh.bindMatrixInverse));
        lookup.set(i,skinPoints.length);
        skinPoints.push({mesh,i,point:new Vector3(),influences,transform:toMount.get(mesh)});
      }
      return lookup.get(i);
    }
    if (solids.length) for(const {mesh,tri} of fingerFaces[key]) triangles.push(tri.map(i=>vertex(mesh,i)));
    const padIndices=patch.map(({mesh,i})=>vertex(mesh,i));
    const palmBand=digit==='thumb'?[]:palmSamples[side][{pinky:0,ring:1,middle:1,index:2}[digit]];
    const palmPoints=palmBand.filter((_,i)=>i%Math.max(1,Math.floor(palmBand.length/14))===0)
      .map(({mesh,ids,weights})=>({ids:ids.map(i=>vertex(mesh,i)),weights}));
    const thin=solids.filter(p=>p.planes).map(p=>{
      const size=p.bounds.getSize(new Vector3()).toArray(),axis=size.indexOf(Math.min(...size));
      const lo=p.bounds.min.getComponent(axis),hi=p.bounds.max.getComponent(axis);
      return {axis,centre:(lo+hi)/2,span:hi-lo,planes:p.planes.filter(([n])=>Math.abs(n.getComponent(axis))<.9)};
    }).filter(p=>p.span<.012 && p.planes.length>=3);

    const last=Math.max(...patches[key].map(row=>row.fromLastJoint));
    const capIndices=patches[key].filter(row=>row.fromLastJoint>=last-.00025).map(({mesh,i})=>vertex(mesh,i));
    const target=targetTip(tool,key,shapes,solids);
    const openTarget=tool!=='ember-pot' && digit!=='thumb' &&
      shapes.every(face=>face.closestPointToPoint(target,new Vector3()).distanceTo(target)>.0003);
    let excessReachWeight=0;
    const indexTarget = bailPass > 0 && digit === 'thumb' ? targetTip(tool,side+'index',shapes,solids) : null;
    const edges=new Set();
    for(const [a,b,c] of triangles) for(const [i,j] of [[a,b],[b,c],[c,a]])
      edges.add(Math.min(i,j)+','+Math.max(i,j));
    const edgePairs=[...edges].map(pair=>pair.split(',').map(Number));
    // The second bail fit can also aim the knuckle spread within its permitted cone.
    // The spread magnitude still cannot exceed 15 degrees.
    const spreadAxis=spreadAxes[key];
    const angles=spreadAxis ? [0,0,0,0,0] : [0,0,0,0];
    const tilt=new Vector3(), turn=new Quaternion();
    const near=new Vector3(), interior=new Vector3(), cap=new Vector3();
    function apply() {
      for(let i=0;i<3;i++) {
        const q=bones[i].quaternion.copy(initial[i]);
        if(i===0) {
          const axis=spreadAxis ? tilt.copy(spreadAxis).applyAxisAngle(hinges[key][0].bend,angles[4]) : hinges[key][0].spread;
          q.multiply(turn.setFromAxisAngle(axis,angles[3]));
        }
        q.multiply(turn.setFromAxisAngle(hinges[key][i].bend,angles[i]));
      }
      // Updating the knuckle also updates both child finger joints.
      bones[0].updateWorldMatrix(true,true);
    }
    function cost() {
      let closest=Infinity, deepest=0, sum=0;
      // The optimizer changes only finger rotations. Keep the rest point in
      // each influencing bone's space; the independent final check skins the GLB normally.
      for(const {point,influences,transform} of skinPoints) {
        point.set(0,0,0);
        for (const {local,weight,bone} of influences)
          point.addScaledVector(unitPoint.copy(local).applyMatrix4(bone.matrixWorld),weight);
        point.applyMatrix4(transform);
      }
      for(const index of padIndices) {
        const point=skinPoints[index].point;
        for(const face of shapes) closest=Math.min(closest,face.closestPointToPoint(point,near).distanceToSquared(point));
      }
      function observe(point) {
        const excess=Math.max(0,solidDepth(point,solids)-.00145);
        deepest=Math.max(excess,deepest);sum+=excess*excess;
      }
      if(solids.length) {
        for(const {point} of skinPoints) observe(point);
        for(const [a,b] of edgePairs) observe(interior.copy(skinPoints[a].point).lerp(skinPoints[b].point,.5));
        for(const [a,b,c] of triangles)
          observe(interior.copy(skinPoints[a].point).add(skinPoints[b].point).add(skinPoints[c].point).multiplyScalar(1/3));
      }
      // Thin solid parts can lie entirely between three skin vertices. At the
      // mid-plane, penalize distance to the nearest free edge as well as depth.
      let cross=0, palm=Infinity;
      for(const part of thin) for(const tri of triangles) {
        const cuts=[];
        for(let k=0;k<3;k++) {
          const a=skinPoints[tri[k]].point,b=skinPoints[tri[(k+1)%3]].point;
          const x=a.getComponent(part.axis)-part.centre,y=b.getComponent(part.axis)-part.centre;
          if((x<0)!==(y<0)) cuts.push(a.clone().lerp(b,x/(x-y)));
        }
        if(cuts.length!==2) continue;
        for(const t of [0,.25,.5,.75,1]) {
          const at=interior.copy(cuts[0]).lerp(cuts[1],t);
          const d=Math.min(...part.planes.map(([n,h])=>h-n.dot(at)));
          cross=Math.max(cross,d);
        }
      }
      for(const p of palmPoints) {
        const at=interior.set(0,0,0);
        p.ids.forEach((id,i)=>at.addScaledVector(skinPoints[id].point,p.weights[i]));
        for(const face of shapes) palm=Math.min(palm,face.closestPointToPoint(at,near).distanceToSquared(at));
      }
      const palmError=Number.isFinite(palm)?Math.max(0,Math.sqrt(palm)-.0025):0;
      const count=skinPoints.length+edgePairs.length+triangles.length;
      cap.set(0,0,0);
      for(const i of capIndices) cap.add(skinPoints[i].point);
      cap.multiplyScalar(1/capIndices.length);
      const displacement=cap.distanceTo(target);
      const capError=tool==='ember-pot'?0:digit==='thumb'?.10*displacement*displacement:
        .14*displacement*displacement+12*Math.max(0,displacement-.0055)**2;
      // The fixed thin bail hangs from the finger pads. A refit whose
      // pads still miss it gives their measured separation first priority.
      const gapWeight=bailPass > 0 ? 14 : digit==='thumb'||tool==='ember-pot' ? 2 : .55;
      const thumbDepth = indexTarget ? Math.sign(target.z-indexTarget.z)*(cap.z-(target.z+indexTarget.z)/2) : 1;
      const missingThumb = Math.max(0,.001-thumbDepth);
      return excessReachWeight*Math.max(0,displacement-.0070)**2+28*missingThumb**2+capError+gapWeight*closest+130*deepest*deepest+12*sum/count+85*cross*cross+3*palmError*palmError+1e-9*angles.reduce((sum,ang)=>sum+ang*ang,0);
    }
    // Opening one joint while closing its neighbour rolls a pad along the
    // handle. A single-joint search can stop on the wrong side of a corner.
    const turns=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1],
      [1,-1,0,0],[0,1,-1,0],[1,0,-1,0],[1,0,0,-1],[1,0,0,1]];
    if (spreadAxis) turns.push([0,0,0,0,2], [1,0,0,0,1], [0,1,0,0,-1]);
    const starts=[[0,0,0,0],[15,55,30,-12],[15,55,30,12],[55,15,40,0],[-15,80,10,0]];
    if(bailPass===2) starts.push([75,25,45,-15],[75,25,45,15],[35,75,60,-15],[35,75,60,15]);
    const clamp=(k,value)=>{
      if (k===4) return Math.max(-Math.PI/2,Math.min(Math.PI/2,value));
      const low=k===3?-15/degrees:-hinges[key][k].restFlex;
      const high=k===3?15/degrees:105/degrees-hinges[key][k].restFlex;
      return Math.max(low,Math.min(high,value));
    };
    let bestAngles=angles.slice(), bestScore=Infinity;
    function search(start) {
      for(let k=0;k<angles.length;k++) angles[k]=clamp(k,(start[k] ?? 0)/degrees);
      apply();
      let best=cost();
      for(const step of [15,8,4,2,1,.5,.25]) {
        for(let pass=0;pass<9;pass++) {
          let improved=false;
          for(const turn of turns) {
            const old=angles.slice(); let pick=old;
            for(const sign of [-1,1]) {
              for(let k=0;k<angles.length;k++) angles[k]=clamp(k,old[k]+sign*(turn[k] ?? 0)*step/degrees);
              apply();
              const score=cost();
              if(score<best-1e-12) {best=score;pick=angles.slice();improved=true;}
            }
            angles.splice(0,angles.length,...pick);
            apply();
          }
          if(!improved || best<.0002**2) break;
        }
        if(best<.0002**2) break;
      }
      if(best<bestScore) {bestAngles=angles.slice();bestScore=best;}
    }
    for (const start of starts) {
      search(start);
      if (bestScore<.0002**2) break;
    }
    angles.splice(0,angles.length,...bestAngles);
    apply();
    if (openTarget && patchCentre(key,mount).distanceTo(target)>.008) {
      // The first fit may sacrifice an open-air endpoint for internal clearance.
      // Refit only the missed digit from its own pose, with the same bend limits.
      excessReachWeight=2400;
      bestScore=Infinity;
      search(bestAngles.map(a=>a*degrees));
      angles.splice(0,angles.length,...bestAngles);
      apply();
    }
    for(let i=0;i<3;i++) {
      const q=initial[i].clone().invert().multiply(bones[i].quaternion).normalize();
      if(q.angleTo(new Quaternion())>.0001) result[bones[i].name]=q.toArray().map(v=>+v.toFixed(7));
    }
  }
  return result;
}

// The left hand rests beside one-handed tools. Keep it loose, with the
// four fingers following the middle finger instead of fanning away.
function restingLeftHand(gatherAtCoil) {
  const offsets = {};
  const knuckle = digit => asset.scene.getObjectByName('finger_'+digit+'_0_L').getWorldPosition(new Vector3());
  const index = knuckle('index'), last = knuckle('pinky');
  const across = index.clone().sub(last).normalize(), centre = index.clone().lerp(last,.5);
  for (const digit of digits) {
    // The idle wrist next to the coil and the hand under the reload point
    // the finger ends more directly at the camera. Open the middle joints
    // slightly and gather their ends across the palm.
    const flex = digit === 'thumb' ? [26, 32, 23] : gatherAtCoil ? [41, 44, 28] : [47, 53, 33];
    const bones = flex.map((_,i) => asset.scene.getObjectByName('finger_'+digit+'_'+i+'_L'));
    const initial = bones.map(bone => bone.quaternion.clone());
    const axes = hinges['L'+digit];
    const curls = flex.map((angle,i) => new Quaternion().setFromAxisAngle(axes[i].bend,angle/degrees-axes[i].restFlex));
    const rootRotation = bones[0].getWorldQuaternion(new Quaternion());
    bones.forEach((bone,i)=>bone.quaternion.copy(initial[i]).multiply(curls[i]));
    bones[0].updateWorldMatrix(true,true);
    // Spread across the palm after the finger bends. The straight finger's
    // spread axis runs along a curled tip and barely brings the ends together.
    const spreadAxis = patchCentre('L'+digit).sub(knuckle(digit)).cross(across).normalize()
      .applyQuaternion(rootRotation.invert());
    const wanted = (gatherAtCoil ? .42 : .60) * knuckle(digit).sub(centre).dot(across);
    let best = Infinity;
    // Joint positions stay fixed. Choose the small knuckle spread which
    // gathers the tips after applying their actual half-closed curls.
    for (let spread = digit === 'thumb' ? 0 : -14; spread <= (digit === 'thumb' ? 0 : 14); spread++) {
      const turns = curls.map(q=>q.clone());
      turns[0].premultiply(new Quaternion().setFromAxisAngle(spreadAxis,spread/degrees));
      bones.forEach((bone,i)=>bone.quaternion.copy(initial[i]).multiply(turns[i]));
      bones[0].updateWorldMatrix(true,true);
      const error = Math.abs(patchCentre('L'+digit).sub(centre).dot(across)-wanted);
      if (error<best) {
        best=error;
        bones.forEach((bone,i)=>{offsets[bone.name]=turns[i].toArray().map(v=>+v.toFixed(7));});
      }
    }
    bones.forEach((bone,i)=>bone.quaternion.copy(initial[i]));
    bones[0].updateWorldMatrix(true,true);
  }
  return offsets;
}

const sectionCentre=ring=>ring.reduce((s,{mesh,i})=>s.add(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))),new Vector3()).multiplyScalar(1/ring.length);
const wrist=asset.scene.getObjectByName('wrist_R');
// Existing fitting models can try their recorded bind landmark before a new
// export. A stored-grip measurement always uses the landmark in its own file.
const elbow = skins[0].userData.forearmElbow ??
  (fit && skins[0].userData.crewPhoto ? registrations[owner]?.forearmElbow : null);
const forearmDirection = elbow
  ? new Vector3().fromArray(elbow).sub(wrist.getWorldPosition(new Vector3()))
  : sectionCentre(forearmSections[1]).sub(sectionCentre(forearmSections[0]));
const rollAxis=forearmDirection.normalize().applyQuaternion(wrist.getWorldQuaternion(new Quaternion()).invert());

function fitPotRoll(mount,faces,solids,bailPass = 0) {
  const bones=digits.flatMap(d=>[0,1,2].map(i=>asset.scene.getObjectByName('finger_'+d+'_'+i+'_R')));
  const initial=bones.map(b=>b.quaternion.clone()), wristRest=wrist.quaternion.clone();
  function restore() {
    wrist.quaternion.copy(wristRest);
    bones.forEach((b,i)=>b.quaternion.copy(initial[i]));
    wrist.updateWorldMatrix(true,true);
  }
  const thumbTarget=targetTip('ember-pot','Rthumb',faces,solids);
  const indexTarget=targetTip('ember-pot','Rindex',faces,solids);
  let best=null;
  function tryRoll(deg, spreadAxes) {
    restore();
    const offset=new Quaternion().setFromAxisAngle(rollAxis,deg/degrees);
    wrist.quaternion.multiply(offset);wrist.updateWorldMatrix(true,true);
    const joints=jointOffsets('ember-pot',mount,'R',faces,solids,bailPass,spreadAxes);
    const gaps=digits.map(digit=>{
      let gap=Infinity;
      for(const {mesh,i} of contactPatch('ember-pot','R'+digit)) {
        const at=mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
        for(const face of faces) gap=Math.min(gap,face.closestPointToPoint(at,new Vector3()).distanceTo(at));
      }
      return gap*1000;
    });
    const thumb=patchCentre('Rthumb',mount);
    const nearMm=1000*Math.sign(thumbTarget.z-indexTarget.z)*(thumb.z-(thumbTarget.z+indexTarget.z)/2);
    const missingThumb=bailPass ? Math.max(0,1-nearMm) : 0;
    const padGap=Math.max(...gaps.slice(1));
    const limitError=bailPass===2 ? Math.max(0,padGap-1.8,gaps[0]-.2) : 0;
    const score=200*limitError**2+28*missingThumb**2+4*Math.max(...gaps)**2+gaps.reduce((sum,d)=>sum+d*d,0)+.0001*deg*deg;
    if(!best || score<best.score) best={score,deg,joints,offset,nearMm,padGap,thumbGap:gaps[0]};
  }
  const stride = [30,15,10][bailPass];
  for(let deg=-90;deg<=90;deg+=stride) tryRoll(deg);
  for(const step of [12,5,2]) {
    const start=best.deg;
    for(const sign of [-1,1]) if(Math.abs(start+sign*step)<=90) tryRoll(start+sign*step);
  }
  if (bailPass === 2 && best.padGap > 2) {
    // A wide hand can reach the bail in the bend plane yet miss it across
    // the palm. Aim the permitted knuckle spread at the already-curled pad.
    restore();
    wrist.quaternion.multiply(best.offset);
    bones.forEach((bone,i) => {
      if (best.joints[bone.name]) bone.quaternion.copy(initial[i]).multiply(new Quaternion().fromArray(best.joints[bone.name]));
    });
    wrist.updateWorldMatrix(true,true);
    const spreadAxes = {};
    const mountRotation = mount.getWorldQuaternion(new Quaternion());
    for (const digit of digits.filter(name => name !== 'thumb')) {
      const key = 'R'+digit, joint = asset.scene.getObjectByName('finger_'+digit+'_0_R');
      const pivot = mount.worldToLocal(joint.getWorldPosition(new Vector3()));
      let nearest = Infinity, across;
      for (const {mesh,i} of contactPatch('ember-pot',key)) {
        const pad = mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
        for (const face of faces) {
          const handle = face.closestPointToPoint(pad,new Vector3());
          const gap = pad.distanceToSquared(handle);
          if (gap >= nearest) continue;
          nearest = gap;
          across = pad.clone().sub(pivot).cross(handle.sub(pivot));
        }
      }
      if (!across || nearest < .002**2) continue;
      const neutral = joint.parent.getWorldQuaternion(new Quaternion()).multiply(initial[bones.indexOf(joint)]);
      across.applyQuaternion(mountRotation).applyQuaternion(neutral.invert());
      const bend = hinges[key][0].bend;
      across.addScaledVector(bend,-across.dot(bend));
      if (across.lengthSq() > 1e-12) spreadAxes[key] = across.normalize();
    }
    const roll = best.deg;
    for (const change of [0,-12,12,-24,24]) {
      if (Math.abs(roll+change) <= 90) tryRoll(roll+change,spreadAxes);
    }
    // The best tilted pad can fall between the coarse wrist samples. For a
    // remaining near miss, refine around that wrist turn using the same cone.
    if (best.padGap>2 && best.padGap<6) {
      for (const step of [5,2,.5]) {
        const centre=best.deg;
        for (const sign of [-1,1]) if (Math.abs(centre+sign*step)<=90)
          tryRoll(centre+sign*step,spreadAxes);
      }
    }
  }
  restore();
  // A touching thumb may still be on the far side. Refit that pose against
  // the hand's original near side before accepting it as a hooked grip.
  if(bailPass<2 && (best.nearMm<=0 || best.padGap>2 || best.thumbGap>.3)) return fitPotRoll(mount,faces,solids,bailPass+1);
  wrist.quaternion.multiply(best.offset);
  for(const bone of bones) if(best.joints[bone.name]) bone.quaternion.multiply(new Quaternion().fromArray(best.joints[bone.name]));
  wrist.updateWorldMatrix(true,true);
  return {...best.joints,wrist_R:best.offset.toArray().map(v=>+v.toFixed(7))};
}

// Pinch the fleshy web below the little finger when it rests on the broad Taser grip.
// Nearly all the load at the deepest shared corner goes to the wrist. Curling a
// phalanx cannot move that corner. Bake a local shape in rest space for this hold.
function fitTaserWeb(mesh,mount,solids,limit) {
  const pos=mesh.geometry.attributes.position;
  const original=pos.clone(), point=i=>mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
  const finger=fingerFaces.Rpinky.filter(({mesh,tri})=>wristShare(mesh,tri,'R')<=.5);
  const wristOrLittle=i=>{
    const a=mesh.geometry.attributes;
    let share=0;
    for(let k=0;k<4;k++) {
      const bone=mesh.skeleton.bones[a.skinIndex.getComponent(i,k)].name;
      if(bone==='wrist_R'||bone.startsWith('finger_pinky_')) share+=a.skinWeight.getComponent(i,k);
    }
    return share>.50;
  };
  const eligible=Array.from({length:pos.count},(_,i)=>i).filter(wristOrLittle);
  for(let pass=0;pass<15;pass++) {
    let deepest=limit, corners, part;
    for(const {tri} of finger) {
      const pts=tri.map(point);
      for(const solid of solids) {
        if(!solid.planes) throw Error('The Taser fitting needs its closed grip.');
        const depth=convexTriangleDepth(pts,solid.planes,deepest);
        if(depth>deepest) {deepest=depth;corners=pts;part=solid;}
      }
    }
    if(!corners) break;
    let centre=corners[0], best=-1;
    for(let x=0;x<=32;x++) for(let y=0;y<=32-x;y++) {
      const p=corners[0].clone().multiplyScalar(x/32).addScaledVector(corners[1],y/32).addScaledVector(corners[2],(32-x-y)/32);
      const d=solidDepth(p,[part]);
      if(d>best) {best=d;centre=p;}
    }
    const [normal]=part.planes.reduce((a,b)=>a[1]-a[0].dot(centre)<b[1]-b[0].dot(centre)?a:b);
    const strength=Math.min(.008,deepest-limit+.0015);
    for(const i of eligible) {
      const at=point(i), distance=at.distanceTo(centre);
      if(distance>=.032) continue;
      const x=distance/.032, falloff=(1-x*x)**2;
      const local=new Vector3().fromBufferAttribute(pos,i), basis=[];
      for(const axis of ['x','y','z']) {
        const probe=local.clone();probe[axis]+=.001;
        pos.setXYZ(i,probe.x,probe.y,probe.z);
        basis.push(point(i).sub(at).multiplyScalar(1000));
      }
      const [a,b,c]=basis;
      const inverse=new Matrix3().set(a.x,b.x,c.x,a.y,b.y,c.y,a.z,b.z,c.z).invert();
      local.add(normal.clone().multiplyScalar(strength*falloff).applyMatrix3(inverse));
      pos.setXYZ(i,local.x,local.y,local.z);
    }
  }
  const changed=[];
  for(const i of eligible) {
    const d=new Vector3().fromBufferAttribute(pos,i).sub(new Vector3().fromBufferAttribute(original,i));
    if(d.lengthSq()>1e-16) changed.push([i,...d.toArray()]);
  }
  return {count:pos.count,changed};
}

async function bakeTaserWeb(source,fit) {
  if (!fit.changed.length) return;
  const allowed=new Set(['rook',...Object.keys(CREW)].flatMap(id=>
    ['first-person/hands/'+id,'first-person/hands/'+id+'.fitting']));
  if (!allowed.has(source)) throw Error('Write a Taser fit only into an authored hand.');
  const file=new URL(source+'.glb',base), bytes=await readFile(file);
  const end=20+bytes.readUInt32LE(12), scene=JSON.parse(bytes.subarray(20,end).toString('utf8'));
  const primitive=scene.meshes.find(m=>m.primitives.some(p=>p.attributes.JOINTS_0!=null));
  if(!primitive || primitive.primitives.length!==1 || primitive.primitives[0].targets) throw Error('Unexpected hand morph layout.');
  const prior=bytes.subarray(end+8), indices=Buffer.alloc(4*Math.ceil(fit.changed.length/2));
  const values=Buffer.alloc(fit.changed.length*12), min=[0,0,0], max=[0,0,0];
  fit.changed.forEach(([i,...delta],n)=>{
    indices.writeUInt16LE(i,2*n);
    delta.forEach((v,j)=>{values.writeFloatLE(v,12*n+4*j);min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);});
  });
  const indexView=scene.bufferViews.length, valueView=indexView+1;
  scene.bufferViews.push({buffer:0,byteOffset:prior.length,byteLength:2*fit.changed.length},
    {buffer:0,byteOffset:prior.length+indices.length,byteLength:values.length});
  const accessor=scene.accessors.length;
  scene.accessors.push({componentType:5126,count:fit.count,type:'VEC3',min,max,sparse:{count:fit.changed.length,
    indices:{bufferView:indexView,componentType:5123},values:{bufferView:valueView}}});
  primitive.primitives[0].targets=[{POSITION:accessor}];primitive.weights=[0];
  primitive.extras={...primitive.extras,targetNames:['taser-pinky-web']};
  const binary=Buffer.concat([prior,indices,values]); scene.buffers[0].byteLength=binary.length;
  const json=Buffer.from(JSON.stringify(scene)), jsonSize=4*Math.ceil(json.length/4);
  const header=Buffer.alloc(20), binHeader=Buffer.alloc(8);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+jsonSize+binary.length,8);
  header.writeUInt32LE(jsonSize,12);header.write('JSON',16);
  binHeader.writeUInt32LE(binary.length,0);binHeader.write('BIN',4);
  const candidate=new URL(source+'.web-'+process.pid+'.glb',base);
  await writeFile(candidate,Buffer.concat([header,json,Buffer.alloc(jsonSize-json.length,32),binHeader,binary]),{flag:'wx'});
  try { await rename(candidate,file); }
  finally { await unlink(candidate).catch(error=>{if(error.code!=='ENOENT') throw error;}); }
}

const option=name=>process.argv.find(arg=>arg.startsWith('--'+name+'='))?.split('=')[1];
const selectedTool=option('tool'), movement=option('movement'), progress=option('progress');
if(selectedTool && !tools.includes(selectedTool)) throw Error('Unknown tool '+selectedTool);
if(movement && !asset.animations.some(clip=>clip.name===movement)) throw Error('Unknown movement '+movement);
if(progress!=null && (!Number.isFinite(+progress) || +progress<0 || +progress>1)) throw Error('Use a progress fraction from 0 to 1');
const mixer = new AnimationMixer(asset.scene), measurements = {};
const reloadReference=stored && (!selectedTool || selectedTool==='rpg') && ['reload','aim-reload'].includes(movement);
const gathered={};
if(reloadReference) {
  // Read the actual resting hand alongside the coil in its idle clip. Keep the
  // targets in the left wrist frame so lifting the launcher cannot move them.
  const idle=mixer.clipAction(asset.animations.find(clip=>clip.name==='idle'));
  idle.play(); mixer.setTime(.25);
  applyItemGrip(asset.scene,sourcePose,idle,'shock-charge');
  asset.scene.updateMatrixWorld(true);
  const wrist=asset.scene.getObjectByName('wrist_L');
  for(const digit of digits.filter(d=>d!=='thumb')) gathered['L'+digit]=patchCentre('L'+digit,wrist);
  idle.stop();
  for(const mesh of skins) mesh.skeleton.pose();
}
for (const tool of selectedTool?[selectedTool]:tools) {
  const item = await loadFootTool(tool, id=>model('first-person/'+id));
  const mount = asset.scene.getObjectByName((tool==='rpg'?'rpg':'wrench')+'-mount');
  const clip = movement ?? (tool==='rpg'||tool==='shock-charge'?'idle':'wrench-idle');
  for (const mesh of skins) mesh.skeleton.pose();
  const action=mixer.clipAction(asset.animations.find(c=>c.name===clip));
  mount.add(item.scene);
  const seconds=progress == null ? .25 : Number(progress) * action.getClip().duration;
  action.play(); mixer.setTime(seconds); asset.scene.updateMatrixWorld(true);
  if(reference && (movement || progress!=null)) for(const side of ['R','L']) for(const digit of digits) {
    const key=side+digit, joint=asset.scene.getObjectByName('finger_'+digit+'_2_'+side);
    movingTargets[key]=mount.worldToLocal(joint.localToWorld(nativeCapLocal[key].clone()));
  }
  if(stored) {
    applyItemGrip(asset.scene,sourcePose,action,tool);
    asset.scene.updateMatrixWorld(true);
  }
  const sides=tool==='rpg'?['L','R']:['R'];
  if(referenceOnly) {
    const held={};
    for(const side of sides) for(const digit of digits) held[side+digit]=mm(patchCentre(side+digit,mount));
    releasedHolds[tool]=held;
    item.scene.removeFromParent();action.stop();continue;
  }
  const result={clip,seconds,forearmDegrees:forearmAngle(tool)};
  for(const side of sides) {
    const faces=triangles(tool,item,mount,side), solids=gripSolids(faces);
    const error=solids.some(part=>!part.planes) ? .00015 : .00005;
    if (process.argv.includes('--fit-taser-web')) {
      if (!stored || tool!=='taser' || side!=='R') throw Error('Fit the stored right Taser hold.');
      // Keep a quarter millimetre for the independent surface bound.
      const limit=(reference.people[owner].fingerDepthMm.taser.pinky+1-.25)/1000;
      const correction=fitTaserWeb(skins[0],mount,solids,limit);
      if (process.argv.includes('--bake')) await bakeTaserWeb(source,correction);
      console.log(JSON.stringify(correction));
      process.exit(0);
    }
    const checkHeel=!fit && ['taser','bop-gun'].includes(tool);
    if(checkHeel) {
      const heel=posedSurfaceDepth(side+' heel',mount,solids,0,heelFaces(side));
      if(heel==null) throw Error('No solid on '+tool);
      // Retain a separate limit on the finger-adjacent heel faces the
      // original digit-by-digit test already measured. Their limit is the
      // largest released digit-surface reading from that item’s original receipt.
      const adjacent=digits.flatMap(d=>fingerFaces[side+d]).filter(({mesh,tri})=>wristShare(mesh,tri,side)>.5);
      const edge=posedSurfaceDepth(side+' heel edge',mount,solids,0,adjacent);
      const limit=reference.people[owner].heelDepthMm?.[tool];
      const edgeLimit=reference.people[owner].digitSurfaceDepthMm?.[tool];
      result[side+' heel']={depthMm:heel*1000,releasedLimitMm:limit??null,wristWeightAbove:.5,
        fingerAdjacentMm:edge*1000,releasedDigitSurfaceLimitMm:edgeLimit??null,
        deepestFace:deepFaces[side+' heel'],fingerAdjacentFace:deepFaces[side+' heel edge']};
      for(const [label,value,cap] of [['heel',heel,limit],['finger-adjacent heel',edge,edgeLimit]]) {
        if((cap==null && verify) || (cap!=null && value*1000>cap))
          failures.push(tool+' '+side+' '+label+' '+round(value*1000)+' mm versus released '+cap+' mm');
      }
    }
    result[side+' grip topology']={closedParts:solids.length,openParts:solids.openParts??0,depthErrorMm:error*1000};
    if(fit) Object.assign(grips[tool]??={},tool==='ember-pot'?fitPotRoll(mount,faces,solids):jointOffsets(tool,mount,side,faces,solids));
    const offset=(fit?grips[tool]:skins[0].userData.itemGrips?.[tool])?.wrist_R;
    if(offset) {
      const q=new Quaternion().fromArray(offset), axis=new Vector3(q.x,q.y,q.z);
      const angle=q.angleTo(new Quaternion())*degrees;
      const difference=axis.length()<1e-7?0:Math.acos(Math.min(1,Math.abs(axis.normalize().dot(rollAxis))))*degrees;
      result.wristRollDegrees=round(angle);result.wristAxisErrorDegrees=round(difference);
      if(tool!=='ember-pot' || angle>90.001 || difference>.1) failures.push(tool+' unexpected wrist turn '+angle+' / '+difference);
    }

    const pads=palmGaps(side,mount,faces);
    result[side+' palm gaps mm']=pads.map(round);
    if(process.argv.includes('--sample-geometry')) result[side+' palm samples']=palmSamples[side].map(band=>
      band.map(({mesh,ids,weights})=>{
        const at=new Vector3();ids.forEach((i,k)=>at.addScaledVector(mesh.getVertexPosition(i,new Vector3()),weights[k]));
        return mm(mount.worldToLocal(mesh.localToWorld(at)));
      }));
    if(pads.some(x=>!Number.isFinite(x)||x>3)) failures.push(tool+' '+side+' palm stations '+pads.map(round).join('/')+' mm');

    for(const digit of digits) {
      const key=side+digit, expected=targetTip(tool,key,faces,solids);
      const tip=patchCentre(key,mount), delta=tip.distanceTo(expected)*1000;
      const lengthError=Math.abs(restTips[key].lengthMm-reference.people[owner].restTips[key].lengthMm);
      const targetDistance=Math.min(...faces.map(f=>f.closestPointToPoint(expected,new Vector3()).distanceTo(expected)))*1000;
      const capRadius=Math.max(...patches[key].map(({mesh,i})=>mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))).distanceTo(tip)))*1000;
      result[key+' tip']={at:mm(tip),target:mm(expected),errorMm:round(delta),lengthMm:restTips[key].lengthMm,lengthErrorMm:round(lengthError),
        targetToSurfaceMm:round(targetDistance),capRadiusMm:round(capRadius),gapLowerBoundAt8Mm:round(Math.max(0,targetDistance-8-capRadius))};
      if(lengthError>3) failures.push(tool+' '+key+' terminal length misses by '+round(lengthError)+' mm');
      let endpointError=delta;
      if(gathered[key]) {
        const wrist=asset.scene.getObjectByName('wrist_L');
        const at=patchCentre(key,wrist);
        endpointError=at.distanceTo(gathered[key])*1000;
        Object.assign(result[key+' tip'], {releasedOpenErrorMm:round(delta),gatheredErrorMm:round(endpointError),
          gatheredTargetInWristMm:mm(gathered[key]),currentInWristMm:mm(at)});
      }
      if(tool!=='ember-pot' && digit!=='thumb' && endpointError>8)
        failures.push(tool+' '+key+(gathered[key]?' gathered resting':' released')+' cap misses by '+round(endpointError)+' mm');
      const rotations=fit?grips[tool]:stored?skins[0].userData.itemGrips?.[tool]:null;
      const checks=[];
      for(let k=0;k<3;k++) {
        const name='finger_'+digit+'_'+k+'_'+side;
        const q=new Quaternion().fromArray(rotations?.[name]??[0,0,0,1]);
        const {bend,spread}=hinges[side+digit][k];
        const vector=new Vector3(q.x,q.y,q.z);
        const curl=2*Math.atan2(vector.dot(bend),q.w)*degrees;
        const swing=new Quaternion().setFromAxisAngle(bend,curl/degrees);
        const off=q.angleTo(swing)*degrees;
        const axisError=vector.length()<.00001?0:Math.acos(Math.min(1,Math.abs(vector.normalize().dot(bend))))*degrees;
        const absoluteCurl=curl+hinges[side+digit][k].restFlex*degrees;
        checks.push({curlFromBindDegrees:round(curl),curlDegrees:round(absoluteCurl),spreadDegrees:round(off),bendAxisErrorDegrees:round(axisError)});
        if((stored || fit) && (absoluteCurl<-.05 || (k===0?off>15.05:axisError>5.05)))
          throw Error(tool+' '+name+' exceeds the finger limits: '+JSON.stringify(checks[k]));
      }
      result[side+' '+digit+' joints']=checks;
      // A point cannot move farther from a fixed knuckle than the sum of its joint lengths.
      // The weighted bound also covers the few tip vertices shared by two bones.
      const knuckle=asset.scene.getObjectByName('finger_'+digit+'_0_'+side);
      const knuckleAt=mount.worldToLocal(knuckle.getWorldPosition(new Vector3()));
      const minimumReach=Math.min(...faces.map(face=>face.closestPointToPoint(knuckleAt,new Vector3()).distanceTo(knuckleAt)));
      function boundFromKnuckle({mesh,i}) {
        const {skinWeight,skinIndex,position}=mesh.geometry.attributes;
        const rest=new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix);
        let sum=0;
        for(let k=0;k<4;k++) {
          const weight=skinWeight.getComponent(i,k);
          if(!weight) continue;
          const j=skinIndex.getComponent(i,k);
          const bone=mesh.skeleton.bones[j];
          const bonePoint=rest.clone().applyMatrix4(mesh.skeleton.boneInverses[j]);
          let chain=bonePoint.length(), parent=bone;
          while(parent!==knuckle && parent?.name.startsWith('finger_')) {
            chain+=parent.position.length(); parent=parent.parent;
          }
          if(parent!==knuckle) {
            // A vertex blended with a different digit cannot certify a fixed radius.
            if(bone.name.startsWith('finger_')) return Infinity;
            const point=bone.localToWorld(bonePoint);
            chain=point.distanceTo(knuckle.getWorldPosition(new Vector3()));
          }
          sum+=weight*chain;
        }
        return sum;
      }
      const longest=Math.max(...patches[side+digit].map(boundFromKnuckle));
      const shortest=Math.min(...fingerSurface[side+digit].map(boundFromKnuckle));
      const knuckleDepth=solidDepth(knuckleAt,solids);
      result[side+' '+digit+' reach']={knuckleMm:knuckleAt.toArray().map(v=>round(v*1000)),knuckleToSurfaceMm:round(minimumReach*1000),maximumFingerReachMm:round(longest*1000),
        unavoidableGapMm:round(Math.max(0,minimumReach-longest)*1000),
        knuckleDepthMm:round(knuckleDepth*1000),closestSkinUpperBoundMm:round(shortest*1000),
        unavoidablePenetrationMm:round(Math.max(0,knuckleDepth-shortest)*1000)};
      // Use the whole digit, including the proximal and middle bones, for penetration.
      const full=fingerSurface[side+digit], points={};
      for(const [j,{mesh,i}] of full.entries())
        points[j]=mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))).toArray();
      if(process.argv.includes('--sample-geometry')) {
        const at=({mesh,i})=>mm(mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))));
        result[key+' samples']={skin:full.map(at),cap:patches[key].map(at)};
      }
      const triangles=faces.map((face,id)=>({id,vertices:[face.a,face.b,face.c].map(v=>v.toArray())}));
      const target={clip,progress:seconds/action.getClip().duration};
      const contact=measureContactFrame({patch:{vertexIds:full.map((_,j)=>j),handleTriangleIds:triangles.map(t=>t.id)},
        skinnedVertexPositions:points,posedHandleTriangles:triangles,posedClosedHandleFaces:triangles,
        requested:target,actual:target,sampleStamp:1,geometryHash:source});
      const depths=solids.length?Object.values(points).map(p=>solidDepth(new Vector3(...p),solids)):[];
      const vertexMaximum=depths.length?Math.max(...depths):contact.maxPenetration;
      const checkedFaces=checkHeel?fingerFaces[key].filter(({mesh,tri})=>wristShare(mesh,tri,side)<=.5):fingerFaces[key];
      const maximum=fit?vertexMaximum:posedSurfaceDepth(key,mount,solids,vertexMaximum,checkedFaces)??vertexMaximum;
      if(vertexMaximum>0 && depths.length) {
        const index=depths.indexOf(vertexMaximum), {mesh,i}=full[index], attr=mesh.geometry.attributes;
        const weights=Array.from({length:4},(_,k)=>({bone:mesh.skeleton.bones[attr.skinIndex.getComponent(i,k)].name,
          weight:round(100*attr.skinWeight.getComponent(i,k))})).filter(w=>w.weight>0);
        result[side+' '+digit+' deepest vertex']={pointMm:points[index].map(v=>round(v*1000)),weights};
      }
      if(deepFaces[key]) result[key+' deepest face']=deepFaces[key];
      result[side+' '+digit+' depthMm']=maximum==null?'open handle; inspect the sheet':round(maximum*1000);
      let gap=Infinity;
      const padAt=new Vector3(), handleAt=new Vector3();
      for(const {mesh,i} of contactPatch(tool,side+digit)) {
        const tip=mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3())));
        for(const face of faces) {
          const near=face.closestPointToPoint(tip,new Vector3()), distance=near.distanceTo(tip);
          if(distance<gap) {gap=distance;padAt.copy(tip);handleAt.copy(near);}
        }
      }
      result[side+' '+digit]=Math.round(gap*10000)/10;
      if(tool==='ember-pot' || tool==='shock-charge') {
        const mm=point=>point.toArray().map(v=>round(v*1000));
        result[side+' '+digit+' closest']={padMm:mm(padAt),handleMm:mm(handleAt),padToHandleMm:mm(handleAt.clone().sub(padAt))};
      }
      const potPad = tool === 'ember-pot' && digit !== 'thumb';
      // Blocked original endpoints were projected to the grip by targetTip.
      // A released endpoint in free air is checked against its original reach.
      const onSurface = targetDistance <= .3;
      const contactLimit = potPad ? .002 : .0003;
      result[key+' tip'].criterion = gathered[key] ? 'gathered resting hand in wrist frame' : potPad ? 'bail against middle pad' : onSurface ? 'tool contact' : 'released open-air end';
      if ((potPad || onSurface) && gap > contactLimit)
        failures.push(tool+' '+key+' contact gap '+round(gap*1000)+' mm');
      if (digit === 'thumb') {
        // Mount-space depth separates the thumb on the near side from the
        // four fingers curling around the far side in the released grip.
        const other = targetTip(tool, side+'index', faces, solids);
        const near = Math.sign(expected.z - other.z);
        const above = near * (tip.z - (expected.z + other.z) / 2);
        result[key+' tip'].nearSideMm = round(above*1000);
        if (above <= 0) failures.push(tool+' '+key+' misses the near side');
        if (tool === 'ember-pot' && gap > .0003)
          failures.push(tool+' '+key+' misses the bail by '+round(gap*1000)+' mm');
      }
      if (maximum!=null) {
        const released=checkHeel ? reference.people[owner].fingerDepthMm[tool][digit] : null;
        const limit=released==null ? 2 : released+1;
        if (checkHeel) result[key+' comparison']={releasedMm:released, fittedMm:round(maximum*1000), limitMm:limit};
        if ((maximum+error)*1000>limit) failures.push(tool+' '+side+' '+digit+' penetration '+round(maximum*1000)+' mm over limit '+limit+' mm');
      }
    }
  }
  const reload = tool === 'rpg' && (clip === 'reload' || clip === 'aim-reload');
  if (!sides.includes('L') || reload) {
    if (fit && !sides.includes('L')) {
      const rest = restingLeftHand(tool === 'shock-charge');
      Object.assign(grips[tool], rest);
      for (const [name, q] of Object.entries(rest))
        asset.scene.getObjectByName(name).quaternion.multiply(new Quaternion().fromArray(q));
      asset.scene.updateMatrixWorld(true);
    }
    const fingers = ['index', 'middle', 'ring', 'pinky'];
    const tips = fingers.map(digit => patchCentre('L'+digit,mount));
    const knuckles = fingers.map(digit => mount.worldToLocal(asset.scene.getObjectByName(
      'finger_'+digit+'_0_L').getWorldPosition(new Vector3())));
    const axis = knuckles[0].clone().sub(knuckles[3]).normalize();
    const wrist = mount.worldToLocal(asset.scene.getObjectByName('wrist_L').getWorldPosition(new Vector3()));
    result.restingLeft = {
      widthAcrossKnucklesMm: round(knuckles[0].distanceTo(knuckles[3])*1000),
      tipSpreadAcrossPalmMm: round(Math.abs(tips[0].clone().sub(tips[3]).dot(axis))*1000),
      wristToTipsMm: tips.map(tip => round(tip.distanceTo(wrist)*1000)),
      adjacentTipsMm: tips.slice(1).map((tip,i) => round(tip.distanceTo(tips[i])*1000)),
    };
  }
  measurements[tool]=result; item.scene.removeFromParent(); action.stop();
}
if(referenceOnly) console.log(JSON.stringify({source,restTips,holds:releasedHolds}));
else console.log(JSON.stringify({source,breadth,mode:fit?'fit':stored?'stored item rotations':'native animation',units:'mm',tipBand:3,contactToleranceMm:.3,maximumPenetrationMm:2,measurements,...(fit?{grips}:{})},null,2));

if(verify && failures.length) {
  console.error(failures.join('\n'));
  process.exitCode=1;
}
