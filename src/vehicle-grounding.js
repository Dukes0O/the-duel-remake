import * as THREE from 'three';
import {CARS} from './config.js';
import {vehicleGroundPoint, TIRE_CLEARANCE} from './vehicle-surface.js';
export {vehicleGroundPoint, TIRE_CLEARANCE} from './vehicle-surface.js';

const point=new THREE.Vector3(),inverse=new THREE.Matrix4(),local=new THREE.Matrix4();

// Job movers with a floor carry a world height, including on and beneath decks.
// Older job actors carry an offset above the course instead.
export function placeWorldJobVehicle(vehicle, actor, course, hint = 0, heightAt = null) {
  const at = actor.position;
  const near = course.nearest(at.x, at.z, hint);
  const y = actor.hasFloorHeight && Number.isFinite(at.y)
    ? at.y : course.groundAt(near.s, near.lateral).y + (at.y || 0);
  if (Number.isFinite(actor.heading)) {
    vehicle.rotation.y = actor.heading;
  } else if (vehicle.userData.placedInJob) {
    const dx = at.x - vehicle.position.x, dz = at.z - vehicle.position.z;
    if (dx || dz) vehicle.rotation.y = Math.atan2(dx, dz);
  }
  vehicle.position.set(at.x, y, at.z);
  vehicle.userData.placedInJob = true;
  if (heightAt && actor.vehicleLook === 'ash-raider-buggy' && actor.hasFloorHeight) followGround(vehicle, actor, heightAt);
}

// NIGHT-5-BUGGY-LOOK: a buggy that waits on a slope tilts to the ground under its four wheels. The ground is read at each
// wheel's own place (the vehicle's measured wheel centres, turned to its heading); the nose pitches by the rise from the rear
// wheels to the front, the body rolls by the rise from one side to the other, and the body stands at the mean of the four.
// Three's +X turn points the nose down and its +Z turn lifts the +X side, so the pitch is negated.
export function followGround(vehicle, actor, heightAt) {
  const wheels = prepareVehicleGrounding(vehicle).wheels;
  if (wheels.length < 4) return false;
  const heading = Number.isFinite(actor.heading) ? actor.heading : vehicle.rotation.y, cos = Math.cos(heading), sin = Math.sin(heading);
  const at = vehicle.position, feet = actor.position.y;
  let front = 0, rear = 0, left = 0, right = 0, nFront = 0, nRear = 0, nLeft = 0, nRight = 0, total = 0;
  let frontZ = 0, rearZ = 0, leftX = 0, rightX = 0;
  for (const wheel of wheels) {
    const h = heightAt(at.x + cos * wheel.x + sin * wheel.z, at.z - sin * wheel.x + cos * wheel.z, feet);
    if (!Number.isFinite(h)) return false;
    total += h;
    if (wheel.z > 0) { front += h; frontZ += wheel.z; nFront++; } else { rear += h; rearZ += wheel.z; nRear++; }
    if (wheel.x > 0) { left += h; leftX += wheel.x; nLeft++; } else { right += h; rightX += wheel.x; nRight++; }
  }
  if (!nFront || !nRear || !nLeft || !nRight) return false;
  const length = frontZ / nFront - rearZ / nRear, width = leftX / nLeft - rightX / nRight;
  vehicle.rotation.order = 'YXZ';
  vehicle.rotation.x = -Math.atan2(front / nFront - rear / nRear, length);
  vehicle.rotation.z = Math.atan2(left / nLeft - right / nRight, width);
  vehicle.position.y += total / wheels.length - heightAt(at.x, at.z, feet);
  return true;
}

