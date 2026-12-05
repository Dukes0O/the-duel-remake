import * as THREE from 'three';
import {FOOT_FIGHT_RULE} from './world/jobs/foot-fight-rule.js';

const rule = FOOT_FIGHT_RULE.taser;

export function createTaserTool() {
  const scene = new THREE.Group();
  scene.name = 'Belt taser';
  scene.scale.setScalar(.8);
  scene.rotation.y = -.23;
  const enamel = new THREE.MeshStandardMaterial({color:0x326369, roughness:.58, metalness:.25});
  const rubber = new THREE.MeshStandardMaterial({color:0x22282a, roughness:.94});
  const brass = new THREE.MeshStandardMaterial({color:0xe7ae57, roughness:.48, metalness:.35});
  const glow = new THREE.MeshBasicMaterial({color:0x72ffdf, toneMapped:false});
  const box = (name, material, dims, at, parent=scene) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dims), material);
    mesh.name = name;
    mesh.position.set(...at);
    parent.add(mesh);
    return mesh;
  };
  box('Wrap grip', rubber, [.10,.21,.095], [0,.005,0]).rotation.x=-.13;
  box('Enamel case', enamel, [.19,.15,.25], [0,.155,-.025]);
  box('Front bumper', rubber, [.21,.135,.055], [0,.16,-.15]);
  for (const x of [-.078,.078])
    box('Copper cap', brass, [.050,.10,.080], [x,.246,-.105]);
  // The rear face points toward the player. Empty cells remain visible in daylight.
  box('Charge window', rubber, [.168,.085,.014], [0,.155,.104]);
  for (let i=0;i<4;i++) {
    const x=(i-1.5)*.037;
    box('Empty charge cell', enamel, [.029,.048,.009], [x,.155,.115]);
    box('Taser cell '+i, glow, [.027,.046,.009], [x,.155,.122]);
  }
  const spark = new THREE.Group();
  spark.name='Taser spark';
  spark.visible=false;
  scene.add(spark);
  const arc = new THREE.MeshBasicMaterial({color:0xc5faff,toneMapped:false});
  const points = [[-.078,.30,-.105],[-.064,.385,-.10],[-.024,.350,-.096],[.008,.438,-.08],[.034,.365,-.094],[.078,.30,-.105]]
    .map(p=>new THREE.Vector3(...p));
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i], segment=new THREE.Vector3().subVectors(b,a);
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,segment.length(),5),arc);
    mesh.position.copy(a).lerp(b,.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),segment.normalize());
    spark.add(mesh);
  }
  return {scene, animations:[]};
}

export function updateTaserTool(model, charge) {
  for (let i=0;i<4;i++) model.getObjectByName('Taser cell '+i).visible=charge >= (i+1)/4;
  const spark=model.getObjectByName('Taser spark');
  const progress=charge*rule.rechargeSeconds/rule.sparkSeconds;
  spark.visible=progress<1;
  if (spark.visible) spark.rotation.z=.14*Math.sin(progress*Math.PI*4);
}
