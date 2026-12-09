// BOWL-MISSILE: the missile in plain shapes (BOWL-SHOW-3-LOOK draws it properly): a grey missile, a line of grey puffs,
// an orange ball for the burst, a smoking truck and the lock ring closing round a rival. It reads the race state and
// never writes it.
import * as THREE from 'three';
import {MISSILE_RULES} from './bowl-missile.js';

const UP = new THREE.Vector3(0, 1, 0);

// A ring that always faces the viewer.
function lockRing() {
  const material = new THREE.ShaderMaterial({
    uniforms: {uColour: {value: new THREE.Color(0xffe27a)}},
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
      mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uColour;varying vec2 vUv;
      void main(){float d=length((vUv-.5)*2.0);float a=smoothstep(.8,.86,d)*(1.0-smoothstep(.94,1.0,d));
        if(a<.05)discard;gl_FragColor=vec4(uColour,a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = 'Bowl missile lock ring'; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 9;
  return mesh;
}

function body() {
  const group = new THREE.Group(); group.name = 'Bowl missile';
  const steel = new THREE.MeshStandardMaterial({color: 0x8d918f, metalness: .6, roughness: .45, emissive: 0x1a1b1b});
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 1.1, 10), steel);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.13, .34, 10), steel);
  nose.position.y = .72;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.11, .55, 8),
    new THREE.MeshBasicMaterial({color: 0xffa030, toneMapped: false}));
  flame.position.y = -.82; flame.rotation.x = Math.PI;
  group.add(tube, nose, flame);
  group.visible = false;
  return group;
}

export function createBowlMissileView({puffs}) {
  const group = new THREE.Group(); group.name = 'Bowl missile view';
  const missile = body(), ring = lockRing();
  const burst = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({color: 0xff8a24,
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending}));
  burst.name = 'Bowl missile burst'; burst.visible = false;
  group.add(missile, ring, burst);
  const at = new THREE.Vector3(), heading = new THREE.Vector3();
  let last = null, seenBurst = null, burstAge = 1, trailDue = 0;

  return {group,
    // `trucks` are the drawn trucks in the order of [state, ...state.opponents].
    update(state, trucks, dt, on) {
      const rules = on ? state?.bowlMissile : null, flight = rules?.flight ?? null;
      missile.visible = !!flight;
      if (flight) {
        at.set(flight.x, flight.y, flight.z);
        if (last && at.distanceToSquared(last) > 1e-6) missile.quaternion.setFromUnitVectors(UP, heading.subVectors(at, last).normalize());
        else if (!last) missile.quaternion.setFromUnitVectors(UP, heading.set(flight.line.x, flight.line.y, flight.line.z).normalize());
        missile.position.copy(at);
        (last ??= new THREE.Vector3()).copy(at);
        for (trailDue += dt; trailDue > .025; trailDue -= .025)
          puffs.emit(at, {velocity: [0, .35, 0], life: 1.3, from: .35, to: 1.5, alpha: .55, color: 0x9a9a96, rise: .2});
      } else { last = null; trailDue = 0; }

      const bang = rules?.burst ?? null;
      if (bang && bang.at !== seenBurst) {
        seenBurst = bang.at; burstAge = 0;
        burst.position.set(bang.x, bang.y, bang.z);
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2;
          puffs.emit(burst.position, {velocity: [Math.cos(a) * 3, 1.2, Math.sin(a) * 3], life: 1.5, from: .8, to: 2.8, alpha: .6, color: 0x4a4440});
        }
      }
      if (!bang) seenBurst = null;
      burstAge += dt;
      burst.visible = !!rules && burstAge < .4;
      if (burst.visible) {
        burst.scale.setScalar(.6 + MISSILE_RULES.blast * .8 * Math.min(1, burstAge / .25));
        burst.material.opacity = 1 - burstAge / .4;
      }

      const target = rules?.sight && rules.target != null ? trucks?.[rules.target + 1] : null;
      ring.visible = !!target;
      if (target) {
        const need = MISSILE_RULES.lockSeconds[state.bowlNight.cpuDifficulty] ?? MISSILE_RULES.lockSeconds.medium;
        const share = rules.locked ? 1 : Math.min(1, rules.progress / need);
        ring.position.copy(target.position); ring.position.y += 1.5;
        ring.scale.setScalar(11 - 6 * share);
        ring.material.uniforms.uColour.value.setHex(rules.locked ? 0xff3a2a : 0xffe27a);
      }

      if (on) (state.opponents ?? []).forEach((actor, index) => {
        const mesh = trucks?.[index + 1];
        if (!mesh || !(actor.bowlSmoke > 0) || Math.random() >= dt * 20) return;
        puffs.emit(at.copy(mesh.position).setY(mesh.position.y + 2.4), {velocity: [0, 1.4, 0], life: 1.4, from: .5, to: 2, alpha: .6, color: 0x302b27, rise: .5});
      });
    },
    dispose() {
      group.traverse(node => { node.geometry?.dispose?.(); node.material?.dispose?.(); });
      group.removeFromParent();
    },
  };
}