// Measure intact wheel geometry once per instance. Imported source bounding
// boxes can include rotated empty space below the actual tires. Translating the
// entire car preserves the cabin/body/wheel relationship and damage coordinates.
export function prepareVehicleGrounding(vehicle){
  if(vehicle.userData.grounding)return vehicle.userData.grounding;
  vehicle.updateMatrixWorld(true);inverse.copy(vehicle.matrixWorld).invert();
  let contactY=Infinity;
  const wheels=[];
  for(const wheel of vehicle.userData.wheels||[]){
    let low=Infinity,high=-Infinity;
    const vertices=[];
    wheel.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.geometry.attributes.position)return;
      local.multiplyMatrices(inverse,mesh.matrixWorld);
      const positions=mesh.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        point.fromBufferAttribute(positions,i).applyMatrix4(local);
        low=Math.min(low,point.y);high=Math.max(high,point.y);
        vertices.push([point.x,point.y,point.z]);
      }
    });
    if(!Number.isFinite(low)||high<=low)continue;
    local.multiplyMatrices(inverse,wheel.parent.matrixWorld);
    point.set(0,0,0).applyMatrix4(local);
    const radius=(high-low)/2;contactY=Math.min(contactY,low);
    wheel.parent.userData.radius=radius;
    // Cache a small support hull from the real imported tread. It stays
    // bounded in the hidden Hollow while following pitch, roll and local
    // terrain more closely than a centre/radius approximation.
    const supportIndices=new Set(),directions=[-1,-.67,-.33,0,.33,.67,1];
    for(const dx of directions)for(const dz of directions)for(const dy of[.25,.5,.75,1]){
      let best=Infinity,bestIndex=0;
      for(let index=0;index<vertices.length;index++){
        const vertex=vertices[index],value=dx*vertex[0]+dy*vertex[1]+dz*vertex[2];
        if(value<best){best=value;bestIndex=index;}
      }
      supportIndices.add(bestIndex);
    }
    const supportPoints=Object.freeze([...supportIndices].map(index=>
      Object.freeze(vertices[index])));
    wheels.push(Object.freeze({contactY:low,radius,x:point.x,z:point.z,supportPoints}));
  }
  if(!Number.isFinite(contactY))contactY=0;
  const bounds=new THREE.Box3(),part=new THREE.Box3();
  vehicle.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.visible||mesh===vehicle.userData.contactShadow)return;
    mesh.geometry.computeBoundingBox();local.multiplyMatrices(inverse,mesh.matrixWorld);
    part.copy(mesh.geometry.boundingBox).applyMatrix4(local);bounds.union(part);
  });
  const tumbleBounds=Object.freeze({min:Object.freeze(bounds.min.toArray()),max:Object.freeze(bounds.max.toArray())});
  const metadata=Object.freeze({contactY,wheels:Object.freeze(wheels),tumbleBounds});
  vehicle.userData.grounding=metadata;vehicle.rotation.order='YXZ';
  if(vehicle.userData.contactShadow)vehicle.userData.contactShadow.position.y=contactY+.004;
  return metadata;
}

export function vehicleGroundSlope(course,s,lateral,angle=0){
  const a=vehicleGroundPoint(course,s-2,lateral),b=vehicleGroundPoint(course,s+2,lateral),c=vehicleGroundPoint(course,s,lateral-1),d=vehicleGroundPoint(course,s,lateral+1);
  // Use the physical world-space tangent lengths: an inside shortcut travels
  // fewer meters than the centerline for the same change in course distance.
  const fx=b.x-a.x,fy=b.y-a.y,fz=b.z-a.z,sx=d.x-c.x,sy=d.y-c.y,sz=d.z-c.z;
  let nx=fy*sz-fz*sy,ny=fz*sx-fx*sz,nz=fx*sy-fy*sx;
  if(ny<0){nx=-nx;ny=-ny;nz=-nz;}
  const length=Math.hypot(nx,ny,nz)||1;nx/=length;ny/=length;nz/=length;
  const yaw=c.heading+angle,cos=Math.cos(yaw),sin=Math.sin(yaw);
  return{pitch:Math.atan2(nx*sin+nz*cos,ny),roll:-Math.asin(Math.max(-1,Math.min(1,nx*cos-nz*sin)))};
}

// FAR-REGION: the tilt of a car standing in a ground bore (`tube`, as src/world/ground-tunnels.js tubeAt finds it), facing
// `yaw`, in vehicleGroundSlope's terms. A bore's floor is level across and climbs only along the bore, so the tilt is the
// bore's own grade, whatever the hill over it does.
export function boreGroundSlope(tube,yaw){
  const dx=tube.end.x-tube.start.x,dz=tube.end.z-tube.start.z,run=Math.hypot(dx,dz)||1,grade=(tube.end.y-tube.start.y)/run;
  let nx=-grade*dx/run,ny=1,nz=-grade*dz/run;
  const length=Math.hypot(nx,ny,nz);nx/=length;ny/=length;nz/=length;
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  return{pitch:Math.atan2(nx*sin+nz*cos,ny),roll:-Math.asin(Math.max(-1,Math.min(1,nx*cos-nz*sin)))};
}

