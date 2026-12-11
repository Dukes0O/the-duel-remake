// BOWL-MISSILE, BOWL-SHOW-3-LOOK and BOWL-SHOW-3-ROUND-2: the missile in flight (a finned, rusty round with a bright
// motor flame), one continuous smoke trail that hangs for two seconds, the burst (a white flash, a ragged fireball that
// rolls up into black smoke, sparks as short streaks and a ring of dirt), the smoke that rises off a hit truck and the
// lock ring that opens round a rival, closes and goes red. It reads the race state and never writes it.
import * as THREE from 'three';
import {nearCap} from './bowl-fx.js';
import {createSmokeTrail, createStreaks} from './bowl-ribbon.js';
import {MISSILE_RULES} from './bowl-missile.js';

const UP = new THREE.Vector3(0, 1, 0);
// The round leaves the roof tube; the rules' muzzle is a little lower, so the drawing eases down onto their line.
const TUBE_LIFT = .65, EASE_METRES = 10;
// The round is drawn a good deal larger than a real one, so it reads from the chase camera.
const ROUND_SCALE = 2.4;
const TRAIL_SECONDS = 2, TRAIL_EVERY = .4;
const BLOBS = 9, SMOKE_BLOBS = 5, SMOKE_SECONDS = 2.4, MUZZLE_SECONDS = .2, SPARKS = 80, SPARK_SECONDS = 1.1, FIRE_SECONDS = 1.05;
const unit = (index, k) => { const v = Math.sin(index * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// A ring that always faces the viewer, with four ticks that close in with it.
function lockRing() {
  const material = new THREE.ShaderMaterial({
    uniforms: {uColour: {value: new THREE.Color(0xffe27a)}, uClose: {value: 0}},
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
      mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uColour;uniform float uClose;varying vec2 vUv;
      void main(){vec2 p=(vUv-.5)*2.0;float d=length(p);
        // Open at the four axes while the lock is still coming, a whole ring once it has it.
        float u=fract(atan(p.y,p.x)/1.5707963);float gap=(1.0-uClose)*.5;
        float arc=step(gap*.5,min(u,1.0-u));
        float ring=smoothstep(.76,.8,d)*(1.0-smoothstep(.86,.9,d))*arc;
        float rim=smoothstep(.72,.76,d)*(1.0-smoothstep(.9,.95,d))*arc;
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

// One lump of the fireball or of the black smoke that rolls up out of it: a ragged, noise-cut shape that is solid in the
// middle and thin at the edge, facing the viewer. Fire is orange with a white-hot core (`uHeat` is how hot it still is);
// smoke is near black, lit orange from below while it is young.
function lump(name, smoke) {
  const material = new THREE.ShaderMaterial({
    uniforms: {uFade: {value: 1}, uCap: {value: 1}, uHeat: {value: 1}, uSeed: {value: 0}, uSmoke: {value: smoke ? 1 : 0}},
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
      mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float uFade;uniform float uCap;uniform float uHeat;uniform float uSeed;uniform float uSmoke;varying vec2 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
      void main(){
        vec2 p=(vUv-.5)*2.0;
        float shape=noise(p*2.3+uSeed)*.55+noise(p*5.1+uSeed*1.7)*.33+noise(p*11.0+uSeed*2.3)*.12;
        float r=length(p)+(shape-.5)*.95;
        float body=1.0-smoothstep(mix(.45,.55,uSmoke),mix(.95,.98,uSmoke),r);
        // Fire: sooty dark red at the ragged edge, deep orange through most of it, a yellow-white core that cools away.
        vec3 fire=mix(vec3(.16,.04,.015),vec3(.92,.26,.03),1.0-smoothstep(.4,.88,r));
        fire=mix(fire,vec3(1.0,.62,.1),1.0-smoothstep(.12,.5,r));
        fire=mix(fire,vec3(1.0,.92,.62),(1.0-smoothstep(.0,.3,r))*uHeat);
        fire*=mix(.5,1.0,uHeat);
        float lit=(1.0-smoothstep(-.9,.2,p.y))*uHeat;
        vec3 black=mix(vec3(.045,.043,.042)+shape*.04,vec3(.4,.15,.04),lit*.5);
        float a=min(1.0,body*uFade*uCap*mix(1.0,1.15,uSmoke));
        if(a<.01)discard;
        gl_FragColor=vec4(mix(fire,black,uSmoke),a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = name; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 8;
  mesh.onBeforeRender = (renderer, scene, camera) => { material.uniforms.uCap.value = nearCap(mesh, camera, mesh.scale.x); };
  return mesh;
}

// A soft round glow, drawn facing the viewer.
function glow(colour, name, size = 0) {
  const material = new THREE.ShaderMaterial({
    uniforms: {uColour: {value: new THREE.Color(colour)}, uFade: {value: 1}, uCap: {value: 1}},
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
      mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uColour;uniform float uFade;uniform float uCap;varying vec2 vUv;
      void main(){float d=length((vUv-.5)*2.0);float a=(1.0-smoothstep(0.12,1.0,d))*uFade*uCap;
        gl_FragColor=vec4(uColour*(1.0+2.0*a),min(1.0,a*1.5));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.name = name; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 8;
  // A ball of fire that fills the picture from close up is thinned out, as the Scrapasaurus's fire is.
  if (size) mesh.onBeforeRender = (renderer, scene, camera) => { material.uniforms.uCap.value = nearCap(mesh, camera, mesh.scale.x); };
  return mesh;
}

function body() {
  const group = new THREE.Group(); group.name = 'Bowl missile';
  const steel = new THREE.MeshStandardMaterial({color: 0xc4c1b8, metalness: .35, roughness: .5, emissive: 0x4a4740});
  const rust = new THREE.MeshStandardMaterial({color: 0x8a4a28, metalness: .3, roughness: .85, emissive: 0x2a1408});
  const dark = new THREE.MeshStandardMaterial({color: 0xd4481c, metalness: .3, roughness: .6, emissive: 0x501606});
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
  // The motor's flame: a long orange tongue with a white-hot one inside it. Each is a cone whose edge wobbles along its
  // length and fades to nothing at its sides and its tip, so it is a flickering flame and not a flat triangle.
  const burn = (radius, length, hot, cool) => {
    const material = new THREE.ShaderMaterial({
      uniforms: {uHot: {value: new THREE.Color(hot)}, uCool: {value: new THREE.Color(cool)}, uTime: {value: 0}, uLength: {value: length}},
      vertexShader: `uniform float uTime;uniform float uLength;varying float vAlong;varying vec3 vNormal;varying vec3 vView;
        void main(){
          vAlong=clamp((position.y+uLength*.5)/uLength,0.0,1.0);
          vec3 p=position;
          float turn=atan(position.z,position.x);
          float wob=1.0+vAlong*(.32*sin(position.y*6.0-uTime*46.0+turn*3.0)+.22*sin(position.y*13.0+uTime*61.0-turn*2.0));
          p.xz*=wob;
          p.x+=vAlong*vAlong*.09*sin(uTime*37.0+position.y*4.0);
          vec4 view=modelViewMatrix*vec4(p,1.0);
          vNormal=normalize(normalMatrix*normal);vView=normalize(-view.xyz);
          gl_Position=projectionMatrix*view;}`,
      fragmentShader: `uniform vec3 uHot;uniform vec3 uCool;uniform float uTime;varying float vAlong;varying vec3 vNormal;varying vec3 vView;
        void main(){
          float f=pow(abs(dot(normalize(vNormal),normalize(vView))),1.5);
          float flick=.75+.25*sin(uTime*53.0+vAlong*9.0);
          float a=f*pow(1.0-vAlong,1.1)*flick;
          gl_FragColor=vec4(mix(uHot,uCool,vAlong)*a*1.5,a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, length, 16, 10, true), material);
    cone.position.y = -.7 - length / 2; cone.userData.length = length; cone.rotation.x = Math.PI; group.add(cone); return cone;
  };
  const flame = burn(.2, 3.3, 0xff9a30, 0xc23a08), core = burn(.09, 1.8, 0xfffbe8, 0xffb04a);
  flame.name = 'Bowl missile flame'; core.name = 'Bowl missile flame core';
  group.scale.setScalar(ROUND_SCALE);
  group.visible = false;
  return {group, flame, core};
}

export function createBowlMissileView({puffs}) {
  const group = new THREE.Group(); group.name = 'Bowl missile view';
  const {group: missile, flame, core} = body(), ring = lockRing();
  const exhaust = glow(0xffa448, 'Bowl missile exhaust'), flash = glow(0xfff0c8, 'Bowl missile burst', 1);
  const muzzle = glow(0xffd9a0, 'Bowl missile muzzle flash');
  const trail = createSmokeTrail({max: 220, seconds: TRAIL_SECONDS, width: [.06, 1.15], name: 'Bowl missile smoke trail'});
  // The fireball is several lumps, each its own size, place and pace, so it is ragged and not a round ball.
  const blobs = Array.from({length: BLOBS}, (_, i) => {
    const mesh = lump(`Bowl missile fireball ${i}`, false);
    mesh.material.uniforms.uSeed.value = i * 3.1;
    return {mesh, dx: unit(i, 1) - .5, dz: unit(i, 2) - .5, dy: unit(i, 3), grow: .55 + unit(i, 4) * .75, rise: 1.5 + unit(i, 5) * 3.4,
      late: unit(i, 6) * .14, life: FIRE_SECONDS * (.62 + unit(i, 7) * .38)};
  });
  // The smoke ball: dark lumps that start inside the fire, swell and roll up out of it.
  const balls = Array.from({length: SMOKE_BLOBS}, (_, i) => {
    const mesh = lump(`Bowl missile smoke ball ${i}`, true);
    mesh.material.uniforms.uSeed.value = 40 + i * 2.7;
    return {mesh, dx: unit(i, 11) - .5, dz: unit(i, 12) - .5, size: 1.1 + unit(i, 13) * .9, rise: 2.4 + unit(i, 14) * 1.6, late: .1 + i * .07};
  });
  const sparks = createStreaks(SPARKS, {width: .035, pixels: .0017, name: 'Bowl missile sparks'});
  group.add(missile, ring, exhaust, muzzle, flash, sparks.mesh, trail.mesh, ...blobs.map(blob => blob.mesh), ...balls.map(ball => ball.mesh));
  const at = new THREE.Vector3(), heading = new THREE.Vector3(), back = new THREE.Vector3(), centre = new THREE.Vector3();
  const last = new THREE.Vector3(), lay = new THREE.Vector3(), head = new THREE.Vector3(), tail = new THREE.Vector3();
  let puffCount = 0, burnTime = 0, flying = false, seenBurst = null, burstAge = 9, muzzleAge = 9, travelled = 0, trailAt = 0, groundY = 0;

  function explode(bang) {
    burstAge = 0;
    centre.set(bang.x, bang.y, bang.z);
    groundY = centre.y - 1.4;
    flash.position.copy(centre);
    // Black smoke rolls up out of the fire, a few of its puffs still lit orange at the root.
    for (let i = 0; i < 20; i++) {
      const a = i * 2.39996, up = 3.5 + (i % 4) * 1.5, out = 1 + (i % 3) * .9;
      puffs.emit(at.copy(centre).setY(centre.y + (i % 4) * .35), {velocity: [Math.cos(a) * out, up, Math.sin(a) * out], life: 2.3 + (i % 3) * .5,
        from: 1.3, to: 5.2 + (i % 3), alpha: i % 5 ? .8 : .85, color: i % 5 ? 0x1c1917 : 0x2a2522, rise: 1.3});
    }
    // The ring of dirt, thrown flat from under the blast.
    at.copy(centre).setY(Math.max(.2, groundY));
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + (i % 2) * .1, push = 7 + (i % 4) * 1.4;
      puffs.emit(at, {velocity: [Math.cos(a) * push, .6 + (i % 3) * .3, Math.sin(a) * push], life: 1.3, from: .7, to: 3.3, alpha: .6, color: 0x8c7556});
    }
  }

  // The fireball: lumps that swell, climb and cool from a white-hot core through orange to a dull red as they die, and
  // the black smoke ball that rolls up out of it and goes on after the fire is out.
  function stepFire() {
    for (const blob of blobs) {
      const age = burstAge - blob.late, mesh = blob.mesh;
      mesh.visible = age >= 0 && age < blob.life;
      if (!mesh.visible) continue;
      const t = age / blob.life, swell = Math.min(1, age / .22);
      mesh.position.set(centre.x + blob.dx * MISSILE_RULES.blast * 1.4, centre.y + blob.dy * 1.2 + blob.rise * age * (.4 + t), centre.z + blob.dz * MISSILE_RULES.blast * 1.4);
      mesh.scale.setScalar(MISSILE_RULES.blast * blob.grow * (1.2 + 2.3 * swell) * (1 - .2 * t));
      const uniforms = mesh.material.uniforms;
      uniforms.uHeat.value = (1 - t) ** .8;
      uniforms.uFade.value = Math.min(1, age / .05) * (1 - t * t);
    }
    for (const ball of balls) {
      const age = burstAge - ball.late, mesh = ball.mesh;
      mesh.visible = age >= 0 && age < SMOKE_SECONDS;
      if (!mesh.visible) continue;
      const t = age / SMOKE_SECONDS;
      mesh.position.set(centre.x + ball.dx * 3.2 * (.4 + t), centre.y + 1.2 + ball.rise * age * (1 - .35 * t) + ball.size * 1.4 * Math.sqrt(t), centre.z + ball.dz * 3.2 * (.4 + t));
      mesh.scale.setScalar(MISSILE_RULES.blast * ball.size * (2.0 + 3.6 * Math.sqrt(t)));
      const uniforms = mesh.material.uniforms;
      uniforms.uHeat.value = Math.max(0, 1 - age / .7);
      uniforms.uFade.value = Math.min(1, age / .3) * .98 * (1 - t ** 2);
    }
  }

  // Sparks flung from the burst as short streaks, bright at the head, falling and dying where they strike the floor.
  function stepSparks() {
    if (burstAge >= SPARK_SECONDS) { sparks.used(0); return; }
    let used = 0;
    for (let i = 0; i < SPARKS; i++) {
      const life = SPARK_SECONDS * (.45 + .55 * unit(i, 8));
      if (burstAge >= life) continue;
      const up = Math.min(.97, .15 + unit(i, 9) * .95), a = i * 2.39996, out = Math.sqrt(1 - up * up), speed = 10 + 12 * unit(i, 10);
      const place = (time, into) => into.set(centre.x + Math.cos(a) * out * speed * time,
        centre.y + up * speed * time - 9 * time * time, centre.z + Math.sin(a) * out * speed * time);
      place(burstAge, head); place(Math.max(0, burstAge - .06), tail);
      if (head.y < groundY) continue;
      const heat = 1 - burstAge / life;
      sparks.set(used++, head, tail, [1.4 * heat, (.55 + .5 * heat) * heat, .22 * heat * heat]);
    }
    sparks.used(used);
  }

  return {group,
    // `trucks` are the drawn trucks in the order of [state, ...state.opponents].
    update(state, trucks, dt, on) {
      const rules = on ? state?.bowlMissile : null, flight = rules?.flight ?? null;
      missile.visible = exhaust.visible = !!flight;
      if (!rules) trail.clear();
      if (flight) {
        at.set(flight.x, flight.y, flight.z);
        if (!flying) {
          travelled = 0; last.copy(at); trail.clear(); muzzleAge = 0; trailAt = 0;
          heading.set(flight.line.x, flight.line.y, flight.line.z).normalize();
          // The round leaves the tube in a gout of smoke.
          for (let i = 0; i < 9; i++) puffs.emit(at, {velocity: [-heading.x * (3 + i * .8) + (i % 2 - .5) * 3, .8 + (i % 3) * .5, -heading.z * (3 + i * .8) + (i % 3 - 1) * 2],
            life: 1.3, from: .6, to: 2.4, alpha: .5, color: i % 4 ? 0xb9b2a6 : 0x8a6a48, rise: .4});
        }
        const step = at.distanceTo(last);
        if (step > 1e-3) heading.subVectors(at, last).normalize();
        travelled += step; last.copy(at);
        at.y += TUBE_LIFT * Math.max(0, 1 - travelled / EASE_METRES);
        missile.position.copy(at);
        missile.quaternion.setFromUnitVectors(UP, heading);
        missile.rotateY(travelled * .5);
        back.copy(at).addScaledVector(heading, -1.15 * ROUND_SCALE);
        exhaust.position.copy(back);
        exhaust.scale.setScalar(1.7 + Math.sin(travelled * 5) * .3);
        // The flame is longest at the tube and settles as the round gets away.
        const surge = 1 + 1.1 * Math.max(0, 1 - muzzleAge / MUZZLE_SECONDS);
        flame.scale.set(1 + (surge - 1) * .5, (.85 + Math.abs(Math.sin(travelled * 3.1)) * .35) * surge, 1 + (surge - 1) * .5);
        core.scale.set(1, (.8 + Math.abs(Math.sin(travelled * 4.3 + 1)) * .4) * surge, 1);
        // The trail is laid along the way flown, a piece every half metre, however long the frame was.
        trailAt += step;
        while (trailAt >= TRAIL_EVERY) {
          trailAt -= TRAIL_EVERY;
          lay.copy(back).addScaledVector(heading, -trailAt);
          trail.add(lay);
          // Round puffs of smoke along the same line, so the trail has body from every side and not only as a ribbon.
          if (puffCount % 2 === 0) puffs.emit(lay, {velocity: [(unit(puffCount, 21) - .5) * 1.2, .2 + unit(puffCount, 22) * .5, (unit(puffCount, 23) - .5) * 1.2],
            life: 1.6, from: .25, to: 1.1 + unit(puffCount, 24) * .6, alpha: .32, color: 0xb2ab9f, rise: .2});
          puffCount++;
        }
      }
      flying = !!flight;
      trail.step(dt);

      muzzle.visible = !!flight && muzzleAge < MUZZLE_SECONDS;
      if (muzzle.visible) {
        muzzle.position.copy(at);
        muzzle.scale.setScalar(2.6 * (1 - muzzleAge / MUZZLE_SECONDS) + .8);
        muzzle.material.uniforms.uFade.value = 1 - muzzleAge / MUZZLE_SECONDS;
      }
      muzzleAge += dt; burnTime += dt;
      flame.material.uniforms.uTime.value = core.material.uniforms.uTime.value = burnTime;

      const bang = rules?.burst ?? null;
      if (bang && bang.at !== seenBurst) { seenBurst = bang.at; explode(bang); }
      if (!bang) seenBurst = null;
      if (!rules) burstAge = 9;
      flash.visible = burstAge < .12;
      if (flash.visible) {
        flash.scale.setScalar(MISSILE_RULES.blast * (.9 + burstAge * 6));
        flash.material.uniforms.uFade.value = .7 * (1 - burstAge / .12);
      }
      stepFire();
      stepSparks();
      burstAge += dt;

      const target = rules?.sight && rules.target != null ? trucks?.[rules.target + 1] : null;
      ring.visible = !!target;
      if (target) {
        const need = MISSILE_RULES.lockSeconds[state.bowlNight.cpuDifficulty] ?? MISSILE_RULES.lockSeconds.medium;
        const share = rules.locked ? 1 : Math.min(1, rules.progress / need);
        ring.position.copy(target.position); ring.position.y += 1.5;
        ring.scale.setScalar(12 - 6.5 * share);
        ring.material.uniforms.uClose.value = share;
        ring.material.uniforms.uColour.value.setHex(rules.locked ? 0xff3a2a : 0xffe27a);
      }

      // Smoke keeps rising off a hit truck for as long as the rules say it burns.
      if (on) (state.opponents ?? []).forEach((actor, index) => {
        const mesh = trucks?.[index + 1];
        if (!mesh || !(actor.bowlSmoke > 0) || Math.random() >= dt * 44) return;
        // Puffs of every size, thrown a little sideways and sooner or later, so the column is ragged and not a straight sheet.
        const size = .6 + Math.random() * 1.2;
        at.copy(mesh.position); at.x += (Math.random() - .5) * 1.6; at.y += 2.2 + Math.random(); at.z += (Math.random() - .5) * 1.6;
        puffs.emit(at,
          {velocity: [(Math.random() - .5) * 3, 2.4 + Math.random() * 2, (Math.random() - .5) * 3],
          life: 2.4 + Math.random() * 1.3, from: size, to: size * (2.8 + Math.random() * 2), alpha: .6 + Math.random() * .3, color: Math.random() < .5 ? 0x1f1c1a : 0x383330, rise: 1 + Math.random()});
      });
    },
    dispose() {
      trail.dispose(); sparks.dispose();
      group.traverse(node => { node.geometry?.dispose?.(); node.material?.dispose?.(); });
      group.removeFromParent();
    },
  };
}
