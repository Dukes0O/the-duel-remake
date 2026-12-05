import * as THREE from 'three';
import {bopHand} from './bop-gun.js';

const coal = 0x283436, amber = 0xe8a62d, steel = 0x92a3a4;
function metal(color) {
  return new THREE.MeshStandardMaterial({color, roughness:.62, metalness:.38, flatShading:true});
}

function weight() {
  const head = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.105,1),metal(amber));
  const band = new THREE.Mesh(new THREE.TorusGeometry(.098,.018,5,12),metal(coal));
  band.rotation.x=Math.PI/2; head.add(ball,band);
  return head;
}

export function createBopTool() {
  const scene = new THREE.Group(); scene.name='Bop gun';
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.082,.20,.09),metal(coal));
  const casework = new THREE.Mesh(new THREE.CylinderGeometry(.122,.122,.102,12),metal(amber));
  casework.rotation.z=Math.PI/2; casework.position.set(0,.14,-.015);
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(.087,.087,.115,12),metal(coal));
  spool.rotation.z=Math.PI/2;spool.position.copy(casework.position);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.126,8),metal(steel));
  hub.rotation.z=Math.PI/2;hub.position.copy(casework.position);
  const mouth=new THREE.Group();mouth.name='Bop cord mouth';mouth.position.set(0,.15,-.20);
  const guide=new THREE.Mesh(new THREE.TorusGeometry(.065,.016,6,12),metal(steel));
  mouth.add(guide);
  const dock=weight();dock.name='Bop docked weight';dock.scale.setScalar(.74);dock.position.z=-.04;
  mouth.add(dock);scene.add(grip,casework,spool,hub,mouth);
  return {scene,animations:[]};
}

export function createBopCord() {
  const group=new THREE.Group();group.name='Bop cord and weight';
  const head=weight(), cable=metal(0xffb84b), braid=metal(0x323f3c);
  const link=new THREE.CylinderGeometry(.018,.018,1,6);
  const segments=Array.from({length:9},(_,i)=>new THREE.Mesh(link,i%3===1?braid:cable));
  group.add(...segments,head);group.visible=false;
  const start=new THREE.Vector3(),end=new THREE.Vector3(),last=new THREE.Vector3(),next=new THREE.Vector3();
  const axis=new THREE.Vector3(0,1,0),delta=new THREE.Vector3();
  return {group, update(state,hands,groundShift) {
    const shot=state.footWeapons?.bop;
    group.visible=!!(state.onFoot && shot && state.fighter);
    const mouth=hands.visible && state.footWeapons?.selected==='bop-gun' && hands.getObjectByName('Bop cord mouth');
    if (mouth) mouth.getObjectByName('Bop docked weight').visible=!shot;
    if (!group.visible) return;
    const shift=groundShift?.forActor?.(state.fighter) ?? 0;
    if (mouth) mouth.getWorldPosition(start);
    else {start.copy(bopHand(state.fighter));start.y+=shift;}
    end.copy(shot.point);end.y+=shift;
    head.position.copy(end);head.rotation.set(shot.distance*1.1,shot.elapsed*9,0);
    const sag=Math.min(.26,start.distanceTo(end)*.10)*(shot.phase==='reel'?1:.35);
    last.copy(start);
    for (let i=0;i<segments.length;i++) {
      const t=(i+1)/segments.length;
      next.lerpVectors(start,end,t);next.y-=4*sag*t*(1-t);
      const part=segments[i];delta.subVectors(next,last);
      part.position.copy(last).lerp(next,.5);
      part.scale.y=delta.length();
      if (part.scale.y>.0001) part.quaternion.setFromUnitVectors(axis,delta.normalize());
      last.copy(next);
    }
  },dispose() {
    const resources=new Set();
    group.traverse(p=>{if(p.isMesh){resources.add(p.geometry);resources.add(p.material);}});
    for (const resource of resources) resource.dispose();
    group.removeFromParent();
  }};
}