export function placeGroundedVehicle(vehicle,p,turn=0,travel=0){
  const grounding=prepareVehicleGrounding(vehicle);
  vehicle.position.set(p.x,p.y+TIRE_CLEARANCE-grounding.contactY,p.z);
  vehicle.rotation.set(0,p.heading+turn,0,'YXZ');
  for(const wheel of vehicle.userData.wheels||[])wheel.rotation.x+=travel/(wheel.parent?.userData.radius||.36);
}

// The ground code flashes the front lamps. Its next full turn throws sparks from
// the vehicle. Each effect belongs to the drawn car and reads only the race pose.
function fullWorksEffects(vehicle, actor) {
  const pose = actor?.bowlPose, now = actor?.stageTimeSec ?? 0;
  const flash = pose?.flashUntil > now && Math.floor((pose.flashUntil-now)*10)%2 === 1;
  let effects = vehicle.userData.fullWorksEffects;
  if (!effects && (flash || pose?.sparks)) {
    const model = CARS[actor.car];
    const x = (model?.collision?.halfWidth ?? 1)*.75;
    const y = (model?.height ?? 1.6)*.36;
    const z = (model?.collision?.halfLength ?? 2.3)+.06;
    const lamps = new THREE.BufferGeometry();
    lamps.setAttribute('position',new THREE.Float32BufferAttribute([-x,y,z,x,y,z],3));
    const lights = new THREE.Points(lamps,new THREE.PointsMaterial({color:0xfff4bb,size:.6,depthWrite:false}));
    const rays = [];
    for(let i=0;i<21;i++){
      const a=i*2.4, x=Math.cos(a), z=Math.sin(a), y=Math.sin(i*1.87);
      rays.push(x*1.8,1+y,z*2.7,x*2.3,1+y*1.3,z*3.3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(rays,3));
    const sparks=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xffbe42,depthWrite:false}));
    vehicle.add(lights,sparks);
    effects=vehicle.userData.fullWorksEffects={lights,sparks};
  }
  if (effects) {
    effects.lights.visible=!!flash;
    effects.sparks.visible=!!pose?.sparks;
    if (effects.sparks.visible) effects.sparks.rotation.y=now*11;
  }
}

// Balance a wheelie on the rear tread and a stoppie on the front. Rotating about
// the model origin would bury the balancing axle in the road.
function axleHeight(vehicle, front) {
  const wheels = prepareVehicleGrounding(vehicle).wheels;
  const rotation = local.makeRotationFromEuler(vehicle.rotation).elements;
  let low = Infinity;
  for (const wheel of wheels) {
    if ((wheel.z > 0) !== front) continue;
    for (const [x,y,z] of wheel.supportPoints) {
      low = Math.min(low,rotation[1]*x+rotation[5]*y+rotation[9]*z);
    }
  }
  return low;
}

