// BOWL-MISSILE and BOWL-SHOW-3-LOOK: the missile in flight (a finned, rusty round with a hot exhaust), the smoke trail
// that hangs for two seconds, the burst (a white flash, a fireball, black smoke, sparks and a ring of dirt), the smoke
// off a hit truck and the lock ring closing round a rival. It reads the race state and never writes it.
import * as THREE from 'three';
import {createSpray} from './bowl-fx.js';
import {MISSILE_RULES} from './bowl-missile.js';

const UP = new THREE.Vector3(0, 1, 0);
// The round leaves the roof tube; the rules' muzzle is a little lower, so the drawing eases down onto their line.
const TUBE_LIFT = .65, EASE_METRES = 10;
const TRAIL_SECONDS = 2, TRAIL_EVERY = .03;

// A ring that always faces the viewer, with four ticks that close in with it.
function lockRing() {
  const material = new THREE.ShaderMaterial({
    uniforms: {uColour: {value: new THREE.Color(0xffe27a)}},
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
      mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uColour;varying vec2 vUv;
      void main(){vec2 p=(vUv-.5)*2.0;float d=length(p);
        float ring=smoothstep(.76,.8,d)*(1.0-smoothstep(.86,.9,d));
        float rim=smoothstep(.72,.76,d)*(1.0-smoothstep(.9,.95,d));
        float tick=step(min(abs(p.x),abs(p.y)),.035)*step(.62,d)*(1.0-step(1.0,d));
        float line=max(ring,tick),a=max(line,rim*.55);
        if(a<.05)discard;gl_FragColor=vec4(mix(vec3(.02),uColour,line/max(a,.001)),a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, depthTest: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = 'Bowl missile lock ring'; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 9;
  return mesh;
}

// A soft round glow, drawn facing the viewer.
function glow(colour, name) {
  const material = new THREE.ShaderMaterial({
    uniforms: {uColour: {value: new THREE.Color(colour)}, uFade: {value: 1}},
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
      mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uColour;uniform float uFade;varying vec2 vUv;
      void main(){float d=length((vUv-.5)*2.0);float a=(1.0-smoothstep(0.0,1.0,d))*uFade;
        gl_FragColor=vec4(uColour*(1.0+a),a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = name; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 8;
  return mesh;
}

function body() {
  const group = new THREE.Group(); group.name = 'Bowl missile';
  const steel = new THREE.MeshStandardMaterial({color: 0x6d6f6a, metalness: .55, roughness: .6, emissive: 0x141312});
  const rust = new THREE.MeshStandardMaterial({color: 0x6e3f24, metalness: .3, roughness: .85, emissive: 0x120a05});
  const dark = new THREE.MeshStandardMaterial({color: 0x24211e, metalness: .4, roughness: .8});
  const add = (geometry, material, y, turn = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y; mesh.rotation.y = turn; group.add(mesh); return mesh;
  };
  add(new THREE.CylinderGeometry(.14, .14, 1.15, 12), steel, 0);
  add(new THREE.ConeGeometry(.14, .34, 12), dark, .74);
  add(new THREE.CylinderGeometry(.147, .147, .12, 12), rust, .42);
  add(new THREE.CylinderGeometry(.147, .147, .07, 12), rust, -.1);
  add(new THREE.CylinderGeometry(.1, .12, .14, 10), dark, -.64);
  const fin = new THREE.BoxGeometry(.52, .26, .025);
  for (const turn of [0, Math.PI / 2]) add(fin, rust, -.46, turn);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.12, .8, 10, 1, true),
    new THREE.MeshBasicMaterial({color: 0xffc060, transparent: true, opacity: .85, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false}));
  flame.position.y = -1.1; flame.rotation.x = Math.PI; flame.name = 'Bowl missile flame';
  group.add(flame);
  group.visible = false;
  return {group, flame};
}

export function createBowlMissileView({puffs}) {
  const group = new THREE.Group(); group.name = 'Bowl missile view';
  const {group: missile, flame} = body(), ring = lockRing();
  const exhaust = glow(0xffa448, 'Bowl missile exhaust'), flash = glow(0xfff0c8, 'Bowl missile burst');
  const fire = glow(0xff6a14, 'Bowl missile fireball');
  const sparks = createSpray(72, 'Bowl missile sparks'); sparks.visible = false;
  group.add(missile, ring, exhaust, flash, fire, sparks);
  const at = new THREE.Vector3(), heading = new THREE.Vector3(), back = new THREE.Vector3(), centre = new THREE.Vector3();
  const last = new THREE.Vector3(), trail = new THREE.Vector3();
  let flying = false, seenBurst = null, burstAge = 9, trailDue = 0, travelled = 0;

  function explode(bang) {
    burstAge = 0;
    centre.set(bang.x, bang.y, bang.z);
    flash.position.copy(centre); fire.position.copy(centre);
    for (let i = 0; i < 18; i++) {
      const a = i * 2.39996, up = (i % 3) * 1.6 + .4, out = 2.5 + (i % 4);
      puffs.emit(centre, {velocity: [Math.cos(a) * out, up, Math.sin(a) * out], life: 1.6 + (i % 3) * .4, from: .9, to: 3.4,
        alpha: i % 3 ? .7 : .85, color: i % 3 ? 0x2a2522 : 0xb4561c, rise: .7});
    }
    // The ring of dirt, thrown flat from under the blast.
    at.copy(centre).setY(Math.max(.2, centre.y - 1.4));
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2;
      puffs.emit(at, {velocity: [Math.cos(a) * 9, .5, Math.sin(a) * 9], life: 1.2, from: .6, to: 2.6, alpha: .55, color: 0x8c7556});
    }
  }

  // Sparks flung from the burst, falling under their own weight.
  function stepSparks() {
    sparks.visible = burstAge < .9;
    if (!sparks.visible) return;
    const {position, aHeat} = sparks.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const up = 1 - 2 * (i + .5) / position.count, a = i * 2.39996, out = Math.sqrt(1 - up * up);
      const radius = (8 + (i % 5) * 2.4) * (1 - Math.exp(-burstAge * 3)) / 3 * 2;
      position.setXYZ(i, centre.x + Math.cos(a) * out * radius, centre.y + Math.abs(up) * radius - 6 * burstAge * burstAge,
        centre.z + Math.sin(a) * out * radius);
      aHeat.setX(i, 1 - burstAge / .9);
    }
    position.needsUpdate = aHeat.needsUpdate = true;
  }

  return {group,
    // `trucks` are the drawn trucks in the order of [state, ...state.opponents].
    update(state, trucks, dt, on) {
      const rules = on ? state?.bowlMissile : null, flight = rules?.flight ?? null;
      missile.visible = exhaust.visible = !!flight;
      if (flight) {
        at.set(flight.x, flight.y, flight.z);
        if (!flying) { travelled = 0; last.copy(at); heading.set(flight.line.x, flight.line.y, flight.line.z).normalize(); }
        const step = at.distanceTo(last);
        if (step > 1e-3) heading.subVectors(at, last).normalize();
        travelled += step; last.copy(at);
        at.y += TUBE_LIFT * Math.max(0, 1 - travelled / EASE_METRES);
        missile.position.copy(at);
        missile.quaternion.setFromUnitVectors(UP, heading);
        missile.rotateY(travelled * .5);
        back.copy(at).addScaledVector(heading, -1.15);
        exhaust.position.copy(back);
        exhaust.scale.setScalar(1.3 + Math.sin(travelled * 5) * .2);
        flame.scale.set(1, .85 + Math.abs(Math.sin(travelled * 3.1)) * .35, 1);
        // The trail is laid along the way flown, however long the frame was.
        for (trailDue += dt; trailDue > TRAIL_EVERY; trailDue -= TRAIL_EVERY) {
          trail.copy(back).addScaledVector(heading, -step * (trailDue / Math.max(dt, 1e-3)));
          puffs.emit(trail, {velocity: [0, .25, 0], life: TRAIL_SECONDS, from: .35, to: 1.7, alpha: .6, color: 0xa6a29a, rise: .15});
        }
      } else trailDue = 0;
      flying = !!flight;

      const bang = rules?.burst ?? null;
      if (bang && bang.at !== seenBurst) { seenBurst = bang.at; explode(bang); }
      if (!bang) seenBurst = null;
      if (!rules) burstAge = 9;
      flash.visible = burstAge < .16;
      if (flash.visible) {
        flash.scale.setScalar(MISSILE_RULES.blast * (1.2 + burstAge * 8));
        flash.material.uniforms.uFade.value = 1 - burstAge / .16;
      }
      fire.visible = burstAge < .5;
      if (fire.visible) {
        fire.scale.setScalar(MISSILE_RULES.blast * (.8 + 1.4 * Math.min(1, burstAge / .22)));
        fire.material.uniforms.uFade.value = 1 - burstAge / .5;
      }
      stepSparks();
      burstAge += dt;

      const target = rules?.sight && rules.target != null ? trucks?.[rules.target + 1] : null;
      ring.visible = !!target;
      if (target) {
        const need = MISSILE_RULES.lockSeconds[state.bowlNight.cpuDifficulty] ?? MISSILE_RULES.lockSeconds.medium;
        const share = rules.locked ? 1 : Math.min(1, rules.progress / need);
        ring.position.copy(target.position); ring.position.y += 1.5;
        ring.scale.setScalar(12 - 6.5 * share);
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
