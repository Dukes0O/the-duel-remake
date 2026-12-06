import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {drawRaidBike, bikeSurface} from './trail-bike.js';
import {scrapBuilder} from './world/scablands-yard-look.js';
import {fitAshFirepot} from './ash-firepot.js';
import {prepareVehicleDamage} from './vehicles.js';
import {prepareVehicleGrounding} from './vehicle-grounding.js';

// The TC90's measured frame, tank and running gear are shared with Home Ground.
// Only the band's finish and the saddlebag fitting belong to this vehicle.
export function createAshScoutBike() {
  const root = new THREE.Group(), builder = scrapBuilder(), wheels = [];
  root.name = 'ash-scout-bike';
  const f = builder.frame(0, 0, 0, 0), material = bikeSurface();
  const rubber = new THREE.MeshStandardMaterial({color:0x292827, roughness:.96});
  const rim = new THREE.MeshStandardMaterial({color:0x555956, roughness:.84, metalness:.35});
  const soot = color => {
    const c = new THREE.Color(color), grey = (c.r+c.g+c.b)/3;
    return new THREE.Color().setRGB(.025+grey*.25,.027+grey*.26,.028+grey*.27).getHex();
  };
  const finish = {
    add:(g,c)=>f.add(g,soot(c)),
    skin:(p,c)=>f.skin(p,soot(c)),
    box:(w,h,d,x,y,z,c,o)=>f.box(w,h,d,x,y,z,soot(c),o),
  };
  drawRaidBike(finish,root,wheels,g=>g,rubber,rim,{jerrycan:false});
  const add = (g,c) => { f.add(g,c); g.dispose(); };
  // Rounded leather carrier on the left, opposite the high exhaust. The steel
  // pot stands clear of the leather on two bands and a small open cradle.
  add(new THREE.SphereGeometry(1,16,10).scale(.13,.18,.22).translate(-.27,.62,-.68),0x342c26);
  for (const z of [-.84,-.52]) {
    f.strut([-.13,.79,z],[-.36,.77,z],.018,0x444441);
    f.strut([-.36,.77,z],[-.36,.50,z],.015,0x292c2e);
    f.strut([-.36,.50,z],[-.15,.50,z],.015,0x292c2e);
  }
  const profile = [[0,.56],[.10,.56],[.135,.60],[.151,.75],[.15,.82],[.137,.82],[.132,.76],[0,.76]];
  add(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),24).translate(-.29,0,-.68),0x3d4552);
  add(new THREE.TorusGeometry(.145,.009,6,28).rotateX(Math.PI/2).translate(-.29,.82,-.68),0x62646a);
  add(new THREE.CylinderGeometry(.13,.13,.012,24).translate(-.29,.77,-.68),0x242322);
  // Uneven mended patches, with individual stitches and ash caught at the hem.
  f.skin([[-.397,.69,-.80],[-.404,.69,-.60],[-.394,.56,-.60],[-.385,.55,-.79]],0x514338);
  for(let n=0;n<9;n++) {
    const z=-.79+n*.022;
    f.strut([-.405,.683,z],[-.407,.671,z+.008],.003,0x918678);
    f.strut([-.395,.558,z],[-.399,.570,z+.008],.003,0x918678);
  }
  for(const z of [-.60,-.39]) {
    f.box(.255,.008,.047,0,.851,z,0x4c4035);
    for(let n=0;n<10;n++) f.strut([-.11+n*.024,.858,z-.018],[-.103+n*.024,.858,z-.006],.0025,0x8b8170);
  }
  // Pale deposits stay in low joints and seams rather than painting the tank.
  for(const side of [-1,1]) {
    f.strut([side*.09,.35,-.65],[side*.09,.37,-.13],.006,0x6c6b62);
    f.strut([side*.12,.758,-.51],[side*.12,.758,-.22],.004,0x77756b);
  }
  const body = new THREE.Mesh(mergeGeometries(builder.parts,false),material);
  builder.parts.forEach(g=>g.dispose()); root.add(body);
  root.traverse(n=>{if(n.isMesh)n.castShadow=n.receiveShadow=true;});
  const pivots = wheels.map(({spin},i)=>{
    const pivot = new THREE.Group(); pivot.position.copy(spin.position); spin.position.set(0,0,0);
    root.add(pivot); pivot.add(spin); pivot.userData.front=i===1;
    pivot.userData.restPosition=pivot.position.clone(); return pivot;
  });
  const size={width:.82,height:1.2,length:2.1};
  Object.assign(root.userData,{vehicleKey:'ash-scout-bike',size,wheels:wheels.map(w=>w.spin),wheelPivots:pivots,
    brakeLights:[],boostFlames:[],paint:material,originalColor:material.color.clone(),
    damageMeshes:[{mesh:body,rest:body.geometry.attributes.position.array.slice()}],
    damageSpace:{scale:[size.width/2.1,size.height/1.5,size.length/4.8],offset:[0,0,0]},
    bikeSeat:true});
  root.userData.updateFirepot=fitAshFirepot(root,new THREE.Vector3(),{position:[-.29,.775,-.68],scale:.48});
  const contacts=prepareVehicleGrounding(root).wheels;
  // Scripted job actors have no physical suspension pose. Set this narrow
  // bike on its two drawn contacts; checkpoint cars keep their physics pose.
  let lastX, lastZ;
  root.userData.updateWorldRide = groundAt => {
    if (!groundAt) return;
    const {x,z}=root.position, yaw=root.rotation.y;
    const sin=Math.sin(yaw), cos=Math.cos(yaw);
    if (!root.userData.scablandsFeet?.blocked) {
      const heights=contacts.map(w=>groundAt(x+sin*w.z,z+cos*w.z));
      const pitch=-Math.atan2(heights[1]-heights[0],contacts[1].z-contacts[0].z);
      root.rotation.x=pitch;
      root.position.y=Math.max(...contacts.map((w,i)=>
        heights[i]+w.radius-Math.cos(pitch)*pivots[i].position.y+Math.sin(pitch)*w.z))+.006;
    } else root.rotation.x=0; // A deck or tunnel keeps the actor's own floor.
    if (lastX !== undefined) {
      const travel=(x-lastX)*sin+(z-lastZ)*cos;
      if (Math.abs(travel)<5) for(const {spin,radius} of wheels)spin.rotation.x+=travel/radius;
    }
    lastX=x;lastZ=z;
  };
  prepareVehicleDamage(root); root.updateMatrixWorld(true);
  return root;
}