// Optional physics-owned wheel support and orientation. Ordinary road actors
// omit these fields and keep the exact existing grounding path. Pitch in the
// simulation is nose-up positive; Three's +X rotation points the nose down.
export function applyVehicleTerrainPose(vehicle,course,actor){
  if(Number.isFinite(actor?.groundHeight))vehicle.position.y+=actor.groundHeight-course.groundAt(actor.s,actor.lateral).y;
  if(Number.isFinite(actor?.terrainPitch))vehicle.rotation.x=-actor.terrainPitch;
  if(Number.isFinite(actor?.terrainRoll)){
    const pitch=Number.isFinite(actor.terrainPitch)?actor.terrainPitch:0,roll=actor.terrainRoll;
    // Ground grades are measured independently along/across the tire plane.
    // YXZ applies roll before pitch, so remove that pitch cross-coupling.
    vehicle.rotation.z=actor.tumble?roll:Math.atan2(Math.sin(roll)*Math.cos(pitch),Math.cos(roll));
  }
  if (vehicle.userData?.fullWorksEffects || actor?.bowlPose?.flashUntil || actor?.bowlPose?.sparks) fullWorksEffects(vehicle,actor);
  if(course?.def?.tricks && actor?.bowlPose) {
    const balancing = !actor.airborne && (actor.bowlGroundTrick === 'wheelie' || actor.bowlGroundTrick === 'stoppie');
    const front = actor.bowlGroundTrick === 'stoppie';
    const levelAxle = balancing ? axleHeight(vehicle,front) : 0;
    vehicle.rotation.x -= actor.bowlPose.pitch;
    vehicle.rotation.y += actor.bowlPose.yaw;
    vehicle.rotation.z += actor.bowlPose.roll;
    if (Number.isFinite(levelAxle) && balancing) vehicle.position.y += levelAxle-axleHeight(vehicle,front);
  }
  if(!actor?.tumble&&!actor?.airborne&&(actor?.airHeight||0)<=.08&&
      actor?.car==='titan_monster'&&Number.isFinite(actor?.groundHeight)&&
      course?.muddyHollow?.contains){
    const ground=course.groundAt(actor.s,actor.lateral);
    if(course.muddyHollow.contains(ground.x,ground.z)){
      const {wheels}=prepareVehicleGrounding(vehicle);
      let lowestGap=Infinity;
      for(const wheel of wheels){
        point.set(wheel.x,wheel.contactY+wheel.radius,wheel.z)
          .applyEuler(vehicle.rotation).add(vehicle.position);
        const centerX=point.x,centerZ=point.z;
        const centerHeight=course.muddyHollow.heightAt(centerX,centerZ),step=.5;
        const slopeX=(course.muddyHollow.heightAt(centerX+step,centerZ)-
          course.muddyHollow.heightAt(centerX-step,centerZ))/(step*2);
        const slopeZ=(course.muddyHollow.heightAt(centerX,centerZ+step)-
          course.muddyHollow.heightAt(centerX,centerZ-step))/(step*2);
        let candidate=null,candidateGap=Infinity;
        for(const tread of wheel.supportPoints){
          point.fromArray(tread).applyEuler(vehicle.rotation).add(vehicle.position);
          const plane=centerHeight+slopeX*(point.x-centerX)+slopeZ*(point.z-centerZ);
          if(point.y-plane<candidateGap){candidateGap=point.y-plane;candidate=point.clone();}
        }
        const support=course.muddyHollow.heightAt(candidate.x,candidate.z);
        lowestGap=Math.min(lowestGap,candidate.y-support);
      }
      if(Number.isFinite(lowestGap))vehicle.position.y+=THREE.MathUtils.clamp(
        TIRE_CLEARANCE-lowestGap,-.35,.6);
    }
  }
  if(actor?.tumble){
    // A complete roll rotates around the chassis, not the tire-plane origin.
    // Keep the rotated box above its physics support without rebuilding meshes
    // or scanning vertices each frame. This offset never enters simulation.
    const {tumbleBounds:{min,max},contactY}=prepareVehicleGrounding(vehicle);
    const pitch=vehicle.rotation.x,roll=vehicle.rotation.z,sy=Math.sin(pitch),cy=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
    const centerX=(min[0]+max[0])*.5,centerY=(min[1]+max[1])*.5,centerZ=(min[2]+max[2])*.5;
    point.set(centerX,centerY,centerZ).applyEuler(vehicle.rotation);
    const yaw=vehicle.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw);
    vehicle.position.x+=c*centerX+s*centerZ-point.x;
    vehicle.position.z+=-s*centerX+c*centerZ-point.z;
    let low=Infinity;
    for(let ix=0;ix<2;ix++)for(let iy=0;iy<2;iy++)for(let iz=0;iz<2;iz++){
      const x=ix?max[0]:min[0],y=iy?max[1]:min[1],z=iz?max[2]:min[2];
      low=Math.min(low,cy*(sr*x+cr*y)-sy*z);
    }
    vehicle.position.y+=Math.max(centerY-point.y,contactY-low);
  }
}
