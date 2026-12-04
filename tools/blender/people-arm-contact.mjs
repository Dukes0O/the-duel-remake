// Measure each fingertip against the mounted item's own triangles, in the posed mesh.
// Usage: node tools/blender/people-arm-contact.mjs trial/arms-rook --stored --check
// Inspect a movement with --tool=rpg --movement=reload --progress=.4.
import {readFile} from 'node:fs/promises';
import {AnimationMixer, Box3, PerspectiveCamera, Quaternion, Ray, Texture, Triangle, Vector3} from 'three';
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
function posedSurfaceDepth(key,mount,solids,known) {
  if(!solids.length) return null;
  let deepest=known??0;
  const posed=new Map();
  for(const {mesh,tri} of fingerFaces[key]) {
    if(!posed.has(mesh)) posed.set(mesh,new Map());
    const points=posed.get(mesh);
    const corners=tri.map(i=>{
      if(!points.has(i)) points.set(i,mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,new Vector3()))));
      return points.get(i);
    });
    const box=new Box3().setFromPoints(corners);
    for(const part of solids) {
      if(!part.bounds.intersectsBox(box)) continue;
      if(part.planes) {deepest=convexTriangleDepth(corners,part.planes,deepest);continue;}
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
const stored = process.argv.includes('--stored');
if (fit && stored) throw Error('Choose fitting or measuring stored rotations, not both');
const grips = {};
function jointOffsets(tool, mount, side, shapes, solids) {
  const result={};
  for(const digit of digits) {
    const key=side+digit, patch=contactPatch(tool,key);
    const bones=[0,1,2].map(i=>asset.scene.getObjectByName('finger_'+digit+'_'+i+'_'+side));
    const initial=bones.map(b=>b.quaternion.clone());
    const indices=new Map(), skinPoints=[], triangles=[];
    function vertex(mesh,i) {
      if(!indices.has(mesh)) indices.set(mesh,new Map());
      const lookup=indices.get(mesh);
      if(!lookup.has(i)) {lookup.set(i,skinPoints.length);skinPoints.push({mesh,i,point:new Vector3()});}
      return lookup.get(i);
    }
    for(const {mesh,tri} of fingerFaces[key]) triangles.push(tri.map(i=>vertex(mesh,i)));
    const padIndices=patch.map(({mesh,i})=>vertex(mesh,i));
    const edges=new Set();
    for(const [a,b,c] of triangles) for(const [i,j] of [[a,b],[b,c],[c,a]])
      edges.add(Math.min(i,j)+','+Math.max(i,j));
    const edgePairs=[...edges].map(pair=>pair.split(',').map(Number));
    const angles=[0,0,0,0]; // three curls and knuckle spread
    function apply() {
      for(let i=0;i<3;i++) {
        const q=bones[i].quaternion.copy(initial[i]);
        if(i===0) q.multiply(new Quaternion().setFromAxisAngle(hinges[key][0].spread,angles[3]));
        q.multiply(new Quaternion().setFromAxisAngle(hinges[key][i].bend,angles[i]));
        bones[i].updateWorldMatrix(true,true);
      }
    }
    function cost() {
      let closest=Infinity, deepest=0, sum=0;
      const near=new Vector3(), interior=new Vector3();
      for(const {mesh,i,point} of skinPoints)
        mount.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,point)));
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
      const count=skinPoints.length+edgePairs.length+triangles.length;
      return closest+16*deepest*deepest+4*sum/count+1e-9*angles.reduce((sum,ang)=>sum+ang*ang,0);
    }
    // Opening one joint while closing its neighbour rolls a pad along the
    // handle. A single-joint search can stop on the wrong side of a corner.
    const turns=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1],
      [1,-1,0,0],[0,1,-1,0],[1,0,-1,0],[1,0,0,-1],[1,0,0,1]];
    const starts=[[0,0,0,0],[15,55,30,-12],[15,55,30,12],[55,15,40,0],[-15,80,10,0]];
    const clamp=(k,value)=>{
      const low=k===3?-15/degrees:-hinges[key][k].restFlex;
      const high=k===3?15/degrees:105/degrees-hinges[key][k].restFlex;
      return Math.max(low,Math.min(high,value));
    };
    let bestAngles=angles.slice(), bestScore=Infinity;
    for(const start of starts) {
      for(let k=0;k<4;k++) angles[k]=clamp(k,start[k]/degrees);
      apply();
      let best=cost();
      for(const step of [15,8,4,2,1,.5,.25]) {
        for(let pass=0;pass<9;pass++) {
          let improved=false;
          for(const turn of turns) {
            const old=angles.slice(); let pick=old;
            for(const sign of [-1,1]) {
              for(let k=0;k<4;k++) angles[k]=clamp(k,old[k]+sign*turn[k]*step/degrees);
              apply();
              const score=cost();
              if(score<best-1e-12) {best=score;pick=angles.slice();improved=true;}
            }
            angles.splice(0,4,...pick);
            apply();
          }
          if(!improved || best<.0002**2) break;
        }
        if(best<.0002**2) break;
      }
      if(best<bestScore) {bestAngles=angles.slice();bestScore=best;}
      if(bestScore<.0002**2) break;
    }
    angles.splice(0,4,...bestAngles);
    apply();
    for(let i=0;i<3;i++) {
      const q=initial[i].clone().invert().multiply(bones[i].quaternion).normalize();
      if(q.angleTo(new Quaternion())>.0001) result[bones[i].name]=q.toArray().map(v=>+v.toFixed(7));
    }
  }
  return result;
}

