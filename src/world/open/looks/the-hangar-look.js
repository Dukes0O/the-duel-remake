import * as THREE from 'three';
import {createTownLamp} from '../../town-lamp-look.js';
import {distanceBetween} from '../../../story/threads/cast.js';
import {HANGAR_ENGINES, HANGAR_GLOW, HANGAR_ID, HANGAR_PLACES, hangarStands} from '../content/the-hangar-places.js';

// The lamp seen from afar after dark: the lit inside of the standing bays, an orange point about 1.6 degrees across
// however far off it is, as a lit window looks at night, so a driver on the roads 0.8 to 1 km away can find the Hangar
// by it (HANGAR-LAMP-READS). It is painted over what lies behind it rather than added to it, so it stays orange against
// the pale band of evening sky at the horizon, and fog does not swallow it. It is drawn up to 24 m nearer along the
// same line of sight, so the ruin's own ribs and sheets do not hide the light that leaks through their gaps, while a
// hill in front still does. Within 40 m it gives way to the lamp itself.
function createFarGlow() {
  const material = new THREE.ShaderMaterial({
    uniforms: {uLit: {value: 0}, uTime: {value: 0}},
    vertexShader: `varying vec2 vUv;varying float vFar;
      void main(){
        vUv=uv;
        vec4 centre=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
        float off=-centre.z;
        vFar=smoothstep(14.0,40.0,off);
        float nearer=(off-clamp(off-30.0,0.0,24.0))/off;
        centre.xyz*=nearer;
        centre.xy+=position.xy*max(1.6,off*.028)*nearer;
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader: `uniform float uLit;uniform float uTime;varying vec2 vUv;varying float vFar;
      void main(){
        vec2 p=(vUv-.5)*2.0;
        float r=dot(p,p);
        float flick=.84+.16*sin(uTime*7.3)*sin(uTime*4.1+1.3);
        float glow=clamp((1.3*exp(-r*5.0)+.45*exp(-r*2.0))*(1.0-smoothstep(.8,1.0,r))*uLit*vFar*flick,0.0,1.0);
        gl_FragColor=vec4(vec3(1.25,.62,.16)*(.75+.25*glow),glow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = 'The Hangar lamp seen from afar';
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {mesh, material};
}

// The ruin itself is Dace's lattice-ribbed hangar, drawn by `dace-goes-looking-look.js` while this storyline stands there.
// This look adds what the family brought into it: the beds in the east bay, the engines under their tarpaulins and the lamp.
export function createHangarLook(positionAt) {
  const group = new THREE.Group();
  group.name = 'The Hangar ruin';
  const bay = new THREE.Group(), engines = new THREE.Group(), spill = new THREE.Group(), load = new THREE.Group();
  bay.name = 'The Hangar east bay';
  const lamp = createTownLamp({seed: 42});
  lamp.group.name = 'The Hangar east bay lamp';
  lamp.group.scale.setScalar(.7);
  const frame = new THREE.MeshStandardMaterial({color: 0x4e423b, roughness: .88});
  const cloth = new THREE.MeshStandardMaterial({color: 0x6c7156, roughness: .96});
  const mesh = (parent, geometry, material, x, y, z) => {
    const shape = new THREE.Mesh(geometry, material);
    shape.position.set(x, y, z);
    parent.add(shape);
    return shape;
  };
  const box = (parent, material, width, height, length, x, y, z) =>
    mesh(parent, new THREE.BoxGeometry(width, height, length), material, x, y, z);
  // The family's two beds, either side of the ruin's standing drum.
  for (const x of [3.2, 6.6]) box(bay, cloth, 1.65, .32, 2.5, x, .16, -11);
  const covered = (parent, count) => {
    for (let i = 0; i < count; i++) {
      const x = (i % 3 - 1) * 2.25, z = Math.floor(i / 3) * 2.1;
      box(parent, frame, 2, .18, 1.6, x, .09, z);
      const cover = mesh(parent, new THREE.CylinderGeometry(.69, .97, 1.45, 4).rotateY(Math.PI / 4),
        cloth, x, .85, z);
      cover.scale.set(1.24, .88, 1);
    }
  };
  covered(engines, 9);
  covered(spill, 6);
  covered(load, 2);
  load.scale.setScalar(.44);
  const far = createFarGlow();
  group.add(bay, engines, spill, load, lamp.group, far.mesh);
  return {
    group,
    update(open, sign, here, seconds, shift) {
      const record = open?.world.open.threads[HANGAR_ID];
      const stand = hangarStands(open?.world, here);
      group.visible = !!(stand || record && !record.end);
      bay.visible = !!stand;
      const marks = open?.world.ledger.marks ?? [];
      const marked = id => marks.includes(HANGAR_ID + '/' + id);
      engines.visible = !!stand && !marked('bought-them-out');
      spill.visible = !!record && !record.end && ['spill-at-the-yard', 'spill-pickup'].includes(record.beat) &&
        distanceBetween(here, HANGAR_PLACES['spill-culvert']) < 200;
      lamp.group.visible = !!stand;
      const lit = !!sign || !!stand && open.parts.threads?.places?.partOfDay === 'dark';
      lamp.setLit(lit, seconds);
      far.mesh.visible = lit && !!stand;
      far.material.uniforms.uLit.value = lit ? 1 : 0;
      far.material.uniforms.uTime.value = seconds;
      if (stand) {
        positionAt(bay, HANGAR_PLACES.roof, shift);
        positionAt(engines, {x: HANGAR_PLACES.roof.x + HANGAR_ENGINES.x, z: HANGAR_PLACES.roof.z + HANGAR_ENGINES.z}, shift);
        positionAt(lamp.group, HANGAR_PLACES['east-lamp'], shift);
        positionAt(far.mesh, HANGAR_GLOW, shift);
        far.mesh.position.y += HANGAR_GLOW.y;
      }
      if (spill.visible) positionAt(spill, HANGAR_PLACES['spill-culvert'], shift);
      const cargo = open?.parts.threads?.finds?.[HANGAR_ID]?.cargo;
      load.visible = !!cargo && distanceBetween(here, cargo) < 200;
      if (load.visible) {
        positionAt(load, cargo, shift);
        load.position.y += .95;
        load.rotation.y = cargo.heading ?? 0;
      }
    },
    dispose() {
      lamp.dispose();
      group.remove(lamp.group);
      group.traverse(node => node.geometry?.dispose());
      [frame, cloth, far.material].forEach(material => material.dispose());
    },
  };
}