const option=name=>process.argv.find(arg=>arg.startsWith('--'+name+'='))?.split('=')[1];
const selectedTool=option('tool'), movement=option('movement'), progress=option('progress');
if(selectedTool && !tools.includes(selectedTool)) throw Error('Unknown tool '+selectedTool);
if(movement && !asset.animations.some(clip=>clip.name===movement)) throw Error('Unknown movement '+movement);
if(progress!=null && (!Number.isFinite(+progress) || +progress<0 || +progress>1)) throw Error('Use a progress fraction from 0 to 1');
const mixer = new AnimationMixer(asset.scene), measurements = {};
for (const tool of selectedTool?[selectedTool]:tools) {
  const item = await loadFootTool(tool, id=>model('first-person/'+id));
  const mount = asset.scene.getObjectByName((tool==='rpg'?'rpg':'wrench')+'-mount');
  const clip = movement ?? (tool==='rpg'||tool==='shock-charge'?'idle':'wrench-idle');
  for (const mesh of skins) mesh.skeleton.pose();
  const action=mixer.clipAction(asset.animations.find(c=>c.name===clip));
  mount.add(item.scene);
  const seconds=progress == null ? .25 : Number(progress) * action.getClip().duration;
  action.play(); mixer.setTime(seconds); asset.scene.updateMatrixWorld(true);
  if(stored) {
    applyItemGrip(asset.scene,sourcePose,action,tool);
    asset.scene.updateMatrixWorld(true);
  }
  const sides=tool==='rpg'?['L','R']:['R'];
  const result={clip,seconds,forearmDegrees:forearmAngle(tool)};
  for(const side of sides) {
    const faces=triangles(tool,item,mount,side), solids=gripSolids(faces);
    const error=solids.some(part=>!part.planes) ? .00015 : .00005;
    result[side+' grip topology']={closedParts:solids.length,openParts:solids.openParts??0,depthErrorMm:error*1000};
    if(fit) Object.assign(grips[tool]??={}, jointOffsets(tool,mount,side,faces,solids));
    for(const digit of digits) {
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
      const triangles=faces.map((face,id)=>({id,vertices:[face.a,face.b,face.c].map(v=>v.toArray())}));
      const target={clip,progress:seconds/action.getClip().duration};
      const contact=measureContactFrame({patch:{vertexIds:full.map((_,j)=>j),handleTriangleIds:triangles.map(t=>t.id)},
        skinnedVertexPositions:points,posedHandleTriangles:triangles,posedClosedHandleFaces:triangles,
        requested:target,actual:target,sampleStamp:1,geometryHash:source});
      const depths=solids.length?Object.values(points).map(p=>solidDepth(new Vector3(...p),solids)):[];
      const vertexMaximum=depths.length?Math.max(...depths):contact.maxPenetration;
      const maximum=fit?vertexMaximum:posedSurfaceDepth(side+digit,mount,solids,vertexMaximum)??vertexMaximum;
      if(vertexMaximum>0 && depths.length) {
        const index=depths.indexOf(vertexMaximum), {mesh,i}=full[index], attr=mesh.geometry.attributes;
        const weights=Array.from({length:4},(_,k)=>({bone:mesh.skeleton.bones[attr.skinIndex.getComponent(i,k)].name,
          weight:round(100*attr.skinWeight.getComponent(i,k))})).filter(w=>w.weight>0);
        result[side+' '+digit+' deepest vertex']={pointMm:points[index].map(v=>round(v*1000)),weights};
      }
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
      if(gap>.0003) failures.push(tool+' '+side+' '+digit+' gap '+round(gap*1000)+' mm');
      if(maximum!=null && maximum+error>.002) failures.push(tool+' '+side+' '+digit+' penetration '+round(maximum*1000)+' mm');
    }
  }
  measurements[tool]=result; item.scene.removeFromParent(); action.stop();
}
console.log(JSON.stringify({source,mode:fit?'fit':stored?'stored item rotations':'native animation',units:'mm',tipBand:3,contactToleranceMm:.3,maximumPenetrationMm:2,measurements,...(fit?{grips}:{})},null,2));

if(verify && failures.length) {
  console.error(failures.join('\n'));
  process.exitCode=1;
}
